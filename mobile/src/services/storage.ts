import * as SecureStore from "expo-secure-store";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { AuthSession } from "../dtos/api";

const TOKEN_KEY = "forcamax.token";
const USER_KEY = "forcamax.user";
export async function readSession(): Promise<AuthSession | null> {
  const [token, json] = await Promise.all([
    SecureStore.getItemAsync(TOKEN_KEY),
    AsyncStorage.getItem(USER_KEY),
  ]);
  if (!token || !json) return null;
  try {
    const user = JSON.parse(json);
    if (
      typeof user.id !== "string" ||
      typeof user.name !== "string" ||
      typeof user.email !== "string"
    )
      return null;
    return { token, user };
  } catch {
    return null;
  }
}
export async function saveSession(session: AuthSession) {
  await AsyncStorage.setItem(USER_KEY, JSON.stringify(session.user));
  await SecureStore.setItemAsync(TOKEN_KEY, session.token, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}
export async function removeSession() {
  await Promise.all([
    SecureStore.deleteItemAsync(TOKEN_KEY),
    AsyncStorage.removeItem(USER_KEY),
  ]);
}
export const restStorage = {
  async read(id: string) {
    const value = Number(await AsyncStorage.getItem(`forcamax.rest.${id}`));
    return Number.isFinite(value) ? value : 0;
  },
  async save(id: string, value: number) {
    await AsyncStorage.setItem(`forcamax.rest.${id}`, String(value));
  },
  async remove(id: string) {
    await AsyncStorage.removeItem(`forcamax.rest.${id}`);
  },
};
