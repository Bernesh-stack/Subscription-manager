import { Text, View } from "react-native";

interface AuthBannerProps {
  variant: "error" | "info";
  message: string;
}

export function AuthBanner({ variant, message }: AuthBannerProps) {
  if (!message) return null;

  const isError = variant === "error";

  return (
    <View
      className={isError ? "auth-banner-error" : "auth-banner-info"}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <Text
        className={isError ? "auth-banner-error-text" : "auth-banner-info-text"}
      >
        {message}
      </Text>
    </View>
  );
}
