import type { Difficulty, Tag } from "../dtos/api";
export const difficultyLabels: Record<Difficulty, string> = {
  beginner: "Iniciante",
  intermediary: "Intermediário",
  advanced: "Avançado",
};
export const tagColors: Record<Tag, string> = {
  push: "#C8F135",
  pull: "#38BDF8",
  legs: "#FB923C",
  full: "#A78BFA",
  core: "#34D399",
  hit: "#F43F5E",
};
export function formatTime(seconds: number) {
  const value = Math.max(0, Math.floor(seconds));
  return `${Math.floor(value / 60)
    .toString()
    .padStart(2, "0")}:${(value % 60).toString().padStart(2, "0")}`;
}
export function restSeconds(value: string | null) {
  const match = value
    ?.trim()
    .match(
      /^(\d+(?:[.,]\d+)?)\s*(s|seg|segs|segundo|segundos|m|min|mins|minuto|minutos)?$/i,
    );
  if (!match) return 0;
  const result =
    Number(match[1].replace(",", ".")) *
    (match[2]?.toLowerCase().startsWith("m") ? 60 : 1);
  return Number.isFinite(result) ? Math.min(86400, Math.round(result)) : 0;
}
export function actualResults(repetitions: string, weight: string) {
  const reps = repetitions.trim() ? Number(repetitions) : NaN;
  const kg = weight.trim() ? Number(weight.replace(",", ".")) : null;
  if (
    !Number.isInteger(reps) ||
    reps < 0 ||
    reps > 10000 ||
    (kg !== null && (!Number.isFinite(kg) || kg < 0 || kg > 99999.99))
  )
    throw new Error(
      "Informe as repetições realizadas e uma carga válida em kg (opcional).",
    );
  return { actualRepetitions: reps, actualWeightKg: kg };
}
