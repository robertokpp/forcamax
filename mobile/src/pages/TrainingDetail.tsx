import { useCallback, useRef, useState } from "react";
import { View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import {
  AppText,
  Button,
  Card,
  Chip,
  Header,
  Message,
  Screen,
  ui,
} from "../components/UI";
import { useApi } from "../contexts/AuthContext";
import type { TrainingSession } from "../dtos/api";
import type { AppRoutes } from "../routes/types";
import { errorMessage } from "../services/api";
import { difficultyLabels, tagColors } from "../utils/training";

export function TrainingDetail({
  route,
  navigation,
}: NativeStackScreenProps<AppRoutes, "TrainingDetail">) {
  const { training } = route.params;
  const request = useApi();
  const [active, setActive] = useState<TrainingSession | null>(null);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inFlight = useRef(false);
  const check = useCallback(async () => {
    setChecking(true);
    setError(null);
    try {
      setActive(
        await request<TrainingSession | null>("/trainingSessionRouter"),
      );
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setChecking(false);
    }
  }, [request]);
  useFocusEffect(
    useCallback(() => {
      void check();
    }, [check]),
  );
  async function start() {
    if (inFlight.current) return;
    if (active) {
      navigation.navigate("TrainingSession");
      return;
    }
    inFlight.current = true;
    setBusy(true);
    setError(null);
    try {
      await request("/trainingSessionRouter", {
        method: "POST",
        body: { trainingId: training.id },
      });
      navigation.navigate("TrainingSession");
    } catch (error) {
      setError(errorMessage(error));
      try {
        setActive(
          await request<TrainingSession | null>("/trainingSessionRouter"),
        );
      } catch {
        /* A mensagem original permite tentar novamente. */
      }
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }
  return (
    <Screen>
      <Header
        title={training.name.toUpperCase()}
        subtitle="Seu plano de treino"
        onBack={() => navigation.goBack()}
      />
      <View style={ui.wrap}>
        <Chip
          label={training.tag.toUpperCase()}
          color={tagColors[training.tag]}
          selected
        />
        <Chip label={difficultyLabels[training.difficulty]} />
      </View>
      {training.description && <AppText muted>{training.description}</AppText>}
      {error && <Message text={error} onRetry={check} />}
      {active && (
        <Message
          error={false}
          text={`Você já tem um treino em andamento: ${active.training.name}. Retome a sessão para continuar.`}
        />
      )}
      <Button
        title={active ? "Retomar sessão ativa" : "Iniciar treino"}
        icon="play"
        loading={busy || checking}
        disabled={!training.exercises.length}
        onPress={start}
      />
      <Header
        title="EXERCÍCIOS"
        subtitle={`${training.exercises.length} movimentos`}
      />
      {training.exercises.map((exercise, index) => (
        <Card key={exercise.id}>
          <View style={ui.row}>
            <AppText variant="heading" style={{ width: 36 }}>
              {String(index + 1).padStart(2, "0")}
            </AppText>
            <View style={{ flex: 1 }}>
              <AppText variant="bold">{exercise.name}</AppText>
              <AppText muted>{exercise.muscleGroup}</AppText>
            </View>
          </View>
          <View style={ui.wrap}>
            <Chip
              label={`${exercise.set ?? 1} × ${exercise.repetitions ?? "—"}`}
            />
            <Chip label={exercise.weight ?? "Carga livre"} />
            <Chip label={`Descanso: ${exercise.interval ?? "—"}`} />
          </View>
        </Card>
      ))}
    </Screen>
  );
}
