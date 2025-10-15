import { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Image,
  Alert,
} from "react-native";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { Video, ResizeMode } from "expo-video";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import { usePosts } from "../context/PostsContext";
import { useAuth } from "../context/AuthContext";

export default function CreatePostScreen() {
  const { addPost } = usePosts();
  const {
    isAuthenticated,
    needsPasswordSetup,
    needsProfileSetup,
    user,
    currentUserId,
  } = useAuth();
  const insets = useSafeAreaInsets();
  const { draft } = useLocalSearchParams<{ draft?: string }>();
  const decodeDraft = (value: string) => {
    try {
      return decodeURIComponent(value);
    } catch {
      return value;
    }
  };
  const initialDraft = typeof draft === "string" ? decodeDraft(draft) : "";
  const [content, setContent] = useState(initialDraft);
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [videoUri, setVideoUri] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (typeof draft === "string") {
      setContent(decodeDraft(draft));
    }
  }, [draft]);

  if (!isAuthenticated) {
    return <Redirect href="/login" />;
  }

  if (needsPasswordSetup) {
    return <Redirect href="/setup/password" />;
  }

  if (needsProfileSetup || !user) {
    return <Redirect href="/setup/profile" />;
  }

  const ensureMediaPermission = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (status !== ImagePicker.PermissionStatus.GRANTED) {
      Alert.alert(
        "Permission needed",
        "Please allow photo library access to attach media."
      );
      return false;
    }

    return true;
  };

  const pickMedia = async (type: "image" | "video") => {
    const granted = await ensureMediaPermission();
    if (!granted) {
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: type === "video" ? ["videos"] : ["images"],
      allowsEditing: type === "image",
      aspect: type === "image" ? [4, 3] : undefined,
      quality: 0.9,
      videoMaxDuration: 60,
    });

    if (result.canceled || !result.assets?.length) {
      return;
    }

    const asset = result.assets[0];

    if (asset.type === "video") {
      setVideoUri(asset.uri);
      setImageUri(null);
    } else {
      setImageUri(asset.uri);
      setVideoUri(null);
    }
  };

  const handlePost = () => {
    const trimmed = content.trim();

    if (!trimmed) {
      Alert.alert("Add a thought", "Write something before posting.");
      return;
    }

    if (isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    if (!currentUserId) {
      Alert.alert("Try again", "We couldn't identify your account.");
      setIsSubmitting(false);
      return;
    }

    addPost({
      userId: currentUserId,
      user: {
        name: user.name,
        avatar: user.avatar ?? "",
      },
      content: trimmed,
      image: imageUri ?? undefined,
      video: videoUri ?? undefined,
    });

    setContent("");
    setImageUri(null);
    setVideoUri(null);
    setIsSubmitting(false);
    router.replace("/");
  };

  const hasMedia = Boolean(imageUri || videoUri);

  return (
    <View
      style={[
        styles.container,
        { paddingBottom: Math.max(insets.bottom, 16) },
      ]}
    >
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </Pressable>
        <Text style={styles.headerTitle}>Create Post</Text>
        <Pressable
          onPress={handlePost}
          style={[
            styles.postButton,
            !content.trim() && styles.postButtonDisabled,
          ]}
          disabled={!content.trim() || isSubmitting}
        >
          <Text style={styles.postButtonText}>
            {isSubmitting ? "Posting..." : "Post"}
          </Text>
        </Pressable>
      </View>

      <View
        style={[
          styles.content,
          { paddingBottom: 16 + Math.max(insets.bottom, 16) },
        ]}
      >
        <View style={styles.userInfo}>
          <Image
            source={{ uri: user.avatar ?? "https://picsum.photos/seed/avatar/50" }}
            style={styles.avatar}
          />
          <Text style={styles.userName}>{user.name}</Text>
        </View>

        <TextInput
          style={styles.input}
          placeholder="What's on your mind?"
          placeholderTextColor="#666"
          multiline
          numberOfLines={4}
          value={content}
          onChangeText={setContent}
        />

        <View style={styles.mediaOptions}>
          <Pressable
            onPress={() => pickMedia("image")}
            style={styles.mediaButton}
          >
            <Ionicons
              name="image-outline"
              size={18}
              color="white"
              style={styles.mediaIcon}
            />
            <Text style={styles.mediaText}>Pick photo</Text>
          </Pressable>
          <Pressable
            onPress={() => pickMedia("video")}
            style={styles.mediaButton}
          >
            <Ionicons
              name="videocam-outline"
              size={18}
              color="white"
              style={styles.mediaIcon}
            />
            <Text style={styles.mediaText}>Pick video</Text>
          </Pressable>
          <Pressable
            onPress={() =>
            }
            style={styles.mediaButton}
          >
            <Ionicons
              name="location-outline"
              size={18}
              color="white"
              style={styles.mediaIcon}
            />
            <Text style={styles.mediaText}>Location</Text>
          </Pressable>
        </View>

        <View style={[styles.preview, hasMedia && styles.previewWithMedia]}>
          {imageUri ? (
            <>
              <Image source={{ uri: imageUri }} style={styles.previewImage} />
              <Pressable
                onPress={() => setImageUri(null)}
                style={styles.clearMediaButton}
              >
                <Text style={styles.clearMediaText}>Remove photo</Text>
              </Pressable>
            </>
          ) : videoUri ? (
            <>
              <Video
                source={{ uri: videoUri }}
                style={styles.previewVideo}
                useNativeControls
                resizeMode={ResizeMode.COVER}
                shouldPlay={false}
              />
              <Pressable
                onPress={() => setVideoUri(null)}
                style={styles.clearMediaButton}
              >
                <Text style={styles.clearMediaText}>Remove video</Text>
              </Pressable>
            </>
          ) : (
            <Text style={styles.previewText}>
              Add a photo or video to give your post more personality.
            </Text>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff7ad",
  },
  header: {
    backgroundColor: "#7b29df",
    padding: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    color: "white",
    fontSize: 18,
    fontWeight: "bold",
  },
  postButton: {
    backgroundColor: "#ff70a3",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  postButtonDisabled: {
    opacity: 0.6,
  },
  postButtonText: {
    color: "white",
    fontWeight: "bold",
  },
  content: {
    flex: 1,
    padding: 16,
  },
  userInfo: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },
  userName: {
    fontWeight: "bold",
    color: "#333",
  },
  input: {
    backgroundColor: "white",
    borderRadius: 8,
    padding: 16,
    fontSize: 16,
    color: "#333",
    marginBottom: 16,
    minHeight: 120,
    textAlignVertical: "top",
  },
  mediaOptions: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginBottom: 16,
  },
  mediaButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ffa9f9",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  mediaIcon: {
    marginRight: 8,
  },
  mediaText: {
    color: "white",
    fontWeight: "bold",
  },
  preview: {
    backgroundColor: "#c261ab",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 200,
  },
  previewWithMedia: {
    alignItems: "stretch",
  },
  previewText: {
    color: "white",
    textAlign: "center",
  },
  previewImage: {
    width: "100%",
    height: 200,
    borderRadius: 10,
    marginBottom: 12,
  },
  previewVideo: {
    width: "100%",
    height: 220,
    borderRadius: 10,
    marginBottom: 12,
    backgroundColor: "black",
  },
  clearMediaButton: {
    backgroundColor: "rgba(0,0,0,0.2)",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    alignSelf: "center",
  },
  clearMediaText: {
    color: "white",
    fontWeight: "600",
  },
});
