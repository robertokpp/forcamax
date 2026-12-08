import { useState } from "react";
import { View } from "react-native";
import {
  AppText,
  Brand,
  Button,
  Card,
  ConfirmDialog,
  Header,
  Message,
  Screen,
} from "../components/UI";
import { useAuth } from "../contexts/AuthContext";
import { errorMessage } from "../services/api";
import { theme } from "../configs/theme";

export function Profile() {
  const { session, signOut } = useAuth();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function logout() {
    if (busy) return;
    setBusy(true);
    try {
      await signOut();
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
      setConfirm(false);
    }
  }
  return (
    <Screen>
      <Brand />
      <Header title="SUA CONTA" subtitle="Seu espaço no ForçaMax" />
      {error && <Message text={error} />}
      <Card>
        <View
          style={{
            width: 64,
            height: 64,
            borderRadius: 32,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: theme.colors.accentSoft,
          }}
        >
          <AppText variant="heading" style={{ color: theme.colors.accent }}>
            {session?.user.name[0]?.toUpperCase()}
          </AppText>
        </View>
        <AppText variant="heading">{session?.user.name}</AppText>
        <AppText muted>{session?.user.email}</AppText>
      </Card>
      <AppText muted>
        Seus treinos e resultados ficam vinculados à sua conta e podem ser
        acessados também pelo site.
      </AppText>
      <Button
        title="Sair da conta"
        variant="danger"
        onPress={() => setConfirm(true)}
      />
      <ConfirmDialog
        visible={confirm}
        title="SAIR DA CONTA?"
        message="Seus resultados já registrados continuam salvos. Você poderá entrar novamente quando quiser."
        confirmLabel="Confirmar saída"
        destructive
        busy={busy}
        onConfirm={logout}
        onClose={() => setConfirm(false)}
      />
    </Screen>
  );
}
