import { useAuth, useUser } from "@clerk/expo";
import { usePostHog } from "posthog-react-native";
import { useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { SafeAreaView as RNSafeAreaView } from "react-native-safe-area-context";
import { styled } from "nativewind";
import { clsx } from "clsx";

import { colors } from "@/constants/theme";

const SafeAreaView = styled(RNSafeAreaView);

export default function SettingsScreen() {
  const { signOut } = useAuth();
  const { user } = useUser();
  const posthog = usePostHog();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const email = user?.primaryEmailAddress?.emailAddress ?? "";
  const displayName =
    user?.fullName ||
    user?.firstName ||
    (email ? email.split("@")[0] : "Recurly Member");
  const initial = displayName.charAt(0).toUpperCase() || "R";

  const handleSignOut = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    posthog?.capture("user_signed_out");
    try {
      await signOut();
    } finally {
      setIsSigningOut(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background p-5">
      <Text className="list-title">Settings</Text>

      <View className="settings-card">
        <View className="settings-profile-row">
          <View className="settings-avatar-badge">
            <Text className="settings-avatar-text">{initial}</Text>
          </View>
          <View className="min-w-0 flex-1">
            <Text className="settings-name" numberOfLines={1}>
              {displayName}
            </Text>
            {email ? (
              <Text className="settings-email" numberOfLines={1}>
                {email}
              </Text>
            ) : null}
          </View>
        </View>

        <Pressable
          onPress={handleSignOut}
          disabled={isSigningOut}
          accessibilityRole="button"
          accessibilityState={{ disabled: isSigningOut, busy: isSigningOut }}
          className={clsx(
            "settings-signout-button flex-row justify-center gap-2",
            isSigningOut && "opacity-60"
          )}
        >
          {isSigningOut ? (
            <ActivityIndicator size="small" color={colors.background} />
          ) : null}
          <Text className="settings-signout-text">
            {isSigningOut ? "Signing out..." : "Sign out"}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
