import { actualResults, formatTime, restSeconds } from "../training";

test("registra carga decimal em português sem confundir uma faixa de repetições com resultado", () => {
  expect(actualResults("9", "22,5")).toEqual({
    actualRepetitions: 9,
    actualWeightKg: 22.5,
  });
  expect(actualResults("12", "")).toEqual({
    actualRepetitions: 12,
    actualWeightKg: null,
  });
  for (const [reps, kg] of [
    ["", "20"],
    ["8-10", "20"],
    ["2.5", "20"],
    ["12", "-1"],
    ["12", "Infinity"],
    ["12", "100000"],
  ]) {
    expect(() => actualResults(reps, kg)).toThrow();
  }
});
test("interpreta o descanso prescrito em segundos ou minutos", () => {
  expect(restSeconds("90s")).toBe(90);
  expect(restSeconds("1,5 min")).toBe(90);
  expect(restSeconds("2 minutos")).toBe(120);
  expect(restSeconds("1min")).toBe(60);
  expect(restSeconds("não informado")).toBe(0);
  expect(restSeconds(null)).toBe(0);
});
test("cronômetro mantém minutos completos e não exibe números negativos", () => {
  expect(formatTime(3661.8)).toBe("61:01");
  expect(formatTime(-1)).toBe("00:00");
});
