import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Pressable, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import Ionicons from "@expo/vector-icons/Ionicons";
import {
  AppText,
  Button,
  Card,
  Chip,
  ConfirmDialog,
  Field,
  Header,
  Loading,
  Message,
  Screen,
  ui,
} from "../components/UI";
import { theme } from "../configs/theme";
import { useApi } from "../contexts/AuthContext";
import type { SessionSet, TrainingSession as SessionDTO } from "../dtos/api";
import type { AppRoutes } from "../routes/types";
import { errorMessage } from "../services/api";
import { restStorage } from "../services/storage";
import { actualResults, formatTime, restSeconds } from "../utils/training";

export function TrainingSession({
  navigation,
}: NativeStackScreenProps<AppRoutes, "TrainingSession">) {
  const request = useApi();
  const [session, setSession] = useState<SessionDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inFlight = useRef(false);
  const [index, setIndex] = useState(0);
  const [info, setInfo] = useState(false);
  const [drafts, setDrafts] = useState<
    Record<string, { reps: string; weight: string }>
  >({});
  const [now, setNow] = useState(Date.now);
  const [restUntil, setRestUntil] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const load = useCallback(async () => {
    if (inFlight.current) return;
    setLoading(true);
    setError(null);
    try {
      const current = await request<SessionDTO | null>(
        "/trainingSessionRouter",
      );
      setSession(current);
      setNow(Date.now());
      if (current) {
        setIndex(
          Math.max(
            0,
            current.exercises.findIndex((item) =>
              item.sets.some((set) => set.status === "pending"),
            ),
          ),
        );
        try {
          setRestUntil(await restStorage.read(current.id));
        } catch {
          setRestUntil(0);
        }
      }
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [request]);
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active") void load();
    });
    return () => {
      clearInterval(timer);
      listener.remove();
    };
  }, [load]);
  const exercise = session?.exercises[index];
  const currentSet = exercise?.sets.find((set) => set.status === "pending");
  const sets = session?.exercises.flatMap((item) => item.sets) ?? [];
  const completed = sets.filter((set) => set.status === "completed").length;
  const pending = sets.filter((set) => set.status === "pending").length;
  const canFinish = sets.length > 0 && pending === 0 && completed > 0;
  const rest = Math.max(0, Math.ceil((restUntil - now) / 1000));
  const elapsed = session?.startedAt
    ? (now - new Date(session.startedAt).getTime()) / 1000
    : 0;
  const initialReps = currentSet?.plannedRepetitions?.match(/^\d+$/)?.[0] ?? "";
  const initialWeight =
    currentSet?.plannedWeight
      ?.trim()
      .match(/^(\d+(?:[.,]\d+)?)\s*(?:kg)?$/i)?.[1]
      .replace(",", ".") ?? "";
  const reps = currentSet ? (drafts[currentSet.id]?.reps ?? initialReps) : "";
  const weight = currentSet
    ? (drafts[currentSet.id]?.weight ?? initialWeight)
    : "";
  function updateDraft(changes: Partial<{ reps: string; weight: string }>) {
    if (!currentSet) return;
    setDrafts((previous) => ({
      ...previous,
      [currentSet.id]: {
        ...(previous[currentSet.id] ?? { reps, weight }),
        ...changes,
      },
    }));
  }
  function changeRest(until: number) {
    setRestUntil(until);
    setNow(Date.now());
    if (session)
      void restStorage.save(session.id, until).catch(() => {
        /* O resultado da série já está salvo na API. */
      });
  }
  async function saveSet(set: SessionSet, status: "completed" | "skipped") {
    if (!session || inFlight.current) return;
    let results = {};
    try {
      if (status === "completed") results = actualResults(reps, weight);
    } catch (error) {
      setError(errorMessage(error));
      return;
    }
    inFlight.current = true;
    setBusy(true);
    setError(null);
    try {
      const updated = await request<SessionDTO>(
        `/trainingSessionRouter/${session.id}/sets/${set.id}`,
        { method: "PATCH", body: { status, ...results } },
      );
      setSession(updated);
      const next = updated.exercises.findIndex((item) =>
        item.sets.some((itemSet) => itemSet.status === "pending"),
      );
      if (
        !updated.exercises[index]?.sets.some(
          (itemSet) => itemSet.status === "pending",
        ) &&
        next >= 0
      ) {
        setIndex(next);
        setInfo(false);
      }
      changeRest(
        status === "completed" && next >= 0
          ? Date.now() + restSeconds(set.plannedRest) * 1000
          : 0,
      );
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }
  async function finish() {
    if (!session || inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError(null);
    try {
      await request(`/trainingSessionRouter/${session.id}/finish`, {
        method: "PATCH",
        body: { status: canFinish ? "completed" : "cancelled" },
      });
      void restStorage.remove(session.id).catch(() => {});
      navigation.reset({
        index: 0,
        routes: [{ name: "Home", params: { screen: "History" } }],
      });
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      inFlight.current = false;
      setBusy(false);
      setConfirm(false);
    }
  }
  if (loading && !session)
    return (
      <Screen>
        <Loading />
      </Screen>
    );
  if (!session)
    return (
      <Screen>
        <Header title="SESSÃO DE TREINO" onBack={() => navigation.goBack()} />
        <Message
          text={error ?? "Nenhum treino em andamento."}
          error={!!error}
          onRetry={error ? load : undefined}
        />
        <Button
          title="Voltar aos treinos"
          onPress={() => navigation.goBack()}
        />
      </Screen>
    );
  return (
    <Screen>
      <Header
        title={session.training.name.toUpperCase()}
        subtitle="Sessão ativa"
        onBack={() => navigation.goBack()}
      />
      <View style={ui.spread}>
        <View style={ui.row}>
          <Ionicons name="time-outline" color={theme.colors.accent} size={20} />
          <AppText variant="bold" accessibilityLabel="Tempo de treino">
            {formatTime(elapsed)}
          </AppText>
        </View>
        <Pressable
          disabled={busy}
          accessibilityRole="button"
          onPress={() => setConfirm(true)}
        >
          <AppText style={{ color: theme.colors.danger }}>Encerrar</AppText>
        </Pressable>
      </View>
      <AppText muted>
        {completed} de {sets.length} séries concluídas
      </AppText>
      <View
        style={{
          height: 5,
          borderRadius: 3,
          backgroundColor: theme.colors.surface,
        }}
      >
        <View
          style={{
            height: 5,
            borderRadius: 3,
            backgroundColor: theme.colors.accent,
            width: `${sets.length ? (completed / sets.length) * 100 : 0}%`,
          }}
        />
      </View>
      {error && <Message text={error} onRetry={load} />}
      {exercise && (
        <Card>
          <View style={ui.spread}>
            <AppText muted style={ui.label}>
              {exercise.exercise.muscleGroup}
            </AppText>
            <Chip label={`${index + 1}/${session.exercises.length}`} selected />
          </View>
          <AppText variant="heading">
            {exercise.exerciseName.toUpperCase()}
          </AppText>
          <View style={ui.row}>
            <Chip
              label="Séries"
              selected={!info}
              onPress={() => setInfo(false)}
            />
            <Chip
              label="Como fazer"
              selected={info}
              onPress={() => setInfo(true)}
            />
          </View>
          {info ? (
            <>
              <AppText>
                {exercise.exercise.description ||
                  "Instruções ainda não disponíveis."}
              </AppText>
              <AppText muted>
                Equipamento: {exercise.exercise.equipment ?? "Sem equipamento"}
              </AppText>
            </>
          ) : (
            <>
              <View style={ui.row}>
                {[
                  [
                    "Séries",
                    `${exercise.sets.filter((set) => set.status === "completed").length}/${exercise.sets.length}`,
                  ],
                  ["Reps previstas", currentSet?.plannedRepetitions ?? "—"],
                  ["Carga prevista", currentSet?.plannedWeight ?? "—"],
                ].map(([label, value]) => (
                  <View
                    key={label}
                    style={{
                      flex: 1,
                      backgroundColor: theme.colors.surface,
                      borderRadius: 12,
                      paddingVertical: 14,
                      paddingHorizontal: 6,
                      alignItems: "center",
                      gap: 5,
                    }}
                  >
                    <AppText
                      muted
                      style={{ fontSize: 10, textAlign: "center" }}
                    >
                      {label}
                    </AppText>
                    <AppText variant="bold" style={{ fontSize: 19 }}>
                      {value}
                    </AppText>
                  </View>
                ))}
              </View>
              <View style={ui.wrap}>
                {exercise.sets.map((set) => (
                  <Chip
                    key={set.id}
                    label={`${set.number}${set.status === "completed" ? " ✓" : set.status === "skipped" ? " —" : ""}`}
                    selected={set.status === "completed"}
                  />
                ))}
              </View>
              {rest > 0 && (
                <Card style={{ backgroundColor: theme.colors.accentSoft }}>
                  <AppText
                    variant="heading"
                    style={{ color: theme.colors.accent, textAlign: "center" }}
                  >
                    DESCANSO · {formatTime(rest)}
                  </AppText>
                  <Button
                    title="Pular descanso"
                    variant="secondary"
                    onPress={() => changeRest(0)}
                  />
                </Card>
              )}
              {currentSet ? (
                <>
                  <View style={ui.row}>
                    <Field
                      label="Repetições realizadas"
                      value={reps}
                      onChangeText={(reps) => updateDraft({ reps })}
                      keyboardType="number-pad"
                      editable={!busy}
                      maxLength={5}
                      placeholder={currentSet.plannedRepetitions ?? "Reps"}
                    />
                    <Field
                      label="Carga realizada (kg)"
                      value={weight}
                      onChangeText={(weight) => updateDraft({ weight })}
                      keyboardType="decimal-pad"
                      editable={!busy}
                      maxLength={8}
                      placeholder="Opcional"
                    />
                  </View>
                  <Button
                    title={`Concluir série ${currentSet.number}`}
                    icon="checkmark"
                    loading={busy}
                    disabled={rest > 0}
                    onPress={() => saveSet(currentSet, "completed")}
                  />
                  <Button
                    title={`Pular série ${currentSet.number}`}
                    variant="secondary"
                    disabled={busy}
                    onPress={() => saveSet(currentSet, "skipped")}
                  />
                  <AppText muted style={{ textAlign: "center", fontSize: 12 }}>
                    Descanso previsto:{" "}
                    {currentSet.plannedRest ?? "Não informado"}
                  </AppText>
                </>
              ) : (
                <AppText style={{ color: theme.colors.accent }}>
                  Todas as séries deste exercício foram registradas.
                </AppText>
              )}
            </>
          )}
        </Card>
      )}
      <AppText muted>EXERCÍCIOS DA SESSÃO</AppText>
      <View style={ui.wrap}>
        {session.exercises.map((item, itemIndex) => (
          <Chip
            key={item.id}
            label={`${itemIndex + 1}. ${item.exerciseName}`}
            selected={index === itemIndex}
            onPress={
              busy
                ? undefined
                : () => {
                    setIndex(itemIndex);
                    setInfo(false);
                  }
            }
          />
        ))}
      </View>
      {canFinish && (
        <Button
          title="Finalizar treino"
          icon="checkmark-circle-outline"
          disabled={busy}
          onPress={() => setConfirm(true)}
        />
      )}
      {!pending && !completed && (
        <Message
          error={false}
          text="Todas as séries foram puladas. Encerre a sessão para cancelar este treino."
        />
      )}
      <ConfirmDialog
        visible={confirm}
        title={canFinish ? "TREINO CONCLUÍDO!" : "CANCELAR TREINO?"}
        message={
          canFinish
            ? "Seu esforço será registrado no histórico. Pronto para finalizar?"
            : "As séries já registradas serão preservadas no histórico. A sessão será marcada como cancelada."
        }
        confirmLabel={
          canFinish ? "Confirmar finalização" : "Confirmar cancelamento"
        }
        destructive={!canFinish}
        busy={busy}
        onConfirm={finish}
        onClose={() => setConfirm(false)}
      />
    </Screen>
  );
}
