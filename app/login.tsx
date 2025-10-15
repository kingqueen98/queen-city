import { useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  TextInput,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Redirect, router } from "expo-router";
import { useAuth } from "../context/AuthContext";

import backgroundSource from "../assets/queen-city-login.png";

export default function LoginScreen() {
  const {
    isAuthenticated,
    needsPasswordSetup,
    needsProfileSetup,
    signIn,
    requestInviteEmail,
  } = useAuth();
  const [mode, setMode] = useState<"login" | "invite">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState<{
    variant: "info" | "error";
    text: string;
  } | null>(null);

  const isInviteMode = mode === "invite";

  if (isAuthenticated) {
    if (needsPasswordSetup) {
      return <Redirect href="/setup/password" />;
    }
    if (needsProfileSetup) {
      return <Redirect href="/setup/profile" />;
    }
    return <Redirect href="/" />;
  }

  const maskEmail = (value: string) => {
    const [local, domain] = value.split("@");
    if (!local || !domain) {
      return value;
    }
    if (local.length <= 2) {
      return `${local[0] ?? ""}***@${domain}`;
    }
    return `${local[0]}***${local.slice(-1)}@${domain}`;
  };

  const handleLoginSubmit = async () => {
    setIsSubmitting(true);
    setStatus(null);

    const result = await signIn({
      username: email.trim(),
      password,
    });

    setIsSubmitting(false);

    if (!result.success) {
      setStatus({
        variant: "error",
        text: result.message ?? "Those credentials don't match our records.",
      });
      return;
    }

    setEmail("");
    setPassword("");
    setStatus(null);

    if (result.nextStep === "profile") {
      router.replace("/setup/profile");
      return;
    }

    router.replace("/");
  };

  const handleInviteSubmit = async () => {
    setIsSubmitting(true);
    setStatus(null);
    const result = await requestInviteEmail(inviteCode);
    setIsSubmitting(false);

    if (!result.success) {
      setStatus({
        variant: "error",
        text:
          result.message ??
          "We couldn't send that invite email right now. Try again in a moment.",
      });
      return;
    }

    const confirmation = result.email
      ? `We just sent a sign-in link to ${maskEmail(result.email)}.`
      : "We just sent your invite email.";
    setStatus({
      variant: "info",
      text: `${confirmation} Check your email to finish setting up your account.`,
    });

    setInviteCode("");
    setMode("login");
  };

  const handlePrimaryAction = async () => {
    if (isInviteMode) {
      await handleInviteSubmit();
    } else {
      await handleLoginSubmit();
    }
  };

  const canSubmit = isInviteMode
    ? inviteCode.trim().length > 0
    : email.trim().length > 0 && password.trim().length > 0;

  return (
    <ImageBackground source={backgroundSource} style={styles.background}>
      <KeyboardAvoidingView
        behavior={Platform.select({ ios: "padding", android: undefined })}
        style={styles.overlay}
      >
        <View style={styles.card}>
          <Text style={styles.title}>Welcome to Queen City</Text>
          <Text style={styles.subtitle}>
            {isInviteMode
              ? "Enter your invite code and we'll email you a sign-in link."
              : "Sign in with the email and password set for your account."}
          </Text>

          {status ? (
            <View
              style={[
                styles.status,
                status.variant === "error"
                  ? styles.statusError
                  : styles.statusInfo,
              ]}
            >
              <Text style={styles.statusText}>{status.text}</Text>
            </View>
          ) : null}

          {isInviteMode ? (
            <TextInput
              style={styles.input}
              placeholder="Invite code"
              placeholderTextColor="#f5d9ff"
              value={inviteCode}
              onChangeText={setInviteCode}
              autoCapitalize="characters"
              autoCorrect={false}
              textContentType="oneTimeCode"
              enterKeyHint="send"
              onSubmitEditing={handlePrimaryAction}
            />
          ) : (
            <>
              <TextInput
                style={styles.input}
                placeholder="Email"
                placeholderTextColor="#f5d9ff"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                autoCorrect={false}
                textContentType="emailAddress"
                enterKeyHint="next"
                keyboardType="email-address"
              />
              <TextInput
                style={styles.input}
                placeholder="Password"
                placeholderTextColor="#f5d9ff"
                value={password}
                onChangeText={setPassword}
                autoCapitalize="none"
                autoCorrect={false}
                secureTextEntry
                textContentType="password"
                enterKeyHint="done"
                onSubmitEditing={handlePrimaryAction}
              />
            </>
          )}

          <Pressable
            onPress={handlePrimaryAction}
            style={[styles.primaryButton, (!canSubmit || isSubmitting) && styles.disabledButton]}
            disabled={!canSubmit || isSubmitting}
          >
            <Text style={styles.primaryButtonText}>
              {isSubmitting
                ? isInviteMode
                  ? "Sending..."
                  : "Checking..."
                : isInviteMode
                ? "Send invite link"
                : "Enter"}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              setStatus(null);
              setMode(isInviteMode ? "login" : "invite");
            }}
            style={styles.secondaryButton}
          >
            <Text style={styles.secondaryButtonText}>
              {isInviteMode
                ? "Have a password? Sign in instead."
                : "Have a code? Use it to get an invite email."}
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
    justifyContent: "flex-end",
  },
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
    padding: 24,
  },
  card: {
    backgroundColor: "rgba(123, 41, 223, 0.85)",
    padding: 24,
    borderRadius: 20,
    gap: 16,
  },
  title: {
    color: "white",
    fontSize: 24,
    fontWeight: "700",
    textAlign: "center",
  },
  subtitle: {
    color: "#f5d9ff",
    textAlign: "center",
  },
  status: {
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  statusInfo: {
    backgroundColor: "rgba(255, 255, 255, 0.18)",
  },
  statusError: {
    backgroundColor: "rgba(255, 112, 163, 0.24)",
  },
  statusText: {
    color: "#fff",
    textAlign: "center",
    fontWeight: "600",
  },
  input: {
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    color: "white",
    fontWeight: "600",
  },
  primaryButton: {
    backgroundColor: "#ff70a3",
    paddingVertical: 12,
    borderRadius: 12,
  },
  primaryButtonText: {
    color: "white",
    textAlign: "center",
    fontWeight: "bold",
    fontSize: 16,
  },
  disabledButton: {
    opacity: 0.6,
  },
  secondaryButton: {
    paddingVertical: 12,
  },
  secondaryButtonText: {
    color: "#f5d9ff",
    textAlign: "center",
    textDecorationLine: "underline",
  },
});
