import { useState } from "react";
import { DarkTheme, NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Button, Loading, Message, Screen } from "../components/UI";
import { useAuth } from "../contexts/AuthContext";
import { theme } from "../configs/theme";
import type { AppRoutes, AuthRoutes, HomeTabs } from "./types";
import { SignIn } from "../pages/SignIn";
import { SignUp } from "../pages/SignUp";
import { Training } from "../pages/Training";
import { TrainingDetail } from "../pages/TrainingDetail";
import { NewTraining } from "../pages/NewTraining";
import { TrainingSession } from "../pages/TrainingSession";
import { History } from "../pages/History";
import { Profile } from "../pages/Profile";
import { errorMessage } from "../services/api";

const AuthStack = createNativeStackNavigator<AuthRoutes>();
const AppStack = createNativeStackNavigator<AppRoutes>();
const Tabs = createBottomTabNavigator<HomeTabs>();
const navigationTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: theme.colors.accent,
    background: theme.colors.background,
    card: theme.colors.card,
    text: theme.colors.text,
    border: theme.colors.border,
  },
};
function Home() {
  return (
    <Tabs.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: theme.colors.accent,
        tabBarInactiveTintColor: theme.colors.muted,
        tabBarStyle: {
          backgroundColor: theme.colors.card,
          borderTopColor: theme.colors.border,
        },
        tabBarLabelStyle: { fontFamily: theme.fonts.bold, fontSize: 11 },
        tabBarIcon: ({ color, size }) => (
          <Ionicons
            name={
              route.name === "Trainings"
                ? "barbell-outline"
                : route.name === "History"
                  ? "time-outline"
                  : "person-outline"
            }
            color={color}
            size={size}
          />
        ),
      })}
    >
      <Tabs.Screen
        name="Trainings"
        component={Training}
        options={{ title: "Treinos" }}
      />
      <Tabs.Screen
        name="History"
        component={History}
        options={{ title: "Histórico" }}
      />
      <Tabs.Screen
        name="Profile"
        component={Profile}
        options={{ title: "Perfil" }}
      />
    </Tabs.Navigator>
  );
}
export function Routes() {
  const { session, restoring, restoreError, retry, signOut } = useAuth();
  const [error, setError] = useState<string | null>(null);
  if (restoring)
    return (
      <Screen>
        <Loading />
      </Screen>
    );
  if (restoreError)
    return (
      <Screen>
        <Message text={error ?? restoreError} onRetry={retry} />
        <Button
          title="Usar outra conta"
          variant="secondary"
          onPress={() => {
            void signOut().catch((error) => setError(errorMessage(error)));
          }}
        />
      </Screen>
    );
  return (
    <NavigationContainer theme={navigationTheme}>
      {session ? (
        <AppStack.Navigator
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: theme.colors.background },
          }}
        >
          <AppStack.Screen name="Home" component={Home} />
          <AppStack.Screen name="TrainingDetail" component={TrainingDetail} />
          <AppStack.Screen name="NewTraining" component={NewTraining} />
          <AppStack.Screen name="TrainingSession" component={TrainingSession} />
        </AppStack.Navigator>
      ) : (
        <AuthStack.Navigator
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: theme.colors.background },
          }}
        >
          <AuthStack.Screen name="SignIn" component={SignIn} />
          <AuthStack.Screen name="SignUp" component={SignUp} />
        </AuthStack.Navigator>
      )}
    </NavigationContainer>
  );
}
