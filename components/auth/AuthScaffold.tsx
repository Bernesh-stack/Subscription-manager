import type { ReactNode } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView as RNSafeAreaView } from "react-native-safe-area-context";
import { styled } from "nativewind";

import { icons } from "@/constants/icons";

const SafeAreaView = styled(RNSafeAreaView);

interface AuthScaffoldProps {
  title: string;
  subtitle: string;
  stepLabel?: string;
  trustText?: string;
  children: ReactNode;
}

export function AuthScaffold({
  title,
  subtitle,
  stepLabel,
  trustText = "Encrypted session · Your billing data stays private",
  children,
}: AuthScaffoldProps) {
  return (
    <SafeAreaView className="auth-safe-area" edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        className="auth-screen"
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          className="auth-scroll"
          contentContainerClassName="auth-content"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="auth-brand-block">
            <View className="auth-logo-wrap">
              <Image
                source={icons.logo}
                className="size-14"
                resizeMode="contain"
                accessibilityLabel="Recurly logo"
              />
              <View>
                <Text className="auth-wordmark">Recurly</Text>
                <Text className="auth-wordmark-sub">Smart Billing</Text>
              </View>
            </View>

            {stepLabel ? (
              <View className="auth-step-badge">
                <Text className="auth-step-badge-text">{stepLabel}</Text>
              </View>
            ) : null}

            <Text className="auth-title">{title}</Text>
            <Text className="auth-subtitle">{subtitle}</Text>
          </View>

          <View className="auth-card">{children}</View>

          <View className="auth-trust-row">
            <View className="auth-trust-dot" />
            <Text className="auth-trust-text">{trustText}</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
