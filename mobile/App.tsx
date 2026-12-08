import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import { DMSans_400Regular } from "@expo-google-fonts/dm-sans/400Regular";
import { DMSans_700Bold } from "@expo-google-fonts/dm-sans/700Bold";
import { BarlowCondensed_700Bold } from "@expo-google-fonts/barlow-condensed/700Bold";
import { ActivityIndicator, Text, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider } from "./src/contexts/AuthContext";
import { Routes } from "./src/routes";
import { theme } from "./src/configs/theme";

export default function App() {
  const [loaded, error] = useFonts({
    DMSans_400Regular,
    DMSans_700Bold,
    BarlowCondensed_700Bold,
  });
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {!loaded ? (
        <View
          style={{
            flex: 1,
            backgroundColor: theme.colors.background,
            alignItems: "center",
            justifyContent: "center",
            padding: 24,
          }}
        >
          {error ? (
            <Text style={{ color: theme.colors.text }}>
              Não foi possível carregar os recursos do aplicativo. Feche e abra
              o aplicativo novamente.
            </Text>
          ) : (
            <ActivityIndicator color={theme.colors.accent} size="large" />
          )}
        </View>
      ) : (
        <AuthProvider>
          <Routes />
        </AuthProvider>
      )}
    </SafeAreaProvider>
  );
}
