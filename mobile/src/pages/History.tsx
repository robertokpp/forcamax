import { useCallback, useState } from "react";
import { Pressable, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import {
  AppText,
  Card,
  Chip,
  Header,
  Loading,
  Message,
  Screen,
  ui,
} from "../components/UI";
import { useApi } from "../contexts/AuthContext";
import type { TrainingSession } from "../dtos/api";
import { errorMessage } from "../services/api";
import { formatTime } from "../utils/training";
import { theme } from "../configs/theme";

export function History() {
  const request = useApi();
  const [history, setHistory] = useState<TrainingSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setHistory(
        await request<TrainingSession[]>("/trainingSessionRouter/history"),
      );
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
  return (
    <Screen refreshing={loading} onRefresh={load}>
      <Header title="SEU HISTÓRICO" subtitle="Cada treino conta" />
      <AppText muted>Últimas 50 sessões encerradas.</AppText>
      {error && <Message text={error} onRetry={load} />}
      {loading && !history.length ? (
        <Loading />
      ) : !error && !history.length ? (
        <Message
          error={false}
          text="Seu histórico começa no primeiro treino. As sessões concluídas e canceladas aparecerão aqui."
        />
      ) : (
        history.map((session) => {
          const sets = session.exercises.flatMap((item) => item.sets);
          const completed = sets.filter(
            (set) => set.status === "completed",
          ).length;
          const duration =
            session.startedAt && session.finishedAt
              ? (new Date(session.finishedAt).getTime() -
                  new Date(session.startedAt).getTime()) /
                1000
              : 0;
          return (
            <Card key={session.id}>
              <View style={ui.spread}>
                <AppText muted>
                  {session.startedAt
                    ? new Date(session.startedAt).toLocaleDateString("pt-BR", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })
                    : "Sem data"}
                </AppText>
                <Chip
                  label={
                    session.status === "completed" ? "Concluído" : "Cancelado"
                  }
                  selected={session.status === "completed"}
                />
              </View>
              <AppText variant="heading">
                {session.training.name.toUpperCase()}
              </AppText>
              <AppText muted>
                {completed} de {sets.length} séries · {formatTime(duration)}
              </AppText>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: expanded === session.id }}
                onPress={() =>
                  setExpanded(expanded === session.id ? null : session.id)
                }
              >
                <AppText variant="bold" style={{ color: theme.colors.accent }}>
                  {expanded === session.id
                    ? "Ocultar resultados"
                    : "Ver resultados"}
                </AppText>
              </Pressable>
              {expanded === session.id &&
                session.exercises.map((exercise) => (
                  <View key={exercise.id} style={{ gap: 5 }}>
                    <AppText variant="bold">{exercise.exerciseName}</AppText>
                    {exercise.sets.map((set) => (
                      <AppText key={set.id} muted>
                        Série {set.number}:{" "}
                        {set.status === "completed"
                          ? `${set.actualRepetitions ?? "—"} reps · ${set.actualWeightKg ?? "—"} kg`
                          : set.status === "skipped"
                            ? "Pulada"
                            : "Não realizada"}
                      </AppText>
                    ))}
                  </View>
                ))}
            </Card>
          );
        })
      )}
    </Screen>
  );
}
