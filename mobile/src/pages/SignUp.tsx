import { useRef, useState } from "react";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import {
  Brand,
  Button,
  Field,
  Header,
  Message,
  Screen,
} from "../components/UI";
import type { AuthRoutes } from "../routes/types";
import { apiRequest, errorMessage } from "../services/api";

export function SignUp({
  navigation,
}: NativeStackScreenProps<AuthRoutes, "SignUp">) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inFlight = useRef(false);
  async function submit() {
    if (inFlight.current) return;
    if (
      name.trim().length < 3 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      setError("Informe seu nome e um e-mail válido.");
      return;
    }
    if (password.length < 8 || password.length > 30) {
      setError("A senha deve ter de 8 a 30 caracteres.");
      return;
    }
    if (password !== confirmation) {
      setError("As senhas precisam ser iguais.");
      return;
    }
    inFlight.current = true;
    setBusy(true);
    setError(null);
    try {
      await apiRequest("/user", {
        method: "POST",
        body: {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
        },
      });
      navigation.replace("SignIn", { email: email.trim().toLowerCase() });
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
        title="CRIE SUA CONTA"
        subtitle="Comece sua jornada"
        onBack={() => navigation.goBack()}
      />
      <Brand />
      {error && <Message text={error} />}
      <Field
        label="Nome completo"
        placeholder="Como você se chama?"
        autoComplete="name"
        value={name}
        onChangeText={setName}
        editable={!busy}
        maxLength={100}
      />
      <Field
        label="E-mail"
        placeholder="seu@email.com"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        autoComplete="email"
        value={email}
        onChangeText={setEmail}
        editable={!busy}
        maxLength={254}
      />
      <Field
        label="Senha"
        placeholder="De 8 a 30 caracteres"
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        value={password}
        onChangeText={setPassword}
        editable={!busy}
        maxLength={30}
      />
      <Field
        label="Confirmar senha"
        placeholder="Repita sua senha"
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        value={confirmation}
        onChangeText={setConfirmation}
        editable={!busy}
        maxLength={30}
        onSubmitEditing={submit}
      />
      <Button title="Criar minha conta" loading={busy} onPress={submit} />
    </Screen>
  );
}
