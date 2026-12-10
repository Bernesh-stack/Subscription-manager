import { Text, View } from "react-native";
import { clsx } from "clsx";
import { colors } from "@/constants/theme";
import { getPasswordStrength } from "@/lib/auth";

interface PasswordStrengthMeterProps {
  password: string;
}

export function PasswordStrengthMeter({ password }: PasswordStrengthMeterProps) {
  if (!password) return null;

  const strength = getPasswordStrength(password);
  const activeColor =
    strength.score <= 1
      ? colors.destructive
      : strength.score === 2
        ? colors.accent
        : colors.success;

  return (
    <View className="auth-strength-wrap">
      <View className="auth-strength-bars">
        {[1, 2, 3].map((segment) => (
          <View
            key={segment}
            className="auth-strength-bar"
            style={
              strength.score >= segment
                ? { backgroundColor: activeColor }
                : undefined
            }
          />
        ))}
      </View>

      <View className="auth-strength-meta">
        <Text className="auth-helper">Password strength</Text>
        <Text
          className="text-xs font-sans-bold"
          style={{ color: activeColor }}
        >
          {strength.label}
        </Text>
      </View>

      <View className="auth-check-row">
        <View
          className={clsx(
            "auth-check-pill",
            strength.hasMinLength && "auth-check-pill-active"
          )}
        >
          <Text
            className={clsx(
              "auth-check-text",
              strength.hasMinLength && "auth-check-text-active"
            )}
          >
            8+ characters
          </Text>
        </View>
        <View
          className={clsx(
            "auth-check-pill",
            strength.hasLetter && "auth-check-pill-active"
          )}
        >
          <Text
            className={clsx(
              "auth-check-text",
              strength.hasLetter && "auth-check-text-active"
            )}
          >
            Letter
          </Text>
        </View>
        <View
          className={clsx(
            "auth-check-pill",
            strength.hasNumberOrSymbol && "auth-check-pill-active"
          )}
        >
          <Text
            className={clsx(
              "auth-check-text",
              strength.hasNumberOrSymbol && "auth-check-text-active"
            )}
          >
            Number or symbol
          </Text>
        </View>
      </View>
    </View>
  );
}
