import {
  View,
  Text,
  Image,
  Pressable,
  StyleSheet,
  ScrollView,
  Alert,
  Platform,
  useWindowDimensions,
} from "react-native";
import { Redirect, router } from "expo-router";
import { useAuth } from "../context/AuthContext";
import { usePosts } from "../context/PostsContext";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

export default function ProfileScreen() {
  const {
    isAuthenticated,
    needsPasswordSetup,
    needsProfileSetup,
    user,
    followers: followerList,
    following: followingList,
    logout,
  } = useAuth();
  const { posts } = usePosts();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isCompactLayout = width < 480;

  if (!isAuthenticated) {
    return <Redirect href="/login" />;
  }

  if (needsPasswordSetup) {
    return <Redirect href="/setup/password" />;
  }

  if (needsProfileSetup || !user) {
    return <Redirect href="/setup/profile" />;
  }

  const userPosts = posts.filter((post) => post.userId === user.id);

  const handleLogout = () => {
    logout();
    router.replace("/login");
  };

  return (
    <View
      style={[
        styles.container,
        { paddingBottom: Math.max(insets.bottom, 16) },
      ]}
    >
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={styles.backButton}
          accessibilityRole="button"
        >
          <Ionicons name="chevron-back" size={24} color="#fff" />
        </Pressable>
        <Text style={styles.headerTitle}>Profile</Text>
        <Pressable
          style={styles.settingsButton}
          accessibilityRole="button"
        >
          <Ionicons name="settings-outline" size={22} color="#fff" />
        </Pressable>
      </View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 24 + insets.bottom }}
      >
        <View style={styles.profileHeader}>
          <Image
            source={{
              uri: user.avatar ?? "https://picsum.photos/seed/profile/200",
            }}
            style={styles.profileAvatar}
          />
          <Text style={styles.profileName}>{user.name}</Text>
          <Text style={styles.profileUsername}>
            {user.username.startsWith("@") ? user.username : `@${user.username}`}
          </Text>
          {user.bio ? (
            <Text style={styles.profileBio}>{user.bio}</Text>
          ) : (
            <Text style={styles.profileBioMuted}>
              Add a bio so members can get to know you.
            </Text>
          )}

          <View style={styles.stats}>
            <View style={styles.stat}>
              <Text style={styles.statNumber}>{userPosts.length}</Text>
              <Text style={styles.statLabel}>Posts</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statNumber}>{followerList.length}</Text>
              <Text style={styles.statLabel}>Followers</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statNumber}>{followingList.length}</Text>
              <Text style={styles.statLabel}>Following</Text>
            </View>
          </View>
        </View>

        <View style={styles.actionsContainer}>
          {isCompactLayout ? (
            <>
              <View style={[styles.actionRow, styles.actionRowSpacing]}>
                <Pressable
                  onPress={() => router.push("/profile/edit")}
                  style={[styles.actionButton, styles.editButton]}
                >
                  <Text style={styles.editButtonText}>Edit Profile</Text>
                </Pressable>
                <Pressable
                  onPress={() => router.push("/messages")}
                  style={[styles.actionButton, styles.messageButton]}
                >
                  <Text style={styles.messageButtonText}>Message</Text>
                </Pressable>
              </View>
              <View style={styles.actionRow}>
                <Pressable
                  onPress={() => router.push("/reports")}
                  style={[styles.actionButton, styles.reportButton]}
                >
                  <Text style={styles.reportButtonText}>Warnings</Text>
                </Pressable>
                <Pressable
                  onPress={() => router.push("/places")}
                  style={[styles.actionButton, styles.placesButton]}
                >
                  <Text style={styles.placesButtonText}>Safe Spots</Text>
                </Pressable>
              </View>
            </>
          ) : (
            <View style={styles.actionRow}>
              <Pressable
                onPress={() => router.push("/profile/edit")}
                style={[styles.actionButton, styles.editButton]}
              >
                <Text style={styles.editButtonText}>Edit Profile</Text>
              </Pressable>
              <Pressable
                onPress={() => router.push("/messages")}
                style={[styles.actionButton, styles.messageButton]}
              >
                <Text style={styles.messageButtonText}>Message</Text>
              </Pressable>
              <Pressable
                onPress={() => router.push("/reports")}
                style={[styles.actionButton, styles.reportButton]}
              >
                <Text style={styles.reportButtonText}>Warnings</Text>
              </Pressable>
              <Pressable
                onPress={() => router.push("/places")}
                style={[styles.actionButton, styles.placesButton]}
              >
                <Text style={styles.placesButtonText}>Safe Spots</Text>
              </Pressable>
            </View>
          )}
        </View>

        <View style={styles.gallery}>
          <Text style={styles.galleryTitle}>Your Posts</Text>
          {userPosts.length === 0 ? (
            <Text style={styles.emptyGalleryText}>
              You haven’t shared anything yet — your posts will appear here.
            </Text>
          ) : (
            userPosts.map((post) => (
              <View key={post.id} style={styles.postCard}>
                <View style={styles.postCardHeader}>
                  <Text style={styles.postCardTime}>{post.timestamp}</Text>
                </View>
                <Text style={styles.postCardContent}>{post.content}</Text>
                {post.image ? (
                  <Image source={{ uri: post.image }} style={styles.postCardImage} />
                ) : null}
              </View>
            ))
          )}
        </View>

        <Pressable onPress={handleLogout} style={styles.logoutButton}>
          <Text style={styles.logoutText}>Sign out</Text>
        </Pressable>
      </ScrollView>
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
    borderRadius: 16,
  },
  headerTitle: {
    color: "white",
    fontSize: 18,
    fontWeight: "bold",
  },
  settingsButton: {
    padding: 8,
    borderRadius: 16,
  },
  content: {
    flex: 1,
  },
  profileHeader: {
    alignItems: "center",
    padding: 20,
    backgroundColor: "white",
    margin: 12,
    borderRadius: 12,
  },
  profileAvatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    marginBottom: 12,
  },
  profileName: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 4,
  },
  profileUsername: {
    color: "#666",
    marginBottom: 8,
  },
  profileBio: {
    textAlign: "center",
    color: "#333",
    marginBottom: 16,
  },
  profileBioMuted: {
    textAlign: "center",
    color: "#888",
    marginBottom: 16,
    fontStyle: "italic",
  },
  stats: {
    flexDirection: "row",
    justifyContent: "space-around",
    width: "100%",
  },
  stat: {
    alignItems: "center",
  },
  statNumber: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#7b29df",
  },
  statLabel: {
    color: "#666",
    fontSize: 12,
  },
  actionsContainer: {
    marginTop: 12,
    marginBottom: 12,
  },
  actionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginHorizontal: 12,
  },
  actionRowSpacing: {
    marginBottom: 12,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginHorizontal: 6,
  },
  editButton: {
    backgroundColor: "#ff70a3",
  },
  editButtonText: {
    color: "white",
    textAlign: "center",
    fontWeight: "bold",
  },
  messageButton: {
    backgroundColor: "#7b29df",
  },
  messageButtonText: {
    color: "white",
    textAlign: "center",
    fontWeight: "bold",
  },
  reportButton: {
    backgroundColor: "#a23cc8",
  },
  reportButtonText: {
    color: "white",
    textAlign: "center",
    fontWeight: "bold",
  },
  placesButton: {
    backgroundColor: "#5db1ff",
  },
  placesButtonText: {
    color: "white",
    textAlign: "center",
    fontWeight: "bold",
  },
  gallery: {
    margin: 12,
  },
  galleryTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 12,
  },
  emptyGalleryText: {
    color: "#666",
    fontStyle: "italic",
  },
  postCard: {
    backgroundColor: "white",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    ...Platform.select({
      web: {
        boxShadow: "0px 1px 3px rgba(0, 0, 0, 0.08)",
      },
      default: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.08,
        shadowRadius: 2,
        elevation: 2,
      },
    }),
  },
  postCardHeader: {
    marginBottom: 6,
  },
  postCardTime: {
    color: "#888",
    fontSize: 12,
  },
  postCardContent: {
    color: "#333",
    marginBottom: 8,
  },
  postCardImage: {
    width: "100%",
    borderRadius: 8,
    height: 160,
    marginBottom: 4,
    backgroundColor: "#eee",
  },
  logoutButton: {
    alignSelf: "center",
    marginVertical: 24,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
    backgroundColor: "#7b29df",
  },
  logoutText: {
    color: "white",
    fontWeight: "bold",
  },
});
