import { type ComponentRef, forwardRef, useState } from "react";
import {
  Pressable,
  Text,
  TextInput,
  type TextInputProps,
  View,
} from "react-native";
import { clsx } from "clsx";
import { colors } from "@/constants/theme";

export type AuthInputRef = ComponentRef<typeof TextInput>;

interface AuthFieldProps extends Omit<TextInputProps, "style"> {
  label: string;
  error?: string | null;
  helperText?: string;
  actionLabel?: string;
  onActionPress?: () => void;
  isPassword?: boolean;
  isOtp?: boolean;
}

export const AuthField = forwardRef<AuthInputRef, AuthFieldProps>(
  function AuthField(
    {
      label,
      error,
      helperText,
      actionLabel,
      onActionPress,
      isPassword = false,
      isOtp = false,
      secureTextEntry,
      onFocus,
      onBlur,
      ...inputProps
    },
    ref
  ) {
    const [isFocused, setIsFocused] = useState(false);
    const [isRevealed, setIsRevealed] = useState(false);

    const shouldMask = isPassword ? !isRevealed : Boolean(secureTextEntry);

    return (
      <View className="auth-field">
        <View className="auth-label-row">
          <Text className="auth-label">{label}</Text>
          {actionLabel && onActionPress ? (
            <Pressable
              onPress={onActionPress}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={actionLabel}
            >
              <Text className="auth-label-action">{actionLabel}</Text>
            </Pressable>
          ) : null}
        </View>

        <View className="auth-input-wrap">
          <TextInput
            ref={ref}
            {...inputProps}
            secureTextEntry={shouldMask}
            placeholderTextColor={colors.mutedForeground}
            onFocus={(event) => {
              setIsFocused(true);
              onFocus?.(event);
            }}
            onBlur={(event) => {
              setIsFocused(false);
              onBlur?.(event);
            }}
            className={clsx(
              isOtp ? "auth-otp-input" : "auth-input",
              isPassword && "auth-input-with-toggle",
              isFocused && !error && "auth-input-focused",
              error && "auth-input-error"
            )}
          />

          {isPassword ? (
            <Pressable
              onPress={() => setIsRevealed((prev) => !prev)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={isRevealed ? "Hide password" : "Show password"}
              className="auth-input-toggle"
            >
              <Text className="auth-input-toggle-text">
                {isRevealed ? "Hide" : "Show"}
              </Text>
            </Pressable>
          ) : null}
        </View>

        {error ? (
          <Text className="auth-error" accessibilityLiveRegion="polite">
            {error}
          </Text>
        ) : helperText ? (
          <Text className="auth-helper">{helperText}</Text>
        ) : null}
      </View>
    );
  }
);
