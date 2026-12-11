import { useSignUp } from "@clerk/expo";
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
  validatePasswordForSignUp,
  validateVerificationCode,
} from "@/lib/auth";

type SignUpStep = "details" | "profile" | "verify_email";

export default function SignUpScreen() {
  const { signUp, errors, fetchStatus } = useSignUp();
  const posthog = usePostHog();

  const [step, setStep] = useState<SignUpStep>("details");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [username, setUsername] = useState("");
  const [code, setCode] = useState("");

  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmPasswordError, setConfirmPasswordError] = useState<
    string | null
  >(null);
  const [firstNameError, setFirstNameError] = useState<string | null>(null);
  const [lastNameError, setLastNameError] = useState<string | null>(null);
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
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
    setConfirmPasswordError(null);
    setFirstNameError(null);
    setLastNameError(null);
    setUsernameError(null);
    setCodeError(null);
    setFormError(null);
    setInfoMessage(null);
  };

  const applyReturnedError = (err: AuthErrorLike | null | undefined) => {
    if (!err) return;
    const message = formatAuthErrorMessage(err);
    const codeKey = err.code ?? "";

    if (
      codeKey === "form_identifier_exists" ||
      codeKey === "form_param_format_invalid"
    ) {
      setEmailError(message);
      return;
    }

    if (
      codeKey === "form_password_pwned" ||
      codeKey === "form_password_length_too_short" ||
      codeKey === "form_password_validation_failed"
    ) {
      setPasswordError(message);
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

  const advanceSignUpFlow = async () => {
    if (!signUp) return;

    if (signUp.status === "complete") {
      const { error: finalizeError } = await signUp.finalize();
      if (finalizeError) {
        setFormError(formatAuthErrorMessage(finalizeError));
      } else {
        posthog?.capture("user_signed_up");
      }
      return;
    }

    const needsProfileFields =
      signUp.missingFields.includes("first_name") ||
      signUp.missingFields.includes("last_name") ||
      signUp.missingFields.includes("username");

    if (needsProfileFields) {
      setStep("profile");
      return;
    }

    if (signUp.unverifiedFields.includes("email_address")) {
      const { error: sendError } = await signUp.verifications.sendEmailCode();
      if (sendError) {
        applyReturnedError(sendError);
        return;
      }
      posthog?.capture("sign_up_email_verification_sent");
      setCode("");
      setResendCooldown(30);
      setInfoMessage(
        `We sent a 6-digit verification code to ${normalizeEmail(email)}.`
      );
      setStep("verify_email");
      return;
    }

    setFormError("More details are needed to finish creating your account.");
  };

  const handleSignUp = async () => {
    if (!signUp || isBusy) return;
    clearFeedback();

    const nextEmailError = validateEmail(email);
    const nextPasswordError = validatePasswordForSignUp(password);
    const nextConfirmError = validateConfirmPassword(password, confirmPassword);

    if (nextEmailError || nextPasswordError || nextConfirmError) {
      setEmailError(nextEmailError);
      setPasswordError(nextPasswordError);
      setConfirmPasswordError(nextConfirmError);
      return;
    }

    setIsSubmitting(true);
    try {
      const normalizedEmail = normalizeEmail(email);
      const { error } = await signUp.password({
        emailAddress: normalizedEmail,
        password,
      });

      if (error) {
        applyReturnedError(error);
        return;
      }

      await advanceSignUpFlow();
    } catch {
      setFormError(
        "Unable to reach Recurly right now. Check your connection and try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCompleteProfile = async () => {
    if (!signUp || isBusy) return;
    clearFeedback();

    const requiresFirst = signUp.missingFields.includes("first_name");
    const requiresLast = signUp.missingFields.includes("last_name");
    const requiresUsername = signUp.missingFields.includes("username");

    const nextFirstError =
      requiresFirst && !firstName.trim() ? "First name is required." : null;
    const nextLastError =
      requiresLast && !lastName.trim() ? "Last name is required." : null;
    const nextUsernameError =
      requiresUsername && !username.trim() ? "Username is required." : null;

    if (nextFirstError || nextLastError || nextUsernameError) {
      setFirstNameError(nextFirstError);
      setLastNameError(nextLastError);
      setUsernameError(nextUsernameError);
      return;
    }

    setIsSubmitting(true);
    try {
      const { error } = await signUp.update({
        ...(requiresFirst ? { firstName: firstName.trim() } : {}),
        ...(requiresLast ? { lastName: lastName.trim() } : {}),
        ...(requiresUsername ? { username: username.trim() } : {}),
      });

      if (error) {
        applyReturnedError(error);
        return;
      }

      await advanceSignUpFlow();
    } catch {
      setFormError("Unable to save your profile details. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyEmail = async () => {
    if (!signUp || isBusy) return;
    clearFeedback();

    const nextCodeError = validateVerificationCode(code);
    if (nextCodeError) {
      setCodeError(nextCodeError);
      return;
    }

    setIsSubmitting(true);
    try {
      const { error } = await signUp.verifications.verifyEmailCode({
        code: code.trim(),
      });

      if (error) {
        applyReturnedError(error);
        return;
      }

      if (signUp.status === "complete") {
        const { error: finalizeError } = await signUp.finalize();
        if (finalizeError) {
          setFormError(formatAuthErrorMessage(finalizeError));
        } else {
          posthog?.capture("user_signed_up");
          posthog?.logger.info("sign-up completed");
        }
        return;
      }

      await advanceSignUpFlow();
    } catch {
      setFormError("Unable to verify your email right now. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendCode = async () => {
    if (!signUp || isBusy || resendCooldown > 0) return;
    clearFeedback();

    setIsSubmitting(true);
    try {
      const { error } = await signUp.verifications.sendEmailCode();
      if (error) {
        applyReturnedError(error);
        return;
      }
      setResendCooldown(30);
      setInfoMessage(`Verification code resent to ${normalizeEmail(email)}.`);
    } catch {
      setFormError("Could not resend the verification code. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRestartSignUp = async () => {
    clearFeedback();
    setCode("");
    setResendCooldown(0);
    try {
      await signUp?.reset();
    } catch {
      // Ignore reset cleanup errors when returning to account details.
    }
    setStep("details");
  };

  const resolvedGlobalError =
    formError ??
    (errors.global?.[0] ? formatAuthErrorMessage(errors.global[0]) : null);

  if (step === "verify_email") {
    return (
      <AuthScaffold
        stepLabel="Step 2 of 2"
        title="Verify your email"
        subtitle={`Enter the 6-digit code sent to ${normalizeEmail(email)} to activate your account.`}
      >
        {resolvedGlobalError ? (
          <AuthBanner variant="error" message={resolvedGlobalError} />
        ) : null}
        {infoMessage ? (
          <AuthBanner variant="info" message={infoMessage} />
        ) : null}

        <View className="auth-form">
          <AuthField
            label="Verification code"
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
            returnKeyType="done"
            onSubmitEditing={handleVerifyEmail}
          />

          <AuthButton
            label="Verify & create account"
            loadingLabel="Verifying code..."
            loading={isBusy}
            onPress={handleVerifyEmail}
          />

          <AuthButton
            variant="secondary"
            label={
              resendCooldown > 0
                ? `Resend code in ${resendCooldown}s`
                : "Resend code"
            }
            disabled={resendCooldown > 0 || isBusy}
            onPress={handleResendCode}
          />

          <AuthButton
            variant="ghost"
            label="Use a different email"
            disabled={isBusy}
            onPress={handleRestartSignUp}
          />
        </View>
      </AuthScaffold>
    );
  }

  if (step === "profile") {
    const showFirst = Boolean(signUp?.missingFields.includes("first_name"));
    const showLast = Boolean(signUp?.missingFields.includes("last_name"));
    const showUsername = Boolean(signUp?.missingFields.includes("username"));

    return (
      <AuthScaffold
        stepLabel="Almost there"
        title="Complete your profile"
        subtitle="Add the final details needed for your Recurly account."
      >
        {resolvedGlobalError ? (
          <AuthBanner variant="error" message={resolvedGlobalError} />
        ) : null}

        <View className="auth-form">
          {showFirst ? (
            <AuthField
              label="First name"
              value={firstName}
              onChangeText={(text) => {
                setFirstName(text);
                if (firstNameError) setFirstNameError(null);
              }}
              placeholder="Enter your first name"
              autoComplete="given-name"
              textContentType="givenName"
              error={
                firstNameError ??
                (errors.fields.firstName
                  ? formatAuthErrorMessage(errors.fields.firstName)
                  : null)
              }
            />
          ) : null}

          {showLast ? (
            <AuthField
              label="Last name"
              value={lastName}
              onChangeText={(text) => {
                setLastName(text);
                if (lastNameError) setLastNameError(null);
              }}
              placeholder="Enter your last name"
              autoComplete="family-name"
              textContentType="familyName"
              error={
                lastNameError ??
                (errors.fields.lastName
                  ? formatAuthErrorMessage(errors.fields.lastName)
                  : null)
              }
            />
          ) : null}

          {showUsername ? (
            <AuthField
              label="Username"
              value={username}
              onChangeText={(text) => {
                setUsername(text);
                if (usernameError) setUsernameError(null);
              }}
              placeholder="Choose a username"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="username"
              textContentType="username"
              error={
                usernameError ??
                (errors.fields.username
                  ? formatAuthErrorMessage(errors.fields.username)
                  : null)
              }
            />
          ) : null}

          <AuthButton
            label="Continue"
            loadingLabel="Saving..."
            loading={isBusy}
            onPress={handleCompleteProfile}
          />

          <AuthButton
            variant="ghost"
            label="Start over"
            disabled={isBusy}
            onPress={handleRestartSignUp}
          />
        </View>
      </AuthScaffold>
    );
  }

  return (
    <AuthScaffold
      stepLabel="Step 1 of 2"
      title="Create your account"
      subtitle="Track every renewal, catch price hikes early, and stay in control."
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
            (errors.fields.emailAddress
              ? formatAuthErrorMessage(errors.fields.emailAddress)
              : null)
          }
          returnKeyType="next"
          onSubmitEditing={() => passwordInputRef.current?.focus()}
        />

        <View className="auth-field">
          <AuthField
            ref={passwordInputRef}
            label="Password"
            value={password}
            onChangeText={(text) => {
              setPassword(text);
              if (passwordError) setPasswordError(null);
              if (formError) setFormError(null);
            }}
            placeholder="Create a password"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="new-password"
            textContentType="newPassword"
            isPassword
            error={
              passwordError ??
              (errors.fields.password
                ? formatAuthErrorMessage(errors.fields.password)
                : null)
            }
            returnKeyType="next"
            onSubmitEditing={() => confirmPasswordInputRef.current?.focus()}
          />
          <PasswordStrengthMeter password={password} />
        </View>

        <AuthField
          ref={confirmPasswordInputRef}
          label="Confirm password"
          value={confirmPassword}
          onChangeText={(text) => {
            setConfirmPassword(text);
            if (confirmPasswordError) setConfirmPasswordError(null);
          }}
          placeholder="Re-enter your password"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="new-password"
          textContentType="newPassword"
          isPassword
          error={confirmPasswordError}
          returnKeyType="done"
          onSubmitEditing={handleSignUp}
        />

        <AuthButton
          label="Create account"
          loadingLabel="Creating account..."
          loading={isBusy}
          onPress={handleSignUp}
        />

        {/* Required on Expo web when bot protection is enabled; ignored on iOS and Android. */}
        <View nativeID="clerk-captcha" />

        <View className="auth-link-row">
          <Text className="auth-link-copy">Already have an account?</Text>
          <Link href="/sign-in" asChild>
            <Pressable hitSlop={8} accessibilityRole="link">
              <Text className="auth-link">Sign in</Text>
            </Pressable>
          </Link>
        </View>
      </View>
    </AuthScaffold>
  );
}
