import type { AuthSession } from "../dtos/api";

// Adaptador somente da prévia web do mobile; Android/iOS usam storage.ts e SecureStore.
export async function readSession(): Promise<AuthSession | null> {
  const json = sessionStorage.getItem("forcamax.mobile.session");
  if (!json) return null;
  try {
    const session = JSON.parse(json);
    return typeof session.token === "string" &&
      typeof session.user?.id === "string" &&
      typeof session.user?.name === "string" &&
      typeof session.user?.email === "string"
      ? session
      : null;
  } catch {
    return null;
  }
}
export async function saveSession(session: AuthSession) {
  sessionStorage.setItem("forcamax.mobile.session", JSON.stringify(session));
}
export async function removeSession() {
  sessionStorage.removeItem("forcamax.mobile.session");
}
export const restStorage = {
  async read(id: string) {
    const value = Number(sessionStorage.getItem(`forcamax.mobile.rest.${id}`));
    return Number.isFinite(value) ? value : 0;
  },
  async save(id: string, value: number) {
    sessionStorage.setItem(`forcamax.mobile.rest.${id}`, String(value));
  },
  async remove(id: string) {
    sessionStorage.removeItem(`forcamax.mobile.rest.${id}`);
  },
};
