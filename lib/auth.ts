export interface AuthErrorLike {
  code?: string;
  message?: string;
  longMessage?: string;
}

export interface PasswordStrength {
  hasMinLength: boolean;
  hasLetter: boolean;
  hasNumberOrSymbol: boolean;
  score: 0 | 1 | 2 | 3;
  label: "Weak" | "Fair" | "Strong";
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const AUTH_ERROR_COPY: Record<string, string> = {
  form_identifier_not_found:
    "We couldn't find an account with that email address.",
  form_password_incorrect: "That password doesn't match. Please try again.",
  form_param_nil: "Please fill in all required fields.",
  form_param_format_invalid: "Please enter a valid email address.",
  form_identifier_exists:
    "An account with this email already exists. Try signing in instead.",
  form_password_pwned:
    "This password has appeared in a known data breach. Please choose a different one.",
  form_password_length_too_short:
    "Your password must be at least 8 characters long.",
  form_password_validation_failed:
    "Please choose a stronger password with at least 8 characters.",
  form_code_incorrect:
    "That verification code isn't valid. Check the code and try again.",
  verification_expired:
    "That verification code has expired. Request a fresh code to continue.",
  verification_failed:
    "We couldn't verify that code. Request a new code and try again.",
  too_many_requests:
    "Too many attempts right now. Please wait a moment and try again.",
  session_exists: "You're already signed in on this device.",
  identifier_already_signed_in: "You're already signed in with this account.",
  client_state_invalid:
    "Your session timed out. Please start the step again.",
};

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function validateEmail(value: string): string | null {
  const normalized = normalizeEmail(value);
  if (!normalized) {
    return "Email address is required.";
  }
  if (!EMAIL_PATTERN.test(normalized)) {
    return "Enter a valid email address (e.g. name@domain.com).";
  }
  return null;
}

export function validatePasswordForSignIn(value: string): string | null {
  if (!value) {
    return "Password is required.";
  }
  return null;
}

export function getPasswordStrength(password: string): PasswordStrength {
  const hasMinLength = password.length >= 8;
  const hasLetter = /[A-Za-z]/.test(password);
  const hasNumberOrSymbol = /[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/.test(
    password
  );

  const score = (
    Number(hasMinLength) +
    Number(hasLetter) +
    Number(hasNumberOrSymbol)
  ) as 0 | 1 | 2 | 3;

  const label = score <= 1 ? "Weak" : score === 2 ? "Fair" : "Strong";

  return {
    hasMinLength,
    hasLetter,
    hasNumberOrSymbol,
    score,
    label,
  };
}

export function validatePasswordForSignUp(value: string): string | null {
  if (!value) {
    return "Password is required.";
  }
  if (value.length < 8) {
    return "Password must be at least 8 characters.";
  }
  return null;
}

export function validateConfirmPassword(
  password: string,
  confirmPassword: string
): string | null {
  if (!confirmPassword) {
    return "Please confirm your password.";
  }
  if (password !== confirmPassword) {
    return "Passwords don't match.";
  }
  return null;
}

export function validateVerificationCode(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return "Verification code is required.";
  }
  if (!/^\d{6}$/.test(trimmed)) {
    return "Enter the 6-digit code sent to your email.";
  }
  return null;
}

function sanitizeProviderCopy(message: string): string {
  return message
    .replace(/\bClerk\b/gi, "Recurly")
    .replace(/https?:\/\/\S+/g, "")
    .trim();
}

export function formatAuthErrorMessage(
  error: AuthErrorLike | null | undefined,
  fallback = "Something went wrong. Please try again."
): string {
  if (!error) {
    return fallback;
  }

  if (error.code && AUTH_ERROR_COPY[error.code]) {
    return AUTH_ERROR_COPY[error.code];
  }

  const raw = error.longMessage || error.message;
  if (!raw) {
    return fallback;
  }

  const cleaned = sanitizeProviderCopy(raw);
  return cleaned || fallback;
}
