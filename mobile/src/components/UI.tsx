import type { ComponentProps, ReactNode } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import { theme } from "../configs/theme";

export function AppText({
  variant = "body",
  muted,
  style,
  ...props
}: ComponentProps<typeof Text> & {
  variant?: "body" | "bold" | "heading";
  muted?: boolean;
}) {
  return (
    <Text
      {...props}
      style={[
        {
          color: muted ? theme.colors.muted : theme.colors.text,
          fontFamily: theme.fonts[variant],
          fontSize: variant === "heading" ? 30 : 14,
          lineHeight: variant === "heading" ? 34 : 22,
        },
        style,
      ]}
    />
  );
}
export function Screen({
  children,
  refreshing,
  onRefresh,
}: {
  children: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
}) {
  return (
    <SafeAreaView style={ui.screen} edges={["top", "left", "right"]}>
      <KeyboardAvoidingView
        style={ui.screen}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={ui.content}
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={!!refreshing}
                onRefresh={onRefresh}
                tintColor={theme.colors.accent}
                colors={[theme.colors.accent]}
              />
            ) : undefined
          }
        >
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
export function Button({
  title,
  onPress,
  loading,
  disabled,
  variant = "primary",
  icon,
  ...props
}: Omit<ComponentProps<typeof Pressable>, "children" | "onPress"> & {
  title: string;
  onPress: () => void;
  loading?: boolean;
  variant?: "primary" | "secondary" | "danger";
  icon?: ComponentProps<typeof Ionicons>["name"];
}) {
  const inactive = loading || disabled;
  const color =
    variant === "primary"
      ? theme.colors.background
      : variant === "danger"
        ? theme.colors.danger
        : theme.colors.accent;
  return (
    <Pressable
      {...props}
      accessibilityLabel={props.accessibilityLabel ?? title}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      onPress={onPress}
      disabled={inactive}
      style={({ pressed }) => [
        ui.button,
        variant === "primary"
          ? { backgroundColor: theme.colors.accent }
          : {
              borderWidth: 1,
              borderColor:
                variant === "danger"
                  ? theme.colors.danger
                  : theme.colors.border,
            },
        { opacity: inactive ? 0.45 : pressed ? 0.75 : 1 },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={color} />
      ) : (
        <>
          {icon && (
            <Ionicons name={icon} size={20} color={color} accessible={false} />
          )}
          <AppText variant="bold" style={{ color, textAlign: "center" }}>
            {title}
          </AppText>
        </>
      )}
    </Pressable>
  );
}
export function Field({
  label,
  style,
  ...props
}: ComponentProps<typeof TextInput> & { label: string }) {
  return (
    <View style={{ gap: 7, flex: 1 }}>
      <AppText muted style={ui.label}>
        {label}
      </AppText>
      <TextInput
        {...props}
        accessibilityLabel={label}
        placeholderTextColor="#6B6B78"
        selectionColor={theme.colors.accent}
        style={[ui.input, style]}
      />
    </View>
  );
}
export function Card({
  children,
  style,
}: {
  children: ReactNode;
  style?: ComponentProps<typeof View>["style"];
}) {
  return <View style={[ui.card, style]}>{children}</View>;
}
export function Header({
  title,
  subtitle,
  onBack,
  action,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  action?: ReactNode;
}) {
  return (
    <View style={ui.header}>
      {onBack && (
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel="Voltar"
          hitSlop={12}
        >
          <Ionicons name="arrow-back" size={26} color={theme.colors.text} />
        </Pressable>
      )}
      <View style={{ flex: 1 }}>
        {subtitle && (
          <AppText muted style={ui.label}>
            {subtitle}
          </AppText>
        )}
        <AppText variant="heading">{title}</AppText>
      </View>
      {action}
    </View>
  );
}
export function Brand() {
  return (
    <View style={ui.row}>
      <Image
        source={require("../../assets/icon.png")}
        style={{ width: 36, height: 36, borderRadius: 10 }}
        accessibilityIgnoresInvertColors
      />
      <AppText variant="heading" style={{ fontSize: 25 }}>
        FORÇAMAX
      </AppText>
    </View>
  );
}
export function Loading() {
  return (
    <View style={ui.loading}>
      <ActivityIndicator size="large" color={theme.colors.accent} />
      <AppText muted>Carregando...</AppText>
    </View>
  );
}
export function Message({
  text,
  onRetry,
  error = true,
}: {
  text: string;
  onRetry?: () => void;
  error?: boolean;
}) {
  return (
    <Card>
      <AppText
        accessibilityRole={error ? "alert" : undefined}
        style={{ color: error ? theme.colors.danger : theme.colors.muted }}
      >
        {text}
      </AppText>
      {onRetry && (
        <Button
          title="Tentar novamente"
          variant="secondary"
          onPress={onRetry}
        />
      )}
    </Card>
  );
}
export function Chip({
  label,
  selected,
  onPress,
  color = theme.colors.accent,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  color?: string;
}) {
  const content = (
    <AppText
      variant="bold"
      style={{ fontSize: 12, color: selected ? color : theme.colors.muted }}
    >
      {label}
    </AppText>
  );
  const style = [
    ui.chip,
    selected && { borderColor: color, backgroundColor: `${color}18` },
  ];
  return onPress ? (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      style={style}
    >
      {content}
    </Pressable>
  ) : (
    <View style={style}>{content}</View>
  );
}
export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  onConfirm,
  onClose,
  busy,
  destructive,
}: {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
  busy?: boolean;
  destructive?: boolean;
}) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!busy) onClose();
      }}
    >
      <View style={ui.backdrop}>
        <View style={ui.dialog} accessibilityViewIsModal>
          <AppText variant="heading">{title}</AppText>
          <AppText muted>{message}</AppText>
          <Button
            title={confirmLabel}
            variant={destructive ? "danger" : "primary"}
            loading={busy}
            onPress={onConfirm}
          />
          <Button
            title="Voltar"
            variant="secondary"
            disabled={busy}
            onPress={onClose}
          />
        </View>
      </View>
    </Modal>
  );
}
export const ui = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.background },
  content: {
    flexGrow: 1,
    padding: 20,
    paddingBottom: 36,
    gap: 20,
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
  },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  spread: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 4,
  },
  label: { fontSize: 11, letterSpacing: 1, textTransform: "uppercase" },
  card: {
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 18,
    padding: 18,
    gap: 14,
  },
  input: {
    minHeight: 52,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 12,
    color: theme.colors.text,
    fontFamily: theme.fonts.body,
    fontSize: 15,
  },
  button: {
    minHeight: 52,
    borderRadius: 13,
    paddingHorizontal: 18,
    paddingVertical: 12,
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  brand: {
    width: 36,
    height: 36,
    backgroundColor: theme.colors.accent,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
  },
  chip: {
    minHeight: 36,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: 12,
    paddingVertical: 7,
    alignItems: "center",
    justifyContent: "center",
  },
  loading: {
    flex: 1,
    minHeight: 200,
    gap: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.background,
  },
  backdrop: {
    flex: 1,
    backgroundColor: "#000B",
    justifyContent: "center",
    padding: 24,
  },
  dialog: {
    width: "100%",
    maxWidth: 420,
    alignSelf: "center",
    backgroundColor: theme.colors.card,
    borderRadius: 22,
    padding: 24,
    gap: 18,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
});
