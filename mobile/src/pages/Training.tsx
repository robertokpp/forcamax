import { useCallback, useState } from "react";
import { Pressable, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import type { CompositeScreenProps } from "@react-navigation/native";
import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import Ionicons from "@expo/vector-icons/Ionicons";
import {
  AppText,
  Brand,
  Button,
  Card,
  Chip,
  Header,
  Loading,
  Message,
  Screen,
  ui,
} from "../components/UI";
import { theme } from "../configs/theme";
import { useApi, useAuth } from "../contexts/AuthContext";
import type { Training as TrainingDTO, TrainingSession } from "../dtos/api";
import type { AppRoutes, HomeTabs } from "../routes/types";
import { errorMessage } from "../services/api";
import { difficultyLabels, tagColors } from "../utils/training";

type Props = CompositeScreenProps<
  BottomTabScreenProps<HomeTabs, "Trainings">,
  NativeStackScreenProps<AppRoutes>
>;
export function Training({ navigation }: Props) {
  const request = useApi();
  const { session } = useAuth();
  const [trainings, setTrainings] = useState<TrainingDTO[]>([]);
  const [active, setActive] = useState<TrainingSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [plans, current] = await Promise.all([
        request<TrainingDTO[]>("/training"),
        request<TrainingSession | null>("/trainingSessionRouter"),
      ]);
      setTrainings(plans);
      setActive(current);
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
      <View style={ui.spread}>
        <Brand />
        <AppText muted>Olá, {session?.user.name.split(" ")[0]}</AppText>
      </View>
      <Header
        title="MEUS TREINOS"
        subtitle="Consistência transforma"
        action={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Novo treino"
            onPress={() => navigation.navigate("NewTraining")}
            style={ui.brand}
          >
            <Ionicons name="add" size={26} color={theme.colors.background} />
          </Pressable>
        }
      />
      {active && (
        <Card
          style={{
            backgroundColor: theme.colors.accentSoft,
            borderColor: theme.colors.accent,
          }}
        >
          <AppText variant="bold" style={{ color: theme.colors.accent }}>
            SESSÃO EM ANDAMENTO
          </AppText>
          <AppText variant="heading">{active.training.name}</AppText>
          <Button
            title="Retomar treino"
            icon="play"
            onPress={() => navigation.navigate("TrainingSession")}
          />
        </Card>
      )}
      {error && <Message text={error} onRetry={load} />}
      {loading && !trainings.length ? (
        <Loading />
      ) : !error && !trainings.length ? (
        <Card>
          <Ionicons
            name="barbell-outline"
            size={42}
            color={theme.colors.accent}
          />
          <AppText variant="heading">SEU PRIMEIRO TREINO</AppText>
          <AppText muted>
            Monte seu plano com os exercícios, séries e cargas que fazem parte
            da sua rotina.
          </AppText>
          <Button
            title="Criar treino"
            onPress={() => navigation.navigate("NewTraining")}
          />
        </Card>
      ) : (
        <>
          <AppText muted>
            {trainings.length}{" "}
            {trainings.length === 1 ? "plano disponível" : "planos disponíveis"}
          </AppText>
          {trainings.map((training) => (
            <Pressable
              key={training.id}
              accessibilityRole="button"
              accessibilityLabel={`Abrir treino ${training.name}`}
              onPress={() =>
                navigation.navigate("TrainingDetail", { training })
              }
            >
              <Card>
                <View style={ui.wrap}>
                  <Chip
                    label={training.tag.toUpperCase()}
                    color={tagColors[training.tag]}
                    selected
                  />
                  <Chip label={difficultyLabels[training.difficulty]} />
                </View>
                <View style={ui.spread}>
                  <AppText variant="heading" style={{ flex: 1 }}>
                    {training.name.toUpperCase()}
                  </AppText>
                  <Ionicons
                    name="arrow-forward"
                    size={22}
                    color={theme.colors.accent}
                  />
                </View>
                <AppText muted>
                  {training.exercises.length} exercícios ·{" "}
                  {training.exercises.reduce(
                    (total, item) => total + (item.set ?? 1),
                    0,
                  )}{" "}
                  séries
                </AppText>
              </Card>
            </Pressable>
          ))}
        </>
      )}
    </Screen>
  );
}
