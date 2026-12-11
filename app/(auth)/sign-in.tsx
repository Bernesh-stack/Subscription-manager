import { useSignIn } from "@clerk/expo";
import { Link } from "expo-router";
import { usePostHog } from "posthog-react-native";
import { useEffect, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { AuthBanner } from "@/components/auth/AuthBanner";
import { AuthButton } from "@/components/auth/AuthButton";
import { AuthField, type AuthInputRef } from "@/components/auth/AuthField";
import { AuthScaffold } from "@/components/auth/AuthScaffold";
import { PasswordStrengthMeter } from "@/components/auth/PasswordStrengthMeter";
import {
  type AuthErrorLike,
  formatAuthErrorMessage,
  normalizeEmail,
  validateConfirmPassword,
  validateEmail,
  validatePasswordForSignIn,
  validatePasswordForSignUp,
  validateVerificationCode,
} from "@/lib/auth";

type SignInMode =
  | "credentials"
  | "verify_second_factor"
  | "reset_request"
  | "reset_verify";

type SecondFactorStrategy = "email_code" | "phone_code" | "totp" | "backup_code";

export default function SignInScreen() {
  const { signIn, errors, fetchStatus } = useSignIn();
  const posthog = usePostHog();

  const [mode, setMode] = useState<SignInMode>("credentials");
  const [secondFactorStrategy, setSecondFactorStrategy] =
    useState<SecondFactorStrategy>("email_code");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");

  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [newPasswordError, setNewPasswordError] = useState<string | null>(null);
  const [confirmNewPasswordError, setConfirmNewPasswordError] = useState<
    string | null
  >(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const passwordInputRef = useRef<AuthInputRef>(null);
  const confirmPasswordInputRef = useRef<AuthInputRef>(null);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const isBusy = isSubmitting || fetchStatus === "fetching";

  const clearFeedback = () => {
    setEmailError(null);
    setPasswordError(null);
    setCodeError(null);
    setNewPasswordError(null);
    setConfirmNewPasswordError(null);
    setFormError(null);
    setInfoMessage(null);
  };

  const applyReturnedError = (err: AuthErrorLike | null | undefined) => {
    if (!err) return;
    const message = formatAuthErrorMessage(err);
    const codeKey = err.code ?? "";

    if (
      codeKey === "form_identifier_not_found" ||
      codeKey === "form_param_format_invalid"
    ) {
      setEmailError(message);
      return;
    }

    if (
      codeKey === "form_password_incorrect" ||
      codeKey === "form_password_pwned" ||
      codeKey === "form_password_length_too_short" ||
      codeKey === "form_password_validation_failed"
    ) {
      if (mode === "reset_verify") {
        setNewPasswordError(message);
      } else {
        setPasswordError(message);
      }
      return;
    }

    if (
      codeKey === "form_code_incorrect" ||
      codeKey === "verification_expired" ||
      codeKey === "verification_failed"
    ) {
      setCodeError(message);
      return;
    }

    setFormError(message);
  };

  const handleReturnToSignIn = async () => {
    clearFeedback();
    setCode("");
    setNewPassword("");
    setConfirmNewPassword("");
    setResendCooldown(0);
    try {
      await signIn?.reset();
    } catch {
      // Ignore reset cleanup errors when returning to credentials form.
    }
    setMode("credentials");
  };

  const handleSecondFactorPrompt = async () => {
    if (!signIn) return;
    const strategies = signIn.supportedSecondFactors.map((f) => f.strategy);

    if (strategies.includes("email_code")) {
      const { error } = await signIn.mfa.sendEmailCode();
      if (error) {
        setFormError(formatAuthErrorMessage(error));
        return;
      }
      setSecondFactorStrategy("email_code");
      setResendCooldown(30);
      setInfoMessage(
        `For your security, we sent a 6-digit code to ${normalizeEmail(email)}.`
      );
      setMode("verify_second_factor");
      return;
    }

    if (strategies.includes("phone_code")) {
      const { error } = await signIn.mfa.sendPhoneCode();
      if (error) {
        setFormError(formatAuthErrorMessage(error));
        return;
      }
      setSecondFactorStrategy("phone_code");
      setResendCooldown(30);
      setInfoMessage("Enter the 6-digit code sent to your trusted phone.");
      setMode("verify_second_factor");
      return;
    }

    if (strategies.includes("totp")) {
      setSecondFactorStrategy("totp");
      setInfoMessage("Enter the 6-digit code from your authenticator app.");
      setMode("verify_second_factor");
      return;
    }

    if (strategies.includes("backup_code")) {
      setSecondFactorStrategy("backup_code");
      setInfoMessage("Enter one of your account backup codes to continue.");
      setMode("verify_second_factor");
      return;
    }

    setFormError("Additional verification is required to sign in.");
  };

  const handleSignIn = async () => {
    if (!signIn || isBusy) return;
    clearFeedback();

    const nextEmailError = validateEmail(email);
    const nextPasswordError = validatePasswordForSignIn(password);

    if (nextEmailError || nextPasswordError) {
      setEmailError(nextEmailError);
      setPasswordError(nextPasswordError);
      return;
    }

    setIsSubmitting(true);
    try {
      const normalizedEmail = normalizeEmail(email);
      const { error } = await signIn.password({
        emailAddress: normalizedEmail,
        password,
      });

      if (error) {
        posthog?.capture("user_sign_in_failed", {
          error_code: error.code ?? "unknown",
        });
        posthog?.logger.warn("password sign-in rejected", {
          error_code: error.code ?? "unknown",
        });
        applyReturnedError(error);
        return;
      }

      if (signIn.status === "complete") {
        const { error: finalizeError } = await signIn.finalize();
        if (finalizeError) {
          setFormError(formatAuthErrorMessage(finalizeError));
        } else {
          posthog?.capture("user_signed_in", { method: "password" });
          posthog?.logger.info("sign-in completed", { method: "password" });
        }
        return;
      }

      if (
        signIn.status === "needs_second_factor" ||
        signIn.status === "needs_client_trust"
      ) {
        await handleSecondFactorPrompt();
        return;
      }

      if (signIn.status === "needs_new_password") {
        setMode("reset_verify");
        return;
      }

      setFormError("Could not complete sign-in. Please verify your details.");
    } catch {
      setFormError(
        "Unable to reach Recurly right now. Check your connection and try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifySecondFactor = async () => {
    if (!signIn || isBusy) return;
    clearFeedback();

    const trimmedCode = code.trim();
    const nextCodeError =
      secondFactorStrategy === "backup_code"
        ? trimmedCode
          ? null
          : "Backup code is required."
        : validateVerificationCode(trimmedCode);

    if (nextCodeError) {
      setCodeError(nextCodeError);
      return;
    }

    setIsSubmitting(true);
    try {
      let verifyError: AuthErrorLike | null = null;

      if (secondFactorStrategy === "email_code") {
        const res = await signIn.mfa.verifyEmailCode({ code: trimmedCode });
        verifyError = res.error;
      } else if (secondFactorStrategy === "phone_code") {
        const res = await signIn.mfa.verifyPhoneCode({ code: trimmedCode });
        verifyError = res.error;
      } else if (secondFactorStrategy === "totp") {
        const res = await signIn.mfa.verifyTOTP({ code: trimmedCode });
        verifyError = res.error;
      } else {
        const res = await signIn.mfa.verifyBackupCode({ code: trimmedCode });
        verifyError = res.error;
      }

      if (verifyError) {
        applyReturnedError(verifyError);
        return;
      }

      if (signIn.status === "complete") {
        const { error: finalizeError } = await signIn.finalize();
        if (finalizeError) {
          setFormError(formatAuthErrorMessage(finalizeError));
        } else {
          posthog?.capture("user_signed_in", {
            method: "second_factor",
            second_factor_strategy: secondFactorStrategy,
          });
        }
        return;
      }

      setFormError("Verification incomplete. Please try again.");
    } catch {
      setFormError("Unable to verify your code right now. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendSecondFactor = async () => {
    if (!signIn || isBusy || resendCooldown > 0) return;
    clearFeedback();

    setIsSubmitting(true);
    try {
      const { error } =
        secondFactorStrategy === "phone_code"
          ? await signIn.mfa.sendPhoneCode()
          : await signIn.mfa.sendEmailCode();

      if (error) {
        setFormError(formatAuthErrorMessage(error));
        return;
      }

      setResendCooldown(30);
      setInfoMessage("A fresh verification code has been sent.");
    } catch {
      setFormError("Could not resend the code. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStartPasswordReset = async () => {
    if (!signIn || isBusy) return;
    clearFeedback();

    const nextEmailError = validateEmail(email);
    if (nextEmailError) {
      setEmailError(nextEmailError);
      return;
    }

    setIsSubmitting(true);
    try {
      const normalizedEmail = normalizeEmail(email);
      const { error: createError } = await signIn.create({
        identifier: normalizedEmail,
      });
      if (createError) {
        applyReturnedError(createError);
        return;
      }

      const { error: sendError } =
        await signIn.resetPasswordEmailCode.sendCode();
      if (sendError) {
        applyReturnedError(sendError);
        return;
      }

      posthog?.capture("password_reset_requested");
      setCode("");
      setNewPassword("");
      setConfirmNewPassword("");
      setResendCooldown(30);
      setInfoMessage(`We sent a 6-digit reset code to ${normalizedEmail}.`);
      setMode("reset_verify");
    } catch {
      setFormError(
        "Unable to send a reset code right now. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendResetCode = async () => {
    if (!signIn || isBusy || resendCooldown > 0) return;
    clearFeedback();

    setIsSubmitting(true);
    try {
      const { error } = await signIn.resetPasswordEmailCode.sendCode();
      if (error) {
        setFormError(formatAuthErrorMessage(error));
        return;
      }
      setResendCooldown(30);
      setInfoMessage(`Reset code resent to ${normalizeEmail(email)}.`);
    } catch {
      setFormError("Could not resend reset code. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitPasswordReset = async () => {
    if (!signIn || isBusy) return;
    clearFeedback();

    const needsCode = signIn.status !== "needs_new_password";
    const nextCodeError = needsCode ? validateVerificationCode(code) : null;
    const nextNewPasswordError = validatePasswordForSignUp(newPassword);
    const nextConfirmError = validateConfirmPassword(
      newPassword,
      confirmNewPassword
    );

    if (nextCodeError || nextNewPasswordError || nextConfirmError) {
      setCodeError(nextCodeError);
      setNewPasswordError(nextNewPasswordError);
      setConfirmNewPasswordError(nextConfirmError);
      return;
    }

    setIsSubmitting(true);
    try {
      if (needsCode) {
        const { error: verifyError } =
          await signIn.resetPasswordEmailCode.verifyCode({
            code: code.trim(),
          });
        if (verifyError) {
          applyReturnedError(verifyError);
          return;
        }
      }

      const { error: submitError } =
        await signIn.resetPasswordEmailCode.submitPassword({
          password: newPassword,
          signOutOfOtherSessions: true,
        });
      if (submitError) {
        applyReturnedError(submitError);
        return;
      }

      if (signIn.status === "complete") {
        const { error: finalizeError } = await signIn.finalize();
        if (finalizeError) {
          setFormError(formatAuthErrorMessage(finalizeError));
        } else {
          posthog?.capture("user_signed_in", { method: "password_reset" });
        }
        return;
      }

      setFormError("Password updated, but sign-in could not finish.");
    } catch {
      setFormError("Could not reset your password. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const resolvedGlobalError =
    formError ??
    (errors.global?.[0] ? formatAuthErrorMessage(errors.global[0]) : null);

  if (mode === "verify_second_factor") {
    const canResend =
      secondFactorStrategy === "email_code" ||
      secondFactorStrategy === "phone_code";

    return (
      <AuthScaffold
        stepLabel="Security check"
        title="Verify this device"
        subtitle="Confirm it's you to keep your subscriptions and payment details safe."
      >
        {resolvedGlobalError ? (
          <AuthBanner variant="error" message={resolvedGlobalError} />
        ) : null}
        {infoMessage ? (
          <AuthBanner variant="info" message={infoMessage} />
        ) : null}

        <View className="auth-form">
          <AuthField
            label={
              secondFactorStrategy === "backup_code"
                ? "Backup code"
                : "Verification code"
            }
            value={code}
            onChangeText={(text) => {
              setCode(text);
              if (codeError) setCodeError(null);
            }}
            placeholder={
              secondFactorStrategy === "backup_code" ? "Enter code" : "000000"
            }
            keyboardType={
              secondFactorStrategy === "backup_code" ? "default" : "number-pad"
            }
            autoComplete="one-time-code"
            textContentType="oneTimeCode"
            maxLength={secondFactorStrategy === "backup_code" ? 32 : 6}
            isOtp={secondFactorStrategy !== "backup_code"}
            error={
              codeError ??
              (errors.fields.code
                ? formatAuthErrorMessage(errors.fields.code)
                : null)
            }
            returnKeyType="done"
            onSubmitEditing={handleVerifySecondFactor}
          />

          <AuthButton
            label="Verify and sign in"
            loadingLabel="Verifying..."
            loading={isBusy}
            onPress={handleVerifySecondFactor}
          />

          {canResend ? (
            <AuthButton
              variant="secondary"
              label={
                resendCooldown > 0
                  ? `Resend code in ${resendCooldown}s`
                  : "Resend code"
              }
              disabled={resendCooldown > 0 || isBusy}
              onPress={handleResendSecondFactor}
            />
          ) : null}

          <AuthButton
            variant="ghost"
            label="Back to sign in"
            disabled={isBusy}
            onPress={handleReturnToSignIn}
          />
        </View>
      </AuthScaffold>
    );
  }

  if (mode === "reset_request") {
    return (
      <AuthScaffold
        stepLabel="Password recovery"
        title="Reset your password"
        subtitle="Enter your account email and we'll send a 6-digit verification code."
      >
        {resolvedGlobalError ? (
          <AuthBanner variant="error" message={resolvedGlobalError} />
        ) : null}

        <View className="auth-form">
          <AuthField
            label="Email"
            value={email}
            onChangeText={(text) => {
              setEmail(text);
              if (emailError) setEmailError(null);
            }}
            placeholder="Enter your email"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
            error={
              emailError ??
              (errors.fields.identifier
                ? formatAuthErrorMessage(errors.fields.identifier)
                : null)
            }
            returnKeyType="done"
            onSubmitEditing={handleStartPasswordReset}
          />

          <AuthButton
            label="Send reset code"
            loadingLabel="Sending code..."
            loading={isBusy}
            onPress={handleStartPasswordReset}
          />

          <AuthButton
            variant="ghost"
            label="Back to sign in"
            disabled={isBusy}
            onPress={handleReturnToSignIn}
          />
        </View>
      </AuthScaffold>
    );
  }

  if (mode === "reset_verify") {
    const needsCode = signIn?.status !== "needs_new_password";

    return (
      <AuthScaffold
        stepLabel="Set new password"
        title="Check your inbox"
        subtitle="Enter the reset code and choose a new password for your Recurly account."
      >
        {resolvedGlobalError ? (
          <AuthBanner variant="error" message={resolvedGlobalError} />
        ) : null}
        {infoMessage ? (
          <AuthBanner variant="info" message={infoMessage} />
        ) : null}

        <View className="auth-form">
          {needsCode ? (
            <AuthField
              label="Reset code"
              value={code}
              onChangeText={(text) => {
                setCode(text.replace(/[^0-9]/g, ""));
                if (codeError) setCodeError(null);
              }}
              placeholder="000000"
              keyboardType="number-pad"
              autoComplete="one-time-code"
              textContentType="oneTimeCode"
              maxLength={6}
              isOtp
              error={
                codeError ??
                (errors.fields.code
                  ? formatAuthErrorMessage(errors.fields.code)
                  : null)
              }
            />
          ) : null}

          <View className="auth-field">
            <AuthField
              label="New password"
              value={newPassword}
              onChangeText={(text) => {
                setNewPassword(text);
                if (newPasswordError) setNewPasswordError(null);
              }}
              placeholder="At least 8 characters"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="new-password"
              textContentType="newPassword"
              isPassword
              error={
                newPasswordError ??
                (errors.fields.password
                  ? formatAuthErrorMessage(errors.fields.password)
                  : null)
              }
              returnKeyType="next"
              onSubmitEditing={() => confirmPasswordInputRef.current?.focus()}
            />
            <PasswordStrengthMeter password={newPassword} />
          </View>

          <AuthField
            ref={confirmPasswordInputRef}
            label="Confirm new password"
            value={confirmNewPassword}
            onChangeText={(text) => {
              setConfirmNewPassword(text);
              if (confirmNewPasswordError) setConfirmNewPasswordError(null);
            }}
            placeholder="Re-enter your new password"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="new-password"
            textContentType="newPassword"
            isPassword
            error={confirmNewPasswordError}
            returnKeyType="done"
            onSubmitEditing={handleSubmitPasswordReset}
          />

          <AuthButton
            label="Update password & sign in"
            loadingLabel="Updating password..."
            loading={isBusy}
            onPress={handleSubmitPasswordReset}
          />

          {needsCode ? (
            <AuthButton
              variant="secondary"
              label={
                resendCooldown > 0
                  ? `Resend code in ${resendCooldown}s`
                  : "Resend reset code"
              }
              disabled={resendCooldown > 0 || isBusy}
              onPress={handleResendResetCode}
            />
          ) : null}

          <AuthButton
            variant="ghost"
            label="Back to sign in"
            disabled={isBusy}
            onPress={handleReturnToSignIn}
          />
        </View>
      </AuthScaffold>
    );
  }

  return (
    <AuthScaffold
      title="Welcome back"
      subtitle="Sign in to continue managing your subscriptions"
    >
      {resolvedGlobalError ? (
        <AuthBanner variant="error" message={resolvedGlobalError} />
      ) : null}
      {infoMessage ? (
        <AuthBanner variant="info" message={infoMessage} />
      ) : null}

      <View className="auth-form">
        <AuthField
          label="Email"
          value={email}
          onChangeText={(text) => {
            setEmail(text);
            if (emailError) setEmailError(null);
            if (formError) setFormError(null);
          }}
          placeholder="Enter your email"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
          error={
            emailError ??
            (errors.fields.identifier
              ? formatAuthErrorMessage(errors.fields.identifier)
              : null)
          }
          returnKeyType="next"
          onSubmitEditing={() => passwordInputRef.current?.focus()}
        />

        <AuthField
          ref={passwordInputRef}
          label="Password"
          actionLabel="Forgot password?"
          onActionPress={() => {
            clearFeedback();
            setMode("reset_request");
          }}
          value={password}
          onChangeText={(text) => {
            setPassword(text);
            if (passwordError) setPasswordError(null);
            if (formError) setFormError(null);
          }}
          placeholder="Enter your password"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="password"
          textContentType="password"
          isPassword
          error={
            passwordError ??
            (errors.fields.password
              ? formatAuthErrorMessage(errors.fields.password)
              : null)
          }
          returnKeyType="done"
          onSubmitEditing={handleSignIn}
        />

        <AuthButton
          label="Sign in"
          loadingLabel="Signing in..."
          loading={isBusy}
          onPress={handleSignIn}
        />

        <View className="auth-link-row">
          <Text className="auth-link-copy">New to Recurly?</Text>
          <Link href="/sign-up" asChild>
            <Pressable hitSlop={8} accessibilityRole="link">
              <Text className="auth-link">Create an account</Text>
            </Pressable>
          </Link>
        </View>
      </View>
    </AuthScaffold>
  );
}
