import Constants from "expo-constants";
import { Platform } from "react-native";

const developmentHost = Constants.expoConfig?.hostUri?.split(":")[0];
export const API_URL = (
  process.env.EXPO_PUBLIC_API_URL ||
  `http://${developmentHost || (Platform.OS === "android" ? "10.0.2.2" : "localhost")}:3333`
).replace(/\/$/, "");

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

export async function apiRequest<T>(
  path: string,
  options: { method?: string; body?: unknown; token?: string } = {},
): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(`${API_URL}${path}`, {
      method: options.method ?? "GET",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      },
      body:
        options.body === undefined ? undefined : JSON.stringify(options.body),
    });
    const text = await response.text();
    let data: unknown = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      throw new ApiError(
        "O servidor retornou uma resposta inesperada. Tente novamente.",
        response.status,
      );
    }
    if (!response.ok) {
      const message =
        data &&
        typeof data === "object" &&
        "message" in data &&
        typeof data.message === "string"
          ? data.message
          : "Não foi possível concluir a solicitação.";
      throw new ApiError(
        message === "Validation error"
          ? "Confira os dados informados e tente novamente."
          : message,
        response.status,
      );
    }
    return data as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      "Não foi possível conectar ao servidor. Confira sua conexão e tente novamente.",
      0,
    );
  } finally {
    clearTimeout(timeout);
  }
}

export function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Não foi possível concluir a operação. Tente novamente.";
}
