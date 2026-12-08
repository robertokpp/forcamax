import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import {
  AppText,
  Button,
  Card,
  Chip,
  Field,
  Header,
  Loading,
  Message,
  Screen,
  ui,
} from "../components/UI";
import { theme } from "../configs/theme";
import { useApi } from "../contexts/AuthContext";
import type { Difficulty, Exercise, Tag, TargetMuscle } from "../dtos/api";
import type { AppRoutes } from "../routes/types";
import { errorMessage } from "../services/api";
import { difficultyLabels, tagColors } from "../utils/training";

type SelectedExercise = Exercise & {
  sets: string;
  repetitions: string;
  weight: string;
  interval: string;
};
export function NewTraining({
  navigation,
}: NativeStackScreenProps<AppRoutes, "NewTraining">) {
  const request = useApi();
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [tag, setTag] = useState<Tag>("push");
  const [difficulty, setDifficulty] = useState<Difficulty>("intermediary");
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [muscles, setMuscles] = useState<TargetMuscle[]>([]);
  const [selected, setSelected] = useState<SelectedExercise[]>([]);
  const [muscleIds, setMuscleIds] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inFlight = useRef(false);
  const load = useCallback(() => {
    return Promise.all([
      request<Exercise[]>("/exercises"),
      request<TargetMuscle[]>("/targetmuscles"),
    ])
      .then(([catalog, targets]) => {
        setExercises(catalog);
        setMuscles(targets);
      })
      .catch((error: unknown) => {
        setError(errorMessage(error));
      })
      .finally(() => {
        setLoading(false);
      });
  }, [request]);
  async function reload() {
    setLoading(true);
    setError(null);
    await load();
  }
  useEffect(() => {
    void load();
  }, [load]);
  const normalize = (value: string) =>
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("pt-BR");
  const available = exercises.filter(
    (item) =>
      !selected.some((exercise) => exercise.id === item.id) &&
      normalize(`${item.name} ${item.muscleGroup}`).includes(normalize(search)),
  );
  function update(id: string, values: Partial<SelectedExercise>) {
    setSelected((items) =>
      items.map((item) => (item.id === id ? { ...item, ...values } : item)),
    );
  }
  function next() {
    setError(null);
    if (
      step === 2 &&
      selected.some(
        (item) =>
          !/^\d+$/.test(item.sets) ||
          Number(item.sets) < 1 ||
          Number(item.sets) > 100,
      )
    ) {
      setError("Cada exercício deve ter de 1 a 100 séries.");
      return;
    }
    setStep((value) => Math.min(3, value + 1));
  }
  async function save() {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError(null);
    try {
      await request("/training", {
        method: "POST",
        body: {
          name: name.trim(),
          description: description.trim() || undefined,
          tag,
          difficulty,
          targetMuscleIds: muscleIds,
          exercises: selected.map((item) => ({
            id: item.id,
            sets: Number(item.sets),
            repetitions: item.repetitions.trim(),
            weight: item.weight.trim(),
            interval: item.interval.trim(),
          })),
        },
      });
      navigation.goBack();
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }
  return (
    <Screen>
      <Header
        title="NOVO TREINO"
        subtitle={`Etapa ${step} de 3 · ${step === 1 ? "Seu plano" : step === 2 ? "Exercícios" : "Revisão"}`}
        onBack={() => (step > 1 ? setStep(step - 1) : navigation.goBack())}
      />
      <View style={ui.row}>
        {[1, 2, 3].map((value) => (
          <View
            key={value}
            style={{
              flex: 1,
              height: 4,
              backgroundColor:
                value <= step ? theme.colors.accent : theme.colors.border,
              borderRadius: 2,
            }}
          />
        ))}
      </View>
      {error && (
        <Message
          text={error}
          onRetry={loading || !exercises.length ? reload : undefined}
        />
      )}
      {step === 1 && (
        <>
          <Field
            label="Nome do plano"
            placeholder="Ex.: Peito & Tríceps"
            value={name}
            onChangeText={setName}
            maxLength={100}
          />
          <AppText variant="bold">Divisão</AppText>
          <View style={ui.wrap}>
            {(Object.keys(tagColors) as Tag[]).map((value) => (
              <Chip
                key={value}
                label={value.toUpperCase()}
                selected={tag === value}
                color={tagColors[value]}
                onPress={() => setTag(value)}
              />
            ))}
          </View>
          <AppText variant="bold">Dificuldade</AppText>
          <View style={ui.wrap}>
            {(Object.keys(difficultyLabels) as Difficulty[]).map((value) => (
              <Chip
                key={value}
                label={difficultyLabels[value]}
                selected={difficulty === value}
                onPress={() => setDifficulty(value)}
              />
            ))}
          </View>
          <Field
            label="Descrição (opcional)"
            placeholder="Qual é o foco deste treino?"
            value={description}
            onChangeText={setDescription}
            multiline
            maxLength={1000}
            style={{ minHeight: 96, textAlignVertical: "top" }}
          />
          {!!muscles.length && (
            <>
              <AppText variant="bold">Músculos alvo (opcional)</AppText>
              <View style={ui.wrap}>
                {muscles
                  .filter((item) => item.name)
                  .map((item) => (
                    <Chip
                      key={item.id}
                      label={item.name!}
                      selected={muscleIds.includes(item.id)}
                      onPress={() =>
                        setMuscleIds((ids) =>
                          ids.includes(item.id)
                            ? ids.filter((id) => id !== item.id)
                            : [...ids, item.id],
                        )
                      }
                    />
                  ))}
              </View>
            </>
          )}
        </>
      )}
      {step === 2 && (
        <>
          {loading ? (
            <Loading />
          ) : (
            <>
              <Field
                label="Buscar exercício"
                placeholder="Nome ou músculo"
                value={search}
                onChangeText={setSearch}
              />
              <AppText muted>
                {selected.length} exercícios selecionados · {available.length}{" "}
                disponíveis
              </AppText>
              {!available.length && (
                <AppText muted>
                  {exercises.length
                    ? "Nenhum exercício encontrado para esta busca."
                    : "O catálogo de exercícios ainda não está disponível."}
                </AppText>
              )}
              {available.slice(0, 20).map((item) => (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Adicionar ${item.name}`}
                  disabled={selected.length >= 100}
                  onPress={() =>
                    setSelected((items) =>
                      items.some((exercise) => exercise.id === item.id)
                        ? items
                        : [
                            ...items,
                            {
                              ...item,
                              sets: "3",
                              repetitions: "10-12",
                              weight: "",
                              interval: "60s",
                            },
                          ],
                    )
                  }
                >
                  <Card>
                    <View style={ui.spread}>
                      <View style={{ flex: 1 }}>
                        <AppText variant="bold">{item.name}</AppText>
                        <AppText muted>{item.muscleGroup}</AppText>
                      </View>
                      <Ionicons
                        name="add-circle-outline"
                        size={26}
                        color={theme.colors.accent}
                      />
                    </View>
                  </Card>
                </Pressable>
              ))}
              {available.length > 20 && (
                <AppText muted>
                  Use a busca para encontrar outros exercícios do catálogo.
                </AppText>
              )}
              <AppText variant="heading">SELECIONADOS</AppText>
              {selected.map((item, index) => (
                <Card key={item.id}>
                  <View style={ui.spread}>
                    <AppText variant="bold" style={{ flex: 1 }}>
                      {index + 1}. {item.name}
                    </AppText>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Remover ${item.name}`}
                      onPress={() =>
                        setSelected((items) =>
                          items.filter((exercise) => exercise.id !== item.id),
                        )
                      }
                    >
                      <Ionicons
                        name="trash-outline"
                        size={23}
                        color={theme.colors.danger}
                      />
                    </Pressable>
                  </View>
                  <View style={ui.row}>
                    <Field
                      label={`Séries de ${item.name}`}
                      value={item.sets}
                      keyboardType="number-pad"
                      maxLength={3}
                      onChangeText={(sets) => update(item.id, { sets })}
                    />
                    <Field
                      label={`Reps de ${item.name}`}
                      value={item.repetitions}
                      maxLength={50}
                      onChangeText={(repetitions) =>
                        update(item.id, { repetitions })
                      }
                    />
                  </View>
                  <View style={ui.row}>
                    <Field
                      label={`Carga de ${item.name}`}
                      placeholder="Ex.: 20kg"
                      value={item.weight}
                      maxLength={50}
                      onChangeText={(weight) => update(item.id, { weight })}
                    />
                    <Field
                      label={`Descanso de ${item.name}`}
                      value={item.interval}
                      maxLength={50}
                      onChangeText={(interval) => update(item.id, { interval })}
                    />
                  </View>
                </Card>
              ))}
            </>
          )}
        </>
      )}
      {step === 3 && (
        <Card>
          <View style={ui.wrap}>
            <Chip label={tag.toUpperCase()} selected color={tagColors[tag]} />
            <Chip label={difficultyLabels[difficulty]} />
          </View>
          <AppText variant="heading">{name.toUpperCase()}</AppText>
          {!!description && <AppText muted>{description}</AppText>}
          <AppText muted>
            {selected.length} exercícios ·{" "}
            {selected.reduce((sum, item) => sum + Number(item.sets), 0)} séries
          </AppText>
          {selected.map((item) => (
            <View key={item.id}>
              <AppText variant="bold">{item.name}</AppText>
              <AppText muted>
                {item.sets} × {item.repetitions || "—"} ·{" "}
                {item.weight || "Carga livre"} · descanso {item.interval || "—"}
              </AppText>
            </View>
          ))}
        </Card>
      )}
      {step < 3 ? (
        <Button
          title="Próximo"
          disabled={
            loading || (step === 1 ? name.trim().length < 3 : !selected.length)
          }
          onPress={next}
        />
      ) : (
        <Button title="Salvar plano" loading={busy} onPress={save} />
      )}
      {step > 1 && (
        <Button
          title="Etapa anterior"
          variant="secondary"
          disabled={busy}
          onPress={() => setStep(step - 1)}
        />
      )}
    </Screen>
  );
}
