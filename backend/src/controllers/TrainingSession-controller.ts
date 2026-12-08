import { Response, Request } from "express";
import { prisma } from "../lib/prisma.js";
import { AppError } from "../utils/AppError.js";
import { z } from "zod";
import type { Prisma } from "../generated/prisma/client.js";

const sessionInclude = {
  training: {
    select: { name: true, description: true, tag: true, difficulty: true },
  },
  exercises: {
    orderBy: { position: "asc" as const },
    include: {
      exercise: {
        select: { description: true, muscleGroup: true, equipment: true },
      },
      sets: { orderBy: { number: "asc" as const } },
    },
  },
} satisfies Prisma.TrainingSessionInclude;

function authenticatedUser(request: Request) {
  if (!request.user?.id) throw new AppError("Usuário não autenticado.", 401);
  return request.user.id;
}

// O bloqueio da linha do usuário serializa alterações mesmo entre processos.
async function lockUser(tx: Prisma.TransactionClient, userId: string) {
  const users = await tx.$queryRaw<
    { id: string }[]
  >`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;
  if (!users.length) throw new AppError("Usuário não encontrado.", 401);
}

class TrainingSessionController {
  async create(request: Request, response: Response) {
    const userId = authenticatedUser(request);
    const { trainingId } = z
      .object({ trainingId: z.uuid() })
      .parse(request.body);
    const session = await prisma.$transaction(async (tx) => {
      await lockUser(tx, userId);
      const training = await tx.training.findFirst({
        where: { id: trainingId, userId },
        include: {
          trainingExercises: {
            orderBy: [{ position: "asc" }, { createdAt: "asc" }, { id: "asc" }],
            include: { exercise: true },
          },
        },
      });
      if (!training) throw new AppError("Treino não encontrado.", 404);
      const active = await tx.trainingSession.findFirst({
        where: { userId, status: "in_progress" },
      });
      if (active)
        throw new AppError(
          "Já existe um treino em andamento. Retome a sessão ativa.",
          409,
        );
      if (!training.trainingExercises.length)
        throw new AppError("Este treino não possui exercícios.");
      return tx.trainingSession.create({
        data: {
          userId,
          trainingId,
          status: "in_progress",
          startedAt: new Date(),
          exercises: {
            create: training.trainingExercises.map((item, index) => ({
              exerciseId: item.exerciseId,
              exerciseName: item.exercise.name,
              position: index + 1,
              sets: {
                create: Array.from(
                  { length: item.sets ?? 1 },
                  (_, setIndex) => ({
                    number: setIndex + 1,
                    plannedRepetitions: item.repetitions,
                    plannedWeight: item.weight,
                    plannedRest: item.interval,
                  }),
                ),
              },
            })),
          },
        },
        include: sessionInclude,
      });
    });
    return response.status(201).json(session);
  }

  async index(request: Request, response: Response) {
    const userId = authenticatedUser(request);
    const session = await prisma.trainingSession.findFirst({
      where: { userId, status: "in_progress" },
      include: sessionInclude,
    });
    return response.json(session);
  }

  async history(request: Request, response: Response) {
    const userId = authenticatedUser(request);
    const sessions = await prisma.trainingSession.findMany({
      where: { userId, status: { in: ["completed", "cancelled"] } },
      orderBy: [{ finishedAt: "desc" }, { id: "desc" }],
      take: 50,
      include: sessionInclude,
    });
    return response.json(sessions);
  }

  async updateSet(request: Request, response: Response) {
    const userId = authenticatedUser(request);
    const { sessionId, setId } = z
      .object({ sessionId: z.uuid(), setId: z.uuid() })
      .parse(request.params);
    const data = z
      .object({
        status: z.enum(["completed", "skipped"]),
        actualRepetitions: z
          .number()
          .int()
          .min(0)
          .max(10000)
          .nullable()
          .optional(),
        actualWeightKg: z.number().min(0).max(99999.99).nullable().optional(),
      })
      .parse(request.body);
    const session = await prisma.$transaction(async (tx) => {
      await lockUser(tx, userId);
      const active = await tx.trainingSession.findFirst({
        where: { id: sessionId, userId },
      });
      if (!active) throw new AppError("Sessão não encontrada.", 404);
      if (active.status !== "in_progress")
        throw new AppError("Esta sessão já foi encerrada.", 409);
      const set = await tx.sessionSet.findFirst({
        where: { id: setId, sessionExercise: { sessionId } },
      });
      if (!set) throw new AppError("Série não encontrada.", 404);
      await tx.sessionSet.update({
        where: { id: setId },
        data: {
          status: data.status,
          actualRepetitions:
            data.status === "completed"
              ? (data.actualRepetitions ?? null)
              : null,
          actualWeightKg:
            data.status === "completed" ? (data.actualWeightKg ?? null) : null,
          completedAt:
            data.status === "completed"
              ? (set.completedAt ?? new Date())
              : null,
        },
      });
      return tx.trainingSession.findUniqueOrThrow({
        where: { id: sessionId },
        include: sessionInclude,
      });
    });
    return response.json(session);
  }

  async finish(request: Request, response: Response) {
    const userId = authenticatedUser(request);
    const { sessionId } = z
      .object({ sessionId: z.uuid() })
      .parse(request.params);
    const { status } = z
      .object({ status: z.enum(["completed", "cancelled"]) })
      .parse(request.body);
    const session = await prisma.$transaction(async (tx) => {
      await lockUser(tx, userId);
      const active = await tx.trainingSession.findFirst({
        where: { id: sessionId, userId },
      });
      if (!active) throw new AppError("Sessão não encontrada.", 404);
      if (active.status !== "in_progress" && active.status !== status)
        throw new AppError("Esta sessão já foi encerrada.", 409);
      if (active.status === status)
        return tx.trainingSession.findUniqueOrThrow({
          where: { id: sessionId },
          include: sessionInclude,
        });
      if (status === "completed") {
        const pending = await tx.sessionSet.count({
          where: { sessionExercise: { sessionId }, status: "pending" },
        });
        if (pending)
          throw new AppError(
            "Conclua ou pule as séries pendentes antes de finalizar.",
            409,
          );
        const completed = await tx.sessionSet.count({
          where: { sessionExercise: { sessionId }, status: "completed" },
        });
        if (!completed)
          throw new AppError(
            "Conclua pelo menos uma série para finalizar o treino.",
            409,
          );
      }
      return tx.trainingSession.update({
        where: { id: sessionId },
        data: { status, finishedAt: new Date() },
        include: sessionInclude,
      });
    });
    return response.json(session);
  }
}
export { TrainingSessionController };
