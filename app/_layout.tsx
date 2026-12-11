import { ClerkProvider, useAuth, useUser } from "@clerk/expo";
import { tokenCache } from "@clerk/expo/token-cache";
import { useFonts } from "expo-font";
import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider,
  usePathname,
} from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef } from "react";
import { ActivityIndicator, Image, View } from "react-native";

import { icons } from "@/constants/icons";
import { colors } from "@/constants/theme";
import "@/global.css";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { posthog } from "@/lib/posthog";
import { PostHogProvider, usePostHog } from "posthog-react-native";

SplashScreen.preventAutoHideAsync();

const rawPublishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;

if (!rawPublishableKey) {
  throw new Error(
    "Missing EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY. Add it to your .env file."
  );
}

const publishableKey: string = rawPublishableKey;

export const unstable_settings = {
  anchor: "(tabs)",
};

function RootNavigator() {
  const { isLoaded, isSignedIn, userId } = useAuth();
  const { user } = useUser();
  const posthogClient = usePostHog();
  const identifiedUserId = useRef<string | null>(null);
  const pathname = usePathname();
  const previousPathname = useRef<string | undefined>(undefined);

  // Manual screen tracking for Expo Router, without raw route params that could contain PII.
  useEffect(() => {
    if (previousPathname.current !== pathname) {
      posthogClient?.screen(pathname, {
        previous_screen: previousPathname.current ?? null,
      });
      previousPathname.current = pathname;
    }
  }, [pathname, posthogClient]);

  // Identify with the stable Clerk user id once the user is signed in (covers
  // sign-in, sign-up and restored sessions), and reset on sign out.
  useEffect(() => {
    if (!isLoaded || !posthogClient) return;

    if (isSignedIn && userId) {
      if (!user || identifiedUserId.current === userId) return;
      identifiedUserId.current = userId;
      posthogClient.identify(userId, {
        email: user.primaryEmailAddress?.emailAddress ?? null,
        name: user.fullName ?? null,
      });
    } else if (!isSignedIn && identifiedUserId.current) {
      identifiedUserId.current = null;
      posthogClient.reset();
    }
  }, [isLoaded, isSignedIn, userId, user, posthogClient]);

  if (!isLoaded) {
    return (
      <View className="flex-1 items-center justify-center gap-5 bg-background px-6">
        <Image
          source={icons.logo}
          className="size-14"
          resizeMode="contain"
          accessibilityLabel="Recurly logo"
        />
        <ActivityIndicator size="small" color={colors.accent} />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={Boolean(isSignedIn)}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="subscriptions/[id]" />
      </Stack.Protected>

      <Stack.Protected guard={!isSignedIn}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="onboarding" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [fontsLoaded, fontError] = useFonts({
    "sans-regular": require("../assets/fonts/PlusJakartaSans-Regular.ttf"),
    "sans-medium": require("../assets/fonts/PlusJakartaSans-Medium.ttf"),
    "sans-semibold": require("../assets/fonts/PlusJakartaSans-SemiBold.ttf"),
    "sans-bold": require("../assets/fonts/PlusJakartaSans-Bold.ttf"),
    "sans-extrabold": require("../assets/fonts/PlusJakartaSans-ExtraBold.ttf"),
    "sans-light": require("../assets/fonts/PlusJakartaSans-Light.ttf"),
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  const appTree = (
    <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
      <ThemeProvider
        value={colorScheme === "dark" ? DarkTheme : DefaultTheme}
      >
        <RootNavigator />
        <StatusBar style="auto" />
      </ThemeProvider>
    </ClerkProvider>
  );

  return posthog ? (
    <PostHogProvider client={posthog}>{appTree}</PostHogProvider>
  ) : (
    appTree
  );
}
