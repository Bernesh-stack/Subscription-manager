import { ActivityIndicator, Pressable, Text } from "react-native";
import { clsx } from "clsx";
import { colors } from "@/constants/theme";

interface AuthButtonProps {
  label: string;
  loadingLabel?: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: "primary" | "secondary" | "ghost";
}

export function AuthButton({
  label,
  loadingLabel,
  onPress,
  disabled = false,
  loading = false,
  variant = "primary",
}: AuthButtonProps) {
  const isDisabled = disabled || loading;

  if (variant === "secondary") {
    return (
      <Pressable
        onPress={onPress}
        disabled={isDisabled}
        accessibilityRole="button"
        accessibilityState={{ disabled: isDisabled, busy: loading }}
        className={clsx(
          "auth-secondary-button",
          isDisabled && "opacity-50"
        )}
      >
        <Text className="auth-secondary-button-text">
          {loading && loadingLabel ? loadingLabel : label}
        </Text>
      </Pressable>
    );
  }

  if (variant === "ghost") {
    return (
      <Pressable
        onPress={onPress}
        disabled={isDisabled}
        accessibilityRole="button"
        accessibilityState={{ disabled: isDisabled }}
        className={clsx("auth-ghost-button", isDisabled && "opacity-50")}
      >
        <Text className="auth-ghost-button-text">{label}</Text>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      className={clsx("auth-button", isDisabled && "auth-button-disabled")}
    >
      {loading ? (
        <ActivityIndicator size="small" color={colors.background} />
      ) : null}
      <Text className="auth-button-text">
        {loading && loadingLabel ? loadingLabel : label}
      </Text>
    </Pressable>
  );
}
