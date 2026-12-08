import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import jwt from "jsonwebtoken";

// Nunca executar estes testes contra o banco de desenvolvimento ou produção.
if (
  !process.env.TEST_DATABASE_URL ||
  process.env.DATABASE_URL !== process.env.TEST_DATABASE_URL ||
  !new URL(process.env.TEST_DATABASE_URL).pathname.endsWith("_test")
) {
  throw new Error(
    "Defina DATABASE_URL e TEST_DATABASE_URL iguais, em um banco terminado em _test.",
  );
}
const { app } = await import("../src/app.js");
const { prisma } = await import("../src/lib/prisma.js");
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const address = server.address();
if (!address || typeof address === "string")
  throw new Error("Porta de teste indisponível.");
const base = `http://127.0.0.1:${address.port}`;
const suffix = randomUUID();
const userIds: string[] = [];
const exerciseIds: string[] = [];
let ownerToken: string;
let otherToken: string;
let trainingId: string;
let active: any;

async function request(
  path: string,
  token?: string,
  method = "GET",
  body?: unknown,
) {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  return { status: response.status, data: text ? JSON.parse(text) : null };
}

before(async () => {
  for (const name of ["owner", "other"]) {
    const user = await prisma.user.create({
      data: {
        name,
        email: `${name}-${suffix}@example.test`,
        password: "unused-test-fixture",
      },
    });
    userIds.push(user.id);
  }
  ownerToken = jwt.sign({ sub: userIds[0] }, process.env.SECRET!, {
    expiresIn: "1h",
  });
  otherToken = jwt.sign({ sub: userIds[1] }, process.env.SECRET!, {
    expiresIn: "1h",
  });
  for (const name of ["Primeiro", "Segundo"]) {
    const exercise = await prisma.exercise.create({
      data: { name, description: "Instrução de teste", muscleGroup: "Peito" },
    });
    exerciseIds.push(exercise.id);
  }
});

after(async () => {
  try {
    await prisma.$transaction(async (tx) => {
      const sessions = await tx.trainingSession.findMany({
        where: { userId: { in: userIds } },
        select: { id: true },
      });
      const ids = sessions.map((item) => item.id);
      await tx.sessionSet.deleteMany({
        where: { sessionExercise: { sessionId: { in: ids } } },
      });
      await tx.sessionExercise.deleteMany({
        where: { sessionId: { in: ids } },
      });
      await tx.trainingSession.deleteMany({ where: { id: { in: ids } } });
      await tx.trainingExercise.deleteMany({
        where: { training: { userId: { in: userIds } } },
      });
      await tx.training.deleteMany({ where: { userId: { in: userIds } } });
      await tx.exercise.deleteMany({ where: { id: { in: exerciseIds } } });
      await tx.user.deleteMany({ where: { id: { in: userIds } } });
    });
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
    await prisma.$disconnect();
  }
});

test("rotas de treino exigem autenticação e sessão ausente retorna null", async () => {
  assert.equal((await request("/trainingSessionRouter")).status, 401);
  assert.deepEqual(await request("/trainingSessionRouter", ownerToken), {
    status: 200,
    data: null,
  });
});

test("cadastro protege a senha e login normaliza o e-mail", async () => {
  const email = `login-${suffix}@example.test`;
  const signup = await request("/user", undefined, "POST", {
    name: "Teste Login",
    email: email.toUpperCase(),
    password: "testing-12345",
  });
  assert.equal(signup.status, 201);
  userIds.push(signup.data.id);
  assert.equal(signup.data.password, undefined);
  const login = await request("/session", undefined, "POST", {
    email: email.toUpperCase(),
    password: "testing-12345",
  });
  assert.equal(login.status, 200);
  assert.equal(login.data.user.email, email);
  assert.equal(login.data.user.password, undefined);
});

test("cadastro preserva ordem e prescrição sem depender da relação antiga", async () => {
  const result = await request("/training", ownerToken, "POST", {
    name: "Treino de integração",
    tag: "push",
    difficulty: "beginner",
    exercises: [
      {
        id: exerciseIds[1],
        sets: 3,
        repetitions: "8-10",
        weight: "20kg",
        interval: "90s",
      },
      {
        id: exerciseIds[0],
        sets: 1,
        repetitions: "12",
        weight: "10kg",
        interval: "1min",
      },
    ],
  });
  assert.equal(result.status, 201);
  trainingId = result.data.id;
  const list = await request("/training", ownerToken);
  assert.deepEqual(
    list.data[0].exercises.map((item: any) => item.id),
    [exerciseIds[1], exerciseIds[0]],
  );
  const stored = await prisma.training.findUniqueOrThrow({
    where: { id: trainingId },
    include: { exercises: true },
  });
  assert.equal(stored.exercises.length, 0);
});

test("outro usuário não consulta nem inicia um treino alheio", async () => {
  assert.equal(
    (await request(`/exercises/${trainingId}`, otherToken)).status,
    404,
  );
  assert.equal(
    (await request(`/exercises/${trainingId}`, ownerToken)).status,
    200,
  );
  assert.equal(
    (
      await request("/trainingSessionRouter", otherToken, "POST", {
        trainingId,
      })
    ).status,
    404,
  );
  assert.deepEqual((await request("/training", otherToken)).data, []);
});

test("requisições simultâneas criam somente uma sessão completa", async () => {
  const results = await Promise.all(
    Array.from({ length: 4 }, () =>
      request("/trainingSessionRouter", ownerToken, "POST", { trainingId }),
    ),
  );
  assert.equal(results.filter((result) => result.status === 201).length, 1);
  assert.equal(results.filter((result) => result.status === 409).length, 3);
  active = results.find((result) => result.status === 201)!.data;
  assert.deepEqual(
    active.exercises.map((item: any) => item.exerciseName),
    ["Segundo", "Primeiro"],
  );
  assert.deepEqual(
    active.exercises.map((item: any) => item.sets.length),
    [3, 1],
  );
  assert.deepEqual(
    active.exercises[0].sets.map((item: any) => item.number),
    [1, 2, 3],
  );
  assert.equal(active.exercises[0].sets[0].plannedWeight, "20kg");
  assert.equal(active.exercises[0].sets[0].plannedRest, "90s");
  assert.equal(active.exercises[0].sets[0].plannedRepetitions, "8-10");
  assert.equal(active.exercises[0].exercise.trainingExercises, undefined);
});

test("a prescrição da sessão não muda quando a ficha é alterada", async () => {
  await prisma.trainingExercise.updateMany({
    where: { trainingId },
    data: { weight: "99kg" },
  });
  const result = await request("/trainingSessionRouter", ownerToken);
  assert.equal(result.data.id, active.id);
  assert.equal(result.data.exercises[0].sets[0].plannedWeight, "20kg");
});

test("edição e encerramento rejeitam outro usuário e IDs de série inválidos", async () => {
  const path = `/trainingSessionRouter/${active.id}`;
  assert.equal(
    (
      await request(
        `${path}/sets/${active.exercises[0].sets[0].id}`,
        otherToken,
        "PATCH",
        { status: "completed" },
      )
    ).status,
    404,
  );
  assert.equal(
    (
      await request(`${path}/finish`, otherToken, "PATCH", {
        status: "cancelled",
      })
    ).status,
    404,
  );
  assert.equal(
    (
      await request(`${path}/sets/${randomUUID()}`, ownerToken, "PATCH", {
        status: "completed",
      })
    ).status,
    404,
  );
  assert.equal(
    (
      await request(
        `${path}/sets/${active.exercises[0].sets[0].id}`,
        ownerToken,
        "PATCH",
        { status: "completed", actualWeightKg: -1 },
      )
    ).status,
    400,
  );
});

test("sessão registra resultados e não finaliza com séries pendentes", async () => {
  const path = `/trainingSessionRouter/${active.id}`;
  assert.equal(
    (
      await request(`${path}/finish`, ownerToken, "PATCH", {
        status: "completed",
      })
    ).status,
    409,
  );
  const first = active.exercises[0].sets[0];
  const result = await request(
    `${path}/sets/${first.id}`,
    ownerToken,
    "PATCH",
    { status: "completed", actualRepetitions: 9, actualWeightKg: 22.5 },
  );
  assert.equal(result.status, 200);
  assert.equal(result.data.exercises[0].sets[0].actualRepetitions, 9);
  assert.equal(Number(result.data.exercises[0].sets[0].actualWeightKg), 22.5);
  for (const set of active.exercises
    .flatMap((exercise: any) => exercise.sets)
    .slice(1)) {
    assert.equal(
      (
        await request(`${path}/sets/${set.id}`, ownerToken, "PATCH", {
          status: "skipped",
        })
      ).status,
      200,
    );
  }
  const finished = await request(`${path}/finish`, ownerToken, "PATCH", {
    status: "completed",
  });
  assert.equal(finished.status, 200);
  assert.equal(finished.data.status, "completed");
  assert.ok(finished.data.finishedAt);
  const retry = await request(`${path}/finish`, ownerToken, "PATCH", {
    status: "completed",
  });
  assert.equal(retry.data.finishedAt, finished.data.finishedAt);
  assert.equal(
    (
      await request(`${path}/sets/${first.id}`, ownerToken, "PATCH", {
        status: "skipped",
      })
    ).status,
    409,
  );
  assert.equal(
    (await request("/trainingSessionRouter", ownerToken)).data,
    null,
  );
});

test("histórico contém resultados somente do usuário autenticado", async () => {
  const history = await request("/trainingSessionRouter/history", ownerToken);
  assert.equal(history.data.length, 1);
  assert.equal(history.data[0].id, active.id);
  assert.equal(history.data[0].exercises[0].sets[0].actualRepetitions, 9);
  assert.deepEqual(
    (await request("/trainingSessionRouter/history", otherToken)).data,
    [],
  );
});

test("cancelamento preserva registros e permite iniciar outro treino", async () => {
  const created = await request("/trainingSessionRouter", ownerToken, "POST", {
    trainingId,
  });
  assert.equal(created.status, 201);
  const session = created.data;
  const set = session.exercises[0].sets[0];
  await request(
    `/trainingSessionRouter/${session.id}/sets/${set.id}`,
    ownerToken,
    "PATCH",
    { status: "completed", actualRepetitions: 8 },
  );
  const cancelled = await request(
    `/trainingSessionRouter/${session.id}/finish`,
    ownerToken,
    "PATCH",
    { status: "cancelled" },
  );
  assert.equal(cancelled.data.status, "cancelled");
  assert.equal(cancelled.data.exercises[0].sets[0].actualRepetitions, 8);
  const next = await request("/trainingSessionRouter", ownerToken, "POST", {
    trainingId,
  });
  assert.equal(next.status, 201);
  assert.equal(
    (
      await request(
        `/trainingSessionRouter/${next.data.id}/sets/${set.id}`,
        ownerToken,
        "PATCH",
        { status: "skipped" },
      )
    ).status,
    404,
  );
});
