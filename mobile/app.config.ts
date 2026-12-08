import type { ExpoConfig } from "expo/config";

const production = process.env.APP_VARIANT === "production";
if (production && !process.env.EXPO_PUBLIC_API_URL?.startsWith("https://")) {
  throw new Error(
    "Configure EXPO_PUBLIC_API_URL com a URL HTTPS da API para gerar a versão de produção.",
  );
}

const config: ExpoConfig = {
  name: "ForçaMax",
  slug: "forcamax",
  scheme: "forcamax",
  version: "1.0.0",
  orientation: "portrait",
  userInterfaceStyle: "dark",
  icon: "./assets/icon.png",
  ios: {
    bundleIdentifier: "com.robertokpp.forcamax",
    supportsTablet: true,
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
      NSAppTransportSecurity: { NSAllowsArbitraryLoads: !production },
    },
  },
  android: {
    package: "com.robertokpp.forcamax",
    adaptiveIcon: {
      foregroundImage: "./assets/adaptive-icon.png",
      backgroundColor: "#C8F135",
    },
  },
  web: { favicon: "./assets/icon.png", bundler: "metro" },
  plugins: [
    "expo-secure-store",
    [
      "expo-splash-screen",
      {
        backgroundColor: "#0C0C0E",
        image: "./assets/icon.png",
        imageWidth: 120,
      },
    ],
    [
      "expo-build-properties",
      { android: { usesCleartextTraffic: !production } },
    ],
  ],
};
export default config;
