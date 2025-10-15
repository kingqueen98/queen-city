import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Image,
} from "react-native";
import { Redirect, router } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { useAuth } from "../../context/AuthContext";

export default function ProfileSetupScreen() {
  const {
    isAuthenticated,
    needsPasswordSetup,
    needsProfileSetup,
    completeProfileSetup,
    user,
  } = useAuth();

  const [name, setName] = useState(user?.name ?? "");
  const [username, setUsername] = useState(user?.username ?? "");
  const [bio, setBio] = useState(user?.bio ?? "");
  const [avatar, setAvatar] = useState(
    user?.avatar ??
      "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format"
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPicking, setIsPicking] = useState(false);

  if (!isAuthenticated) {
    return <Redirect href="/login" />;
  }

  if (needsPasswordSetup) {
    return <Redirect href="/setup/password" />;
  }

  if (!needsProfileSetup) {
    return <Redirect href="/" />;
  }

  const handleSubmit = async () => {
    if (!name.trim() || !username.trim()) {
      Alert.alert("Almost there", "Add both a name and username.");
      return;
    }

    setIsSubmitting(true);
    const result = await completeProfileSetup({
      name: name.trim(),
      username: username.trim(),
      avatar: avatar.trim(),
      bio: bio.trim(),
    });
    setIsSubmitting(false);

    if (!result.success) {
      Alert.alert("Try again", result.message ?? "We couldn't save your profile just yet.");
      return;
    }

    router.replace("/");
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.select({ ios: "padding", android: undefined })}
    >
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.card}>
          <Text style={styles.title}>Create your profile</Text>
          <Text style={styles.subtitle}>
            This is how other members will see you around Queen City.
          </Text>

          <TextInput
            style={styles.input}
            placeholder="Display name"
            placeholderTextColor="#666"
            value={name}
            onChangeText={setName}
          />

          <TextInput
            style={styles.input}
            placeholder="@username"
            placeholderTextColor="#666"
            autoCapitalize="none"
            value={username}
            onChangeText={setUsername}
          />
          <Text style={styles.helperText}>
            Pick a unique handle so friends can find you (we’ll add the @ for
            you).
          </Text>

          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Bio (optional)"
            placeholderTextColor="#666"
            value={bio}
            onChangeText={setBio}
            multiline
            numberOfLines={3}
          />

          <View style={styles.avatarSection}>
            <Image source={{ uri: avatar }} style={styles.avatarPreview} />
            <Pressable
              onPress={async () => {
                setIsPicking(true);
                const { status } =
                  await ImagePicker.requestMediaLibraryPermissionsAsync();
                if (status !== ImagePicker.PermissionStatus.GRANTED) {
                  Alert.alert(
                    "Permission needed",
                    "Allow photo access to pick a profile picture."
                  );
                  setIsPicking(false);
                  return;
                }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
                  allowsEditing: true,
                  aspect: [1, 1],
                  quality: 0.9,
                });

                setIsPicking(false);

                if (result.canceled || !result.assets?.length) {
                  return;
                }

                setAvatar(result.assets[0].uri);
              }}
              style={styles.avatarButton}
              disabled={isPicking}
            >
              <Text style={styles.avatarButtonText}>
                {isPicking ? "Opening…" : "Pick profile photo"}
              </Text>
            </Pressable>
            <Pressable
              onPress={() =>
                setAvatar(
                  "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format"
                )
              }
            >
              <Text style={styles.resetAvatarText}>Use default photo</Text>
            </Pressable>
          </View>

          <Pressable
            onPress={handleSubmit}
            style={[
              styles.primaryButton,
              (!name.trim() || !username.trim()) && styles.disabledButton,
            ]}
            disabled={!name.trim() || !username.trim() || isSubmitting}
          >
            <Text style={styles.primaryButtonText}>
              {isSubmitting ? "Saving..." : "Save profile"}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    padding: 24,
    backgroundColor: "#fff7ad",
    flexGrow: 1,
    justifyContent: "center",
  },
  card: {
    backgroundColor: "white",
    padding: 24,
    borderRadius: 20,
    gap: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: "#7b29df",
    textAlign: "center",
  },
  subtitle: {
    color: "#666",
    textAlign: "center",
  },
  helperText: {
    color: "#888",
    fontSize: 12,
    marginTop: -8,
    marginBottom: 8,
  },
  input: {
    backgroundColor: "#f8f6ff",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    color: "#333",
  },
  textArea: {
    height: 100,
    textAlignVertical: "top",
  },
  avatarSection: {
    alignItems: "center",
    gap: 12,
  },
  avatarPreview: {
    width: 96,
    height: 96,
    borderRadius: 48,
  },
  avatarButton: {
    backgroundColor: "#ff70a3",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
  },
  avatarButtonText: {
    color: "white",
    fontWeight: "600",
  },
  resetAvatarText: {
    color: "#7b29df",
    textDecorationLine: "underline",
  },
  primaryButton: {
    backgroundColor: "#7b29df",
    paddingVertical: 14,
    borderRadius: 14,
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
