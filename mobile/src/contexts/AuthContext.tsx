import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { AuthSession } from "../dtos/api";
import { apiRequest, ApiError, errorMessage } from "../services/api";
import * as storage from "../services/storage";

type AuthContextValue = {
  session: AuthSession | null;
  restoring: boolean;
  restoreError: string | null;
  retry: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};
const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [restoring, setRestoring] = useState(true);
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const generation = useRef(0);
  const mounted = useRef(true);
  const signOut = useCallback(async () => {
    generation.current++;
    await storage.removeSession();
    setSession(null);
    setRestoreError(null);
    setRestoring(false);
  }, []);
  const restore = useCallback(() => {
    const current = ++generation.current;
    return storage
      .readSession()
      .then(async (saved) => {
        if (saved)
          await apiRequest<void>("/session/validate", { token: saved.token });
        if (mounted.current && current === generation.current)
          setSession(saved);
      })
      .catch(async (error: unknown) => {
        if (!mounted.current || current !== generation.current) return;
        if (error instanceof ApiError && error.status === 401) {
          try {
            await storage.removeSession();
            setSession(null);
          } catch {
            setRestoreError(
              "Não foi possível limpar a sessão. Tente novamente.",
            );
          }
        } else setRestoreError(errorMessage(error));
      })
      .finally(() => {
        if (mounted.current && current === generation.current)
          setRestoring(false);
      });
  }, []);
  const retry = useCallback(async () => {
    setRestoring(true);
    setRestoreError(null);
    await restore();
  }, [restore]);
  const signIn = useCallback(async (email: string, password: string) => {
    const result = await apiRequest<AuthSession>("/session", {
      method: "POST",
      body: { email: email.trim().toLowerCase(), password },
    });
    await storage.saveSession(result);
    generation.current++;
    setSession(result);
    setRestoreError(null);
  }, []);
  useEffect(() => {
    mounted.current = true;
    void restore();
    return () => {
      mounted.current = false;
    };
  }, [restore]);
  return (
    <AuthContext.Provider
      value={{ session, restoring, restoreError, retry, signIn, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context)
    throw new Error("useAuth precisa estar dentro de AuthProvider.");
  return context;
}
export function useApi() {
  const { session, signOut } = useAuth();
  const token = session?.token;
  return useCallback(
    async <T,>(
      path: string,
      options: { method?: string; body?: unknown } = {},
    ) => {
      try {
        return await apiRequest<T>(path, { ...options, token });
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) await signOut();
        throw error;
      }
    },
    [token, signOut],
  );
}
