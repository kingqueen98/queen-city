import { useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Redirect, router } from "expo-router";
import { useAuth } from "../../context/AuthContext";

export default function PasswordSetupScreen() {
  const {
    isAuthenticated,
    needsPasswordSetup,
    needsProfileSetup,
    completePasswordSetup,
  } = useAuth();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isAuthenticated) {
    return <Redirect href="/login" />;
  }

  if (!needsPasswordSetup) {
    if (needsProfileSetup) {
      return <Redirect href="/setup/profile" />;
    }
    return <Redirect href="/" />;
  }

  const handleSubmit = async () => {
    if (!password.trim()) {
      Alert.alert("Create a password", "Password cannot be empty.");
      return;
    }

    if (password !== confirm) {
      Alert.alert("Passwords do not match", "Please confirm your password.");
      return;
    }

    setIsSubmitting(true);
    const result = await completePasswordSetup(password);
    setIsSubmitting(false);

    if (!result.success) {
      Alert.alert("Try again", result.message ?? "Could not save password.");
      return;
    }

    if (result.nextStep === "profile") {
      router.replace("/setup/profile");
    } else {
      router.replace("/");
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.select({ ios: "padding", android: undefined })}
    >
      <View style={styles.card}>
        <Text style={styles.title}>Secure your account</Text>
        <Text style={styles.subtitle}>
          Choose a password you’ll use the next time you sign in.
        </Text>

        <TextInput
          style={styles.input}
          value={password}
          onChangeText={setPassword}
          placeholder="New password"
          placeholderTextColor="#d9c9ff"
          secureTextEntry
          textContentType="newPassword"
        />

        <TextInput
          style={styles.input}
          value={confirm}
          onChangeText={setConfirm}
          placeholder="Confirm password"
          placeholderTextColor="#d9c9ff"
          secureTextEntry
          textContentType="password"
        />

        <Pressable
          onPress={handleSubmit}
          style={[
            styles.primaryButton,
            (!password.trim() || !confirm.trim()) && styles.disabledButton,
          ]}
          disabled={!password.trim() || !confirm.trim() || isSubmitting}
        >
          <Text style={styles.primaryButtonText}>
            {isSubmitting ? "Saving..." : "Save password"}
          </Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#7b29df",
    justifyContent: "center",
    padding: 24,
  },
  card: {
    backgroundColor: "white",
    borderRadius: 20,
    padding: 24,
    gap: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: "#7b29df",
    textAlign: "center",
  },
  subtitle: {
    color: "#555",
    textAlign: "center",
  },
  input: {
    backgroundColor: "#f2ebff",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: "#333",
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
  },
  disabledButton: {
    opacity: 0.6,
  },
});
