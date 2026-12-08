import { useRef, useState } from "react";
import { View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import {
  AppText,
  Brand,
  Button,
  Field,
  Message,
  Screen,
} from "../components/UI";
import { useAuth } from "../contexts/AuthContext";
import type { AuthRoutes } from "../routes/types";
import { errorMessage } from "../services/api";
import { theme } from "../configs/theme";

export function SignIn({
  navigation,
  route,
}: NativeStackScreenProps<AuthRoutes, "SignIn">) {
  const { signIn } = useAuth();
  const [email, setEmail] = useState(route.params?.email ?? "");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inFlight = useRef(false);
  async function submit() {
    if (inFlight.current) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || !password) {
      setError("Informe seu e-mail e sua senha.");
      return;
    }
    inFlight.current = true;
    setBusy(true);
    setError(null);
    try {
      await signIn(email, password);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }
  return (
    <Screen>
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          gap: 28,
          paddingVertical: 48,
        }}
      >
        <Brand />
        <View style={{ gap: 8 }}>
          <AppText muted>SEU PRÓXIMO NÍVEL COMEÇA AQUI</AppText>
          <AppText variant="heading" style={{ fontSize: 44, lineHeight: 46 }}>
            BEM-VINDO{"\n"}DE VOLTA.
          </AppText>
          <AppText muted>Entre na sua conta para continuar treinando.</AppText>
        </View>
        {error && <Message text={error} />}
        <View style={{ gap: 18 }}>
          <Field
            label="E-mail"
            placeholder="seu@email.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            value={email}
            onChangeText={setEmail}
            editable={!busy}
            maxLength={254}
          />
          <Field
            label="Senha"
            placeholder="Sua senha"
            secureTextEntry
            autoCapitalize="none"
            autoComplete="current-password"
            value={password}
            onChangeText={setPassword}
            editable={!busy}
            onSubmitEditing={submit}
            returnKeyType="go"
          />
          <Button
            title="Entrar"
            icon="arrow-forward"
            onPress={submit}
            loading={busy}
          />
        </View>
        <View style={{ gap: 12 }}>
          <AppText muted style={{ textAlign: "center" }}>
            Ainda não tem uma conta?
          </AppText>
          <Button
            title="Criar conta"
            variant="secondary"
            disabled={busy}
            onPress={() => navigation.navigate("SignUp")}
          />
        </View>
        <AppText
          style={{
            color: theme.colors.muted,
            textAlign: "center",
            fontSize: 12,
          }}
        >
          Seu treino. Seu ritmo. Sua evolução.
        </AppText>
      </View>
    </Screen>
  );
}
