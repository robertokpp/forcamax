import { Button } from "../components/Button";
import { IconCheck, IconClock, IconX } from "../components/Icons";
import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router";
import { api, apiError } from "../services/api";
import type {
  SessionSet,
  TrainingSessionResponse,
} from "../dtos/training-session";

function formatTime(seconds: number) {
  const value = Math.max(0, Math.floor(seconds));
  return `${Math.floor(value / 60)
    .toString()
    .padStart(2, "0")}:${(value % 60).toString().padStart(2, "0")}`;
}

function restSeconds(value: string | null) {
  const match = value
    ?.trim()
    .match(
      /^(\d+(?:[.,]\d+)?)\s*(s|seg|segs|segundo|segundos|m|min|mins|minuto|minutos)?$/i,
    );
  if (!match) return 0;
  const unit = match[2]?.toLowerCase() ?? "s";
  return Math.round(
    Number(match[1].replace(",", ".")) * (unit.startsWith("m") ? 60 : 1),
  );
}

export function TrainingSession() {
  const [pages, setPages] = useState(1);
  const [session, setSession] = useState<TrainingSessionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [exerciseIndex, setExerciseIndex] = useState(0);
  const [repetitions, setRepetitions] = useState("");
  const [weight, setWeight] = useState("");
  const [now, setNow] = useState(Date.now());
  const [restUntil, setRestUntil] = useState(0);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const navigate = useNavigate();

  async function fetchSession() {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get<TrainingSessionResponse | null>(
        "/trainingSessionRouter",
      );
      setSession(data);
      if (data) {
        const index = data.exercises.findIndex((exercise) =>
          exercise.sets.some((set) => set.status === "pending"),
        );
        setExerciseIndex(Math.max(0, index));
        const stored = Number(
          sessionStorage.getItem(`forcamax:rest:${data.id}`),
        );
        setRestUntil(Number.isFinite(stored) ? stored : 0);
      }
    } catch (error) {
      setError(apiError(error, "Não foi possível carregar a sessão."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchSession();
  }, []);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const exercise = session?.exercises[exerciseIndex];
  const currentSet = exercise?.sets.find((set) => set.status === "pending");
  const sets = session?.exercises.flatMap((item) => item.sets) ?? [];
  const completed = sets.filter((set) => set.status === "completed").length;
  const remaining = sets.filter((set) => set.status === "pending").length;
  const canFinish = sets.length > 0 && remaining === 0 && completed > 0;
  const restRemaining = Math.max(0, Math.ceil((restUntil - now) / 1000));
  const elapsed = session?.startedAt
    ? (now - new Date(session.startedAt).getTime()) / 1000
    : 0;

  useEffect(() => {
    setRepetitions(currentSet?.plannedRepetitions?.match(/^\d+$/)?.[0] ?? "");
    const plannedWeight = currentSet?.plannedWeight
      ?.trim()
      .match(/^(\d+(?:[.,]\d+)?)\s*(?:kg)?$/i);
    setWeight(plannedWeight ? plannedWeight[1].replace(",", ".") : "");
  }, [currentSet?.id]);

  function changeRest(until: number) {
    setRestUntil(until);
    setNow(Date.now());
    if (session)
      sessionStorage.setItem(`forcamax:rest:${session.id}`, String(until));
  }

  async function saveSet(set: SessionSet, status: "completed" | "skipped") {
    if (!session || savingRef.current) return;
    const reps = repetitions.trim() === "" ? null : Number(repetitions);
    const kg = weight.trim() === "" ? null : Number(weight.replace(",", "."));
    if (
      status === "completed" &&
      (reps === null ||
        !Number.isInteger(reps) ||
        reps < 0 ||
        reps > 10000 ||
        (kg !== null && (!Number.isFinite(kg) || kg < 0 || kg > 99999.99)))
    ) {
      setError(
        "Informe as repetições realizadas e uma carga válida em kg (opcional).",
      );
      return;
    }
    savingRef.current = true;
    setSaving(true);
    setError(null);
    try {
      const { data } = await api.patch<TrainingSessionResponse>(
        `/trainingSessionRouter/${session.id}/sets/${set.id}`,
        {
          status,
          actualRepetitions: status === "completed" ? reps : null,
          actualWeightKg: status === "completed" ? kg : null,
        },
      );
      setSession(data);
      const next = data.exercises.findIndex((item) =>
        item.sets.some((itemSet) => itemSet.status === "pending"),
      );
      if (
        !data.exercises[exerciseIndex]?.sets.some(
          (itemSet) => itemSet.status === "pending",
        ) &&
        next >= 0
      )
        setExerciseIndex(next);
      const pending = data.exercises.some((item) =>
        item.sets.some((itemSet) => itemSet.status === "pending"),
      );
      changeRest(
        status === "completed" && pending
          ? Date.now() + restSeconds(set.plannedRest) * 1000
          : 0,
      );
    } catch (error) {
      setError(
        apiError(error, "Não foi possível salvar a série. Tente novamente."),
      );
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  async function finish(status: "completed" | "cancelled") {
    if (!session || savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setError(null);
    try {
      await api.patch(`/trainingSessionRouter/${session.id}/finish`, {
        status,
      });
      sessionStorage.removeItem(`forcamax:rest:${session.id}`);
      navigate("/Treinos");
    } catch (error) {
      setError(apiError(error, "Não foi possível encerrar o treino."));
    } finally {
      savingRef.current = false;
      setSaving(false);
      setConfirmFinish(false);
    }
  }

  if (loading)
    return (
      <main className="min-h-screen bg-background p-6 text-white" role="status">
        Carregando sessão...
      </main>
    );
  if (!session)
    return (
      <main className="min-h-screen bg-background p-6 text-white">
        <p role={error ? "alert" : "status"}>
          {error ?? "Nenhum treino em andamento."}
        </p>
        {error && (
          <Button className="mt-4 w-fit" onClick={fetchSession}>
            Tentar novamente
          </Button>
        )}
        <Button
          variant="ghost"
          className="mt-4 w-fit"
          onClick={() => navigate("/Treinos")}
        >
          Voltar aos treinos
        </Button>
      </main>
    );

  return (
    <main className="min-h-screen w-full overflow-y-auto bg-background text-white">
      <header className="p-4 border-b border-border flex flex-wrap justify-between items-center gap-3">
        <Button
          onClick={() => setConfirmFinish(true)}
          disabled={saving}
          variant="ghost"
          className="w-fit text-muted-foreground"
        >
          <IconX color="#6B6B78" />
          Encerrar
        </Button>
        <div className="flex flex-col items-center">
          <span className="text-xs text-muted-foreground">Sessão ativa</span>
          <h1 className="font-heading text-xl font-bold uppercase">
            {session.training.name}
          </h1>
        </div>
        <div className="flex items-center gap-2 bg-secondary px-3 py-2 rounded-lg">
          <IconClock color="#C8F135" />
          <span className="font-mono" aria-label="Tempo de treino">
            {formatTime(elapsed)}
          </span>
        </div>
      </header>
      <section className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
        {error && (
          <p role="alert" className="mb-4 text-destructive">
            {error}
          </p>
        )}
        <div className="mb-5 flex items-center justify-between text-sm text-muted-foreground">
          <span>
            {completed} de {sets.length} séries concluídas
          </span>
          <Button
            variant="ghost"
            className="w-fit p-0"
            onClick={() => navigate("/Treinos")}
          >
            Voltar aos treinos
          </Button>
        </div>
        {exercise && (
          <div>
            <div className="flex flex-wrap justify-between gap-4 bg-accent/20 p-5 items-center rounded-t-2xl">
              <div>
                <span className="font-sans text-sm text-muted-foreground uppercase">
                  {exercise.exercise.muscleGroup}
                </span>
                <h2 className="font-heading font-bold text-2xl uppercase">
                  {exercise.exerciseName}
                </h2>
              </div>
              <div className="flex gap-2 items-center">
                <div
                  className="flex rounded-md bg-secondary p-1 gap-1"
                  role="tablist"
                  aria-label="Detalhes do exercício"
                >
                  <button
                    role="tab"
                    aria-selected={pages === 1}
                    className={`rounded-md py-2 px-3 cursor-pointer text-sm ${pages === 1 ? "bg-card text-white" : "text-muted-foreground"}`}
                    onClick={() => setPages(1)}
                  >
                    Séries
                  </button>
                  <button
                    role="tab"
                    aria-selected={pages === 2}
                    className={`rounded-md py-2 px-3 cursor-pointer text-sm ${pages === 2 ? "bg-card text-white" : "text-muted-foreground"}`}
                    onClick={() => setPages(2)}
                  >
                    Como fazer
                  </button>
                </div>
                <span className="rounded-md bg-accent p-2 text-background font-mono text-sm">
                  {exerciseIndex + 1}/{session.exercises.length}
                </span>
              </div>
            </div>
            <div
              className="p-5 bg-card border border-border rounded-b-2xl"
              role="tabpanel"
            >
              {pages === 2 ? (
                <div className="space-y-3">
                  <p>
                    {exercise.exercise.description ||
                      "Instruções ainda não disponíveis."}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Equipamento:{" "}
                    {exercise.exercise.equipment ?? "Sem equipamento"}
                  </p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      [
                        "Séries",
                        `${exercise.sets.filter((set) => set.status === "completed").length}/${exercise.sets.length}`,
                      ],
                      ["Reps previstas", currentSet?.plannedRepetitions ?? "—"],
                      ["Carga prevista", currentSet?.plannedWeight ?? "—"],
                    ].map(([label, value]) => (
                      <div
                        key={label}
                        className="bg-secondary rounded-xl flex flex-col items-center p-3 sm:p-5 justify-center"
                      >
                        <span className="text-xs text-muted-foreground text-center uppercase">
                          {label}
                        </span>
                        <p className="text-xl sm:text-2xl font-bold text-center break-all">
                          {value}
                        </p>
                      </div>
                    ))}
                  </div>
                  <div className="flex flex-wrap justify-center gap-2 py-5">
                    {exercise.sets.map((set) => (
                      <span
                        key={set.id}
                        title={`Série ${set.number}: ${set.status === "completed" ? "concluída" : set.status === "skipped" ? "pulada" : "pendente"}`}
                        className={`rounded-full px-3 py-1 text-sm ${set.status === "completed" ? "bg-accent text-background" : set.status === "skipped" ? "bg-secondary text-muted-foreground line-through" : "border border-border"}`}
                      >
                        {set.number}
                        {set.status === "completed" ? " ✓" : ""}
                      </span>
                    ))}
                  </div>
                  {restRemaining > 0 && (
                    <div className="mb-4 rounded-xl border border-accent/30 bg-accent/10 p-4 text-center">
                      <p className="text-accent">
                        Descanso ·{" "}
                        <span className="font-mono">
                          {formatTime(restRemaining)}
                        </span>
                      </p>
                      <Button
                        variant="ghost"
                        className="mx-auto mt-1 w-fit"
                        onClick={() => changeRest(0)}
                      >
                        Pular descanso
                      </Button>
                    </div>
                  )}
                  {currentSet ? (
                    <>
                      <div className="grid grid-cols-2 gap-3 mb-4">
                        <label className="text-sm text-muted-foreground">
                          Repetições realizadas
                          <input
                            aria-label="Repetições realizadas"
                            type="number"
                            inputMode="numeric"
                            min="0"
                            max="10000"
                            step="1"
                            value={repetitions}
                            onChange={(event) =>
                              setRepetitions(event.target.value)
                            }
                            disabled={saving}
                            className="mt-1 w-full rounded-lg border border-border bg-secondary p-3 text-white"
                          />
                        </label>
                        <label className="text-sm text-muted-foreground">
                          Carga realizada (kg)
                          <input
                            aria-label="Carga realizada em kg"
                            type="number"
                            inputMode="decimal"
                            min="0"
                            max="99999.99"
                            step="0.01"
                            value={weight}
                            onChange={(event) => setWeight(event.target.value)}
                            disabled={saving}
                            className="mt-1 w-full rounded-lg border border-border bg-secondary p-3 text-white"
                          />
                        </label>
                      </div>
                      <Button
                        isLoading={saving}
                        disabled={restRemaining > 0}
                        onClick={() => saveSet(currentSet, "completed")}
                      >
                        <IconCheck />
                        {saving
                          ? "Salvando..."
                          : `Concluir série ${currentSet.number}`}
                      </Button>
                      <Button
                        variant="ghost"
                        disabled={saving}
                        onClick={() => saveSet(currentSet, "skipped")}
                      >
                        Pular série {currentSet.number}
                      </Button>
                      <p className="text-center text-xs text-muted-foreground mt-2">
                        Descanso previsto:{" "}
                        {currentSet.plannedRest ?? "Não informado"}
                      </p>
                    </>
                  ) : (
                    <p className="text-center text-accent">
                      Todas as séries deste exercício foram registradas.
                    </p>
                  )}
                </>
              )}
            </div>
          </div>
        )}
        <nav
          aria-label="Exercícios da sessão"
          className="mt-5 flex flex-wrap gap-2"
        >
          {session.exercises.map((item, index) => (
            <button
              key={item.id}
              disabled={saving}
              aria-current={index === exerciseIndex ? "step" : undefined}
              onClick={() => {
                setExerciseIndex(index);
                setPages(1);
              }}
              className={`rounded-lg border px-3 py-2 text-sm cursor-pointer ${index === exerciseIndex ? "border-accent text-accent" : "border-border text-muted-foreground"}`}
            >
              {index + 1}. {item.exerciseName}
            </button>
          ))}
        </nav>
        {canFinish && (
          <Button
            className="mt-6"
            disabled={saving}
            onClick={() => setConfirmFinish(true)}
          >
            Finalizar treino
          </Button>
        )}
        {!remaining && !completed && (
          <p className="mt-6 text-muted-foreground">
            Todas as séries foram puladas. Encerre a sessão para cancelar o
            treino.
          </p>
        )}
      </section>
      {confirmFinish && (
        <div
          className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50"
          role="presentation"
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="finish-title"
            className="bg-card border border-border rounded-2xl p-6 w-full max-w-sm"
            onKeyDown={(event) => {
              if (event.key === "Escape" && !saving) setConfirmFinish(false);
            }}
          >
            <h2 id="finish-title" className="font-heading font-bold text-2xl">
              {canFinish ? "Finalizar treino?" : "Cancelar este treino?"}
            </h2>
            <p className="my-4 text-sm text-muted-foreground">
              {canFinish
                ? "Os resultados serão salvos no seu histórico."
                : "A sessão será marcada como cancelada. As séries já registradas serão preservadas no histórico."}
            </p>
            <Button
              autoFocus
              isLoading={saving}
              onClick={() => finish(canFinish ? "completed" : "cancelled")}
            >
              {canFinish ? "Confirmar finalização" : "Confirmar cancelamento"}
            </Button>
            <Button
              variant="ghost"
              disabled={saving}
              onClick={() => setConfirmFinish(false)}
            >
              Continuar treinando
            </Button>
          </section>
        </div>
      )}
    </main>
  );
}
