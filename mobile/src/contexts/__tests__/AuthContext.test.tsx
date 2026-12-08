import { Pressable, Text } from "react-native";
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react-native";
import { AuthProvider, useAuth } from "../AuthContext";
import { apiRequest, ApiError } from "../../services/api";
import * as storage from "../../services/storage";

jest.mock("../../services/storage", () => ({
  readSession: jest.fn(),
  saveSession: jest.fn(),
  removeSession: jest.fn(),
}));
jest.mock("../../services/api", () => {
  const actual = jest.requireActual("../../services/api");
  return { ...actual, apiRequest: jest.fn() };
});
const saved = {
  token: "token-de-teste",
  user: { id: "user", name: "Maria", email: "maria@example.test" },
};
function Probe() {
  const auth = useAuth();
  return (
    <>
      <Text testID="state">
        {auth.restoring
          ? "loading"
          : auth.restoreError
            ? "error"
            : auth.session
              ? "authenticated"
              : "signed-out"}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Retry"
        onPress={() => void auth.retry()}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Login"
        onPress={() => {
          void auth.signIn("MARIA@example.test", "password").catch(() => {});
        }}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Logout"
        onPress={() => {
          void auth.signOut().catch(() => {});
        }}
      />
    </>
  );
}
beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(storage.readSession).mockResolvedValue(null);
  jest.mocked(storage.saveSession).mockResolvedValue(undefined);
  jest.mocked(storage.removeSession).mockResolvedValue(undefined);
});
test("não apaga o token por uma falha temporária de conexão e permite tentar novamente", async () => {
  jest.mocked(storage.readSession).mockResolvedValue(saved);
  jest
    .mocked(apiRequest)
    .mockRejectedValueOnce(new ApiError("Sem conexão", 0))
    .mockResolvedValueOnce(undefined);
  await render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  );
  await waitFor(() =>
    expect(screen.getByTestId("state")).toHaveTextContent("error"),
  );
  expect(storage.removeSession).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByLabelText("Retry"));
  await waitFor(() =>
    expect(screen.getByTestId("state")).toHaveTextContent("authenticated"),
  );
});
test("sessão expirada é removida e volta ao login", async () => {
  jest.mocked(storage.readSession).mockResolvedValue(saved);
  jest
    .mocked(apiRequest)
    .mockRejectedValue(new ApiError("Token inválido", 401));
  await render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  );
  await waitFor(() =>
    expect(screen.getByTestId("state")).toHaveTextContent("signed-out"),
  );
  expect(storage.removeSession).toHaveBeenCalledTimes(1);
});
test("login só é concluído depois de persistir a sessão", async () => {
  jest.mocked(apiRequest).mockResolvedValue(saved);
  jest
    .mocked(storage.saveSession)
    .mockRejectedValueOnce(new Error("Armazenamento indisponível"));
  await render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  );
  await waitFor(() =>
    expect(screen.getByTestId("state")).toHaveTextContent("signed-out"),
  );
  await fireEvent.press(screen.getByLabelText("Login"));
  await waitFor(() => expect(storage.saveSession).toHaveBeenCalledWith(saved));
  expect(screen.getByTestId("state")).toHaveTextContent("signed-out");
  jest.mocked(storage.saveSession).mockResolvedValue(undefined);
  await fireEvent.press(screen.getByLabelText("Login"));
  await waitFor(() =>
    expect(screen.getByTestId("state")).toHaveTextContent("authenticated"),
  );
  expect(apiRequest).toHaveBeenCalledWith("/session", {
    method: "POST",
    body: { email: "maria@example.test", password: "password" },
  });
});
test("logout remove a sessão persistida", async () => {
  jest.mocked(storage.readSession).mockResolvedValue(saved);
  jest.mocked(apiRequest).mockResolvedValue(undefined);
  await render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  );
  await waitFor(() =>
    expect(screen.getByTestId("state")).toHaveTextContent("authenticated"),
  );
  await fireEvent.press(screen.getByLabelText("Logout"));
  await waitFor(() =>
    expect(screen.getByTestId("state")).toHaveTextContent("signed-out"),
  );
  expect(storage.removeSession).toHaveBeenCalledTimes(1);
});
