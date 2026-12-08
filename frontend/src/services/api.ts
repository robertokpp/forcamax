import axios from "axios";

export const baseURL = (
  import.meta.env.VITE_API_URL ?? "http://localhost:3333"
).replace(/\/$/, "");

export const api = axios.create({
  baseURL,
});

export function apiError(error: unknown, fallback: string) {
  if (
    axios.isAxiosError(error) &&
    typeof error.response?.data?.message === "string"
  ) {
    return error.response.data.message as string;
  }
  return fallback;
}
