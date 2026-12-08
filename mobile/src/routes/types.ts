import type { NavigatorScreenParams } from "@react-navigation/native";
import type { Training } from "../dtos/api";
export type AuthRoutes = {
  SignIn: { email?: string } | undefined;
  SignUp: undefined;
};
export type HomeTabs = {
  Trainings: undefined;
  History: undefined;
  Profile: undefined;
};
export type AppRoutes = {
  Home: NavigatorScreenParams<HomeTabs> | undefined;
  TrainingDetail: { training: Training };
  NewTraining: undefined;
  TrainingSession: undefined;
};
