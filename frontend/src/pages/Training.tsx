import { useEffect, useRef, useState } from "react";
import { Button } from "../components/Button";
import { api, apiError } from "../services/api";
import type { TrainingSessionResponse } from "../dtos/training-session";
import {
  IconArrowRight,
  IconClock,
  IconFlame,
  IconHeart,
  IconLayers,
  IconPlay,
  IconPlus,
} from "../components/Icons";
import { Card } from "../components/Card";
import { CardExercise } from "../components/CardExercise";
import { useNavigate } from "react-router";

interface Training {
  id: string;
  name: string;
  description: string;
  exercises: {
    id: string;
    name: string;
    muscleGroup: string;
    interval: string | null;
    weight: string | null;
    repetitions: string | null;
    set: number | null;
  }[];
  difficulty: "beginner" | "intermediary" | "advanced";
  tag: "push" | "pull" | "legs" | "full" | "core" | "hit";
}

export function Training() {
  const [trainings, setTrainings] = useState<Training[]>([]);
  const [exercises, setExercises] = useState<Training>();
  const [openCard, setOpenCard] = useState("");
  const [pages, setPages] = useState(1);
  const [activeSession, setActiveSession] =
    useState<TrainingSessionResponse | null>(null);
  const [history, setHistory] = useState<TrainingSessionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const startingRef = useRef(false);

  const navigate = useNavigate();

  async function fetchTraining() {
    setLoading(true);
    setError(null);
    try {
      const [response, active, past] = await Promise.all([
        api.get<Training[]>("/training"),
        api.get<TrainingSessionResponse | null>("/trainingSessionRouter"),
        api.get<TrainingSessionResponse[]>("/trainingSessionRouter/history"),
      ]);
      setTrainings(response.data);
      setActiveSession(active.data);
      setHistory(past.data);
    } catch (error) {
      setError(apiError(error, "Não foi possível carregar seus treinos."));
    } finally {
      setLoading(false);
    }
  }

  function openCards(trainingId: Training) {
    setExercises(trainingId);
  }

  async function startWorkout() {
    if (!exercises || startingRef.current) return;
    startingRef.current = true;
    setStarting(true);
    setError(null);
    try {
      await api.post("/trainingSessionRouter", { trainingId: exercises.id });
      navigate("/SessaoTreino");
    } catch (error) {
      setError(apiError(error, "Não foi possível iniciar o treino."));
      try {
        const active = await api.get<TrainingSessionResponse | null>(
          "/trainingSessionRouter",
        );
        setActiveSession(active.data);
      } catch {
        /* A mensagem original permanece disponível para tentar novamente. */
      }
    } finally {
      startingRef.current = false;
      setStarting(false);
    }
  }

  useEffect(() => {
    fetchTraining();
  }, []);

  return (
    <div className="w-full h-full flex flex-col">
      <header className="text-white pl-20 pr-4 py-2 border-b flex justify-between items-center">
        <div>
          <h2 className="font-bold font-heading text-xl">TREINOS</h2>
        </div>
        <div>
          <div className="flex justify-center items-center p-2 bg-accent/10 rounded-full border border-accent">
            <IconHeart color="#c8f135"></IconHeart>
          </div>
        </div>
      </header>

      <section className="p-6">
        <div className="text-white flex justify-between">
          <div>
            <h3 className="font-bold font-heading text-2xl">MEUS TREINOS</h3>
            {!loading && !error && trainings.length === 0 && (
              <small className="font-sans text-xs text-muted-foreground">
                Ainda não há treinos
              </small>
            )}
            {!loading &&
              trainings.length > 0 &&
              (trainings.length === 1 ? (
                <small className="font-sans text-xs text-muted-foreground">
                  {`${trainings.length} Plano`}
                </small>
              ) : (
                <small className="font-sans text-xs text-muted-foreground">
                  {`${trainings.length} Planos`}
                </small>
              ))}
          </div>
          <Button
            title="Novo treino"
            className="w-fit"
            onClick={() => navigate("/Novo-treino")}
          >
            <IconPlus />
          </Button>
        </div>

        <div className=" flex rounded-md text-white bg-[#1E1E22] w-fit p-1 gap-2 mt-4">
          <button
            className={`rounded-md py-1 px-4 cursor-pointer font-sans text-muted-foreground text-sm outline-0 ${pages === 1 && "bg-card text-white"}`}
            onClick={() => setPages(1)}
          >
            Planos
          </button>

          <button
            className={`rounded-md py-1 px-4 cursor-pointer text-muted-foreground text-sm outline-0 ${pages === 2 && "bg-card text-white"}`}
            onClick={() => setPages(2)}
          >
            Histórico
          </button>
        </div>
      </section>

      {loading && (
        <p className="p-6 text-muted-foreground" role="status">
          Carregando treinos...
        </p>
      )}
      {error && (
        <div className="px-6 text-destructive" role="alert">
          {error}
          <Button variant="ghost" className="w-fit" onClick={fetchTraining}>
            Tentar novamente
          </Button>
        </div>
      )}
      {activeSession && (
        <div className="mx-4 mb-4 rounded-xl border border-accent/40 bg-accent/10 p-4 text-white">
          <p>Treino em andamento: {activeSession.training.name}</p>
          <Button
            className="mt-3 w-fit"
            onClick={() => navigate("/SessaoTreino")}
          >
            Retomar treino
          </Button>
        </div>
      )}
      {!loading && pages === 1 && (
        <section className="p-4 flex flex-col gap-4">
          {trainings.map((item, index) => (
            <Card
              onClick={() => {
                openCards(trainings[index]);
                setOpenCard(item.id);
              }}
              className={`${openCard === item.id && "border-accent"}`}
              key={item.id}
              tag={item.tag}
              title={item.name}
              difficulty={item.difficulty}
              exercises={item.exercises.length}
            ></Card>
          ))}

          {exercises && (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-4">
                <div className="flex gap-4">
                  <div className="flex-1">
                    <div className="bg-card border border-[#252526] text-white rounded-xl flex flex-col items-center p-5 gap-2 h-full">
                      <IconClock color="#6B6B78"></IconClock>
                      <p className="text-[18px] font-bold text-center">{`${exercises.exercises.length * 6} min`}</p>
                      <span className="text-[12px] text-muted-foreground nowrap">
                        Duração
                      </span>
                    </div>
                  </div>
                  <div className="flex-1">
                    <div className="bg-card border border-[#252526]  p-4 text-white rounded-xl flex flex-col items-center gap-2 h-full">
                      <IconLayers color="#6B6B78"></IconLayers>
                      <p className="text-[18px] font-bold text-center">
                        {exercises.exercises.length}
                      </p>
                      <span className="text-[12px] text-muted-foreground">
                        Exercícios
                      </span>
                    </div>
                  </div>
                  <div className="flex-1">
                    <div className="bg-card border border-[#252526]  p-4 text-white rounded-xl flex flex-col items-center gap-2 h-full">
                      <IconFlame color="#6B6B78"></IconFlame>
                      <p className="text-[18px] font-bold text-center">{`${exercises.exercises.length * 60} kcal`}</p>
                      <span className="text-[12px] text-muted-foreground">
                        Calorias
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <p className="text-muted-foreground text-[12px] font-sans">
                    {exercises.description}
                  </p>
                </div>
              </div>

              <div className="flex justify-between">
                <h2 className="font-heading font-bold text-[18px] text-white">
                  EXERCÍCIOS
                </h2>
                <span className="text-muted-foreground">{`${exercises?.exercises.length} movimentos`}</span>
              </div>

              {exercises?.exercises.map((exercise, index) => (
                <CardExercise
                  key={exercise.id}
                  index={index}
                  name={exercise.name}
                  muscleGroup={exercise.muscleGroup}
                  set={exercise.set}
                  repetitions={exercise.repetitions}
                  interval={exercise.interval}
                  weight={exercise.weight}
                ></CardExercise>
              ))}
              <div>
                <Button
                  onClick={startWorkout}
                  isLoading={starting}
                  disabled={!!activeSession}
                >
                  <IconPlay></IconPlay>
                  {starting ? "INICIANDO..." : "INICIAR TREINO"}
                  <IconArrowRight></IconArrowRight>
                </Button>
              </div>
            </div>
          )}
        </section>
      )}

      {!loading && pages === 2 && (
        <section className="p-4 flex flex-col gap-2">
          <p className="text-sm text-muted-foreground">
            Últimas 50 sessões encerradas
          </p>
          {!history.length && (
            <p className="text-white">
              Você ainda não tem sessões no histórico.
            </p>
          )}
          {history.map((session) => (
            <article
              key={session.id}
              className="rounded-xl border border-border bg-card p-5 text-white"
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-heading text-xl font-bold">
                  {session.training.name}
                </h3>
                <span
                  className={
                    session.status === "completed"
                      ? "text-accent"
                      : "text-muted-foreground"
                  }
                >
                  {session.status === "completed" ? "Concluído" : "Cancelado"}
                </span>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                {session.startedAt &&
                  new Date(session.startedAt).toLocaleString("pt-BR")}{" "}
                ·{" "}
                {
                  session.exercises
                    .flatMap((exercise) => exercise.sets)
                    .filter((set) => set.status === "completed").length
                }{" "}
                séries concluídas
              </p>
              <details className="mt-3 text-sm">
                <summary className="cursor-pointer text-accent">
                  Ver resultados
                </summary>
                {session.exercises.map((exercise) => (
                  <div key={exercise.id} className="mt-3">
                    <p className="font-bold">{exercise.exerciseName}</p>
                    {exercise.sets.map((set) => (
                      <p key={set.id} className="text-muted-foreground">
                        Série {set.number}:{" "}
                        {set.status === "completed"
                          ? `${set.actualRepetitions ?? "—"} reps · ${set.actualWeightKg ?? "—"} kg`
                          : set.status === "skipped"
                            ? "Pulada"
                            : "Não realizada"}
                      </p>
                    ))}
                  </div>
                ))}
              </details>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
