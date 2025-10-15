import { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  ListRenderItem,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Share,
  ScrollView,
  Alert,
  RefreshControl,
} from "react-native";
import { Redirect, router, useFocusEffect } from "expo-router";
import { Video, ResizeMode } from "expo-video";
import { Post, usePosts } from "../context/PostsContext";
import { useAuth } from "../context/AuthContext";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useMessages } from "../context/MessagesContext";

export default function HomeScreen() {
  const { posts, toggleLike, addComment, refreshFromSupabase } = usePosts();
  const {
    isAuthenticated,
    needsPasswordSetup,
    needsProfileSetup,
    user,
    currentUserId,
    toggleFollow,
    isFollowing,
  } = useAuth();
  const { ensureConversation, markConversationRead } = useMessages();
  const insets = useSafeAreaInsets();
  const [activePostId, setActivePostId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState("");
  const [sharePostId, setSharePostId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const activePost = activePostId
    ? posts.find((post) => post.id === activePostId)
    : undefined;
  const sharePost = sharePostId
    ? posts.find((post) => post.id === sharePostId)
    : undefined;

  useEffect(() => {
    void refreshFromSupabase();
  }, [refreshFromSupabase]);

  useFocusEffect(
    useCallback(() => {
      void refreshFromSupabase();
    }, [refreshFromSupabase])
  );

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await refreshFromSupabase();
    setIsRefreshing(false);
  }, [refreshFromSupabase]);

  const handleToggleLike = useCallback(
    (postId: string) => {
      toggleLike(postId);
    },
    [toggleLike]
  );

  const openCommentForPost = useCallback((postId: string) => {
    setActivePostId(postId);
    setCommentDraft("");
  }, []);

  const closeCommentModal = useCallback(() => {
    setActivePostId(null);
    setCommentDraft("");
  }, []);

  const formatCommentTimestamp = useCallback((value: string) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return "";
    }

    const diffMs = Date.now() - date.getTime();
    const diffMinutes = Math.round(diffMs / 60000);

    if (diffMinutes < 1) {
      return "Just now";
    }
    if (diffMinutes < 60) {
      return `${diffMinutes}m ago`;
    }
    const diffHours = Math.round(diffMinutes / 60);
    if (diffHours < 24) {
      return `${diffHours}h ago`;
    }
    const diffDays = Math.round(diffHours / 24);
    return `${diffDays}d ago`;
  }, []);

  const handleSubmitComment = useCallback(() => {
    if (!activePostId || !user || !commentDraft.trim()) {
      return;
    }

    addComment(activePostId, {
      userId: user.id,
      userName: user.name,
      text: commentDraft.trim(),
    });
    setCommentDraft("");
  }, [activePostId, addComment, commentDraft, user]);

  const openShareOptions = useCallback((postId: string) => {
    setSharePostId(postId);
  }, []);

  const closeShareModal = useCallback(() => {
    setSharePostId(null);
  }, []);

  const handleShareToFeed = useCallback(() => {
    if (!sharePost) {
      return;
    }

    const snippet = `Sharing ${sharePost.user.name}'s post:\n\n${sharePost.content}`;
    const encodedSnippet = encodeURIComponent(snippet);

    router.push({
      pathname: "/create-post",
      params: { draft: encodedSnippet },
    });
    setSharePostId(null);
  }, [sharePost]);

  const handleShareExternal = useCallback(async () => {
    if (!sharePost) {
      return;
    }

    try {
      await Share.share({
        message: `${sharePost.user.name} on Queen City: ${sharePost.content}`,
      });
    } catch {
      // Share dialog dismissed or failed
    } finally {
      setSharePostId(null);
    }
  }, [sharePost]);

  const handleToggleFollow = useCallback(
    async (targetUserId: string) => {
      const result = await toggleFollow(targetUserId);
      if (!result.success && result.message) {
        Alert.alert("Unable to follow", result.message);
      }
    },
    [toggleFollow]
  );

  const handleMessageUser = useCallback(
    async (targetId: string, targetName: string, targetAvatar: string) => {
      if (!isAuthenticated) {
        Alert.alert(
          "Sign in",
          "You need to be signed in and following a member to send messages."
        );
        return;
      }

      if (!isFollowing(targetId)) {
        Alert.alert(
          "Follow first",
          "Follow this member before starting a private chat."
        );
        return;
      }

      const conversation = await ensureConversation({
        id: targetId,
        name: targetName,
        avatar: targetAvatar,
      });

      if (!conversation) {
        Alert.alert(
          "Try again",
          "We couldn't open that conversation just yet. Please try again."
        );
        return;
      }

      await markConversationRead(conversation.id);
      router.push(`/messages/${conversation.id}`);
    },
    [ensureConversation, isAuthenticated, isFollowing, markConversationRead]
  );

  const renderPost = useCallback<ListRenderItem<Post>>(
    ({ item }) => (
      <View style={styles.post}>
        <View style={styles.postHeader}>
          <Image source={{ uri: item.user.avatar }} style={styles.avatar} />
          <View style={styles.postHeaderText}>
            <Text style={styles.userName}>{item.user.name}</Text>
            <Text style={styles.timestamp}>{item.timestamp}</Text>
          </View>
          {currentUserId && item.userId !== currentUserId ? (
            <View style={styles.postHeaderActions}>
              <Pressable
                onPress={() => handleToggleFollow(item.userId)}
                style={[
                  styles.followButton,
                  isFollowing(item.userId) ? styles.followingButton : null,
                ]}
              >
                <Text
                  style={[
                    styles.followButtonText,
                    isFollowing(item.userId) ? styles.followingButtonText : null,
                  ]}
                >
                  {isFollowing(item.userId) ? "Following" : "Follow"}
                </Text>
              </Pressable>
              <Pressable
                onPress={() =>
                  handleMessageUser(
                    item.userId,
                    item.user.name,
                    item.user.avatar
                  )
                }
                style={styles.messageActionButton}
                accessibilityRole="button"
              >
                <Ionicons
                  name="mail-outline"
                  size={20}
                  color={isFollowing(item.userId) ? "#7b29df" : "#bbb"}
                />
              </Pressable>
            </View>
          ) : null}
        </View>

        <Text style={styles.content}>{item.content}</Text>

        {item.image && (
          <Image source={{ uri: item.image }} style={styles.postImage} />
        )}

        {item.video && (
          <Video
            source={{ uri: item.video }}
            style={styles.postVideo}
            useNativeControls
            resizeMode={ResizeMode.COVER}
            shouldPlay={false}
          />
        )}

        <View style={styles.postActions}>
          <Pressable
            onPress={() => handleToggleLike(item.id)}
            style={styles.actionButton}
            accessibilityRole="button"
          >
            <View style={styles.actionContent}>
              <Ionicons
                name={item.likedByCurrentUser ? "heart" : "heart-outline"}
                size={18}
                color={item.likedByCurrentUser ? "#ff70a3" : "#7b29df"}
              />
              <Text
                style={[
                  styles.actionText,
                  item.likedByCurrentUser ? styles.actionTextActive : null,
                ]}
              >
                {item.likes}
              </Text>
            </View>
          </Pressable>
          <Pressable
            onPress={() => openCommentForPost(item.id)}
            style={styles.actionButton}
            accessibilityRole="button"
          >
            <View style={styles.actionContent}>
              <Ionicons name="chatbubble-outline" size={18} color="#7b29df" />
              <Text style={styles.actionText}>{item.comments.length}</Text>
            </View>
          </Pressable>
          <Pressable
            onPress={() => openShareOptions(item.id)}
            style={styles.actionButton}
            accessibilityRole="button"
          >
            <View style={styles.actionContent}>
              <Ionicons name="arrow-redo-outline" size={18} color="#7b29df" />
              <Text style={styles.actionText}>Share</Text>
            </View>
          </Pressable>
        </View>
      </View>
    ),
    [
      currentUserId,
      handleMessageUser,
      handleToggleFollow,
      handleToggleLike,
      isFollowing,
      openCommentForPost,
      openShareOptions,
    ]
  );

  if (!isAuthenticated) {
    return <Redirect href="/login" />;
  }

  if (needsPasswordSetup) {
    return <Redirect href="/setup/password" />;
  }

  if (needsProfileSetup) {
    return <Redirect href="/setup/profile" />;
  }

  return (
    <View style={[styles.container, { paddingBottom: Math.max(insets.bottom, 16) }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>SocialFeed</Text>
        <Pressable
          onPress={() => router.push("/create-post")}
          style={styles.createButton}
        >
          <Text style={styles.createButtonText}>+ New</Text>
        </Pressable>
        <Pressable
          onPress={() => router.push("/profile")}
          style={styles.profileButton}
        >
          <Ionicons name="person-circle-outline" size={28} color="#7b29df" />
        </Pressable>
      </View>

      <FlatList
        data={posts}
        renderItem={renderPost}
        keyExtractor={(item) => item.id}
        style={styles.feed}
        contentContainerStyle={[
          styles.feedContent,
          { paddingBottom: 120 + Math.max(insets.bottom, 16) },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor="#7b29df"
            colors={["#7b29df"]}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>No posts yet</Text>
            <Text style={styles.emptySubtitle}>
              Be the first to share something with your friends.
            </Text>
            <Pressable
              onPress={() => router.push("/create-post")}
              style={styles.emptyAction}
            >
              <Text style={styles.emptyActionText}>Create a post</Text>
            </Pressable>
          </View>
        }
        showsVerticalScrollIndicator={false}
      />

      <Modal
        animationType="slide"
        transparent
        visible={Boolean(activePostId)}
        onRequestClose={closeCommentModal}
      >
        <View style={styles.commentModalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFillObject}
            onPress={closeCommentModal}
            accessibilityRole="button"
          />
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : undefined}
            style={styles.commentModalWrapper}
          >
            <View style={styles.commentModalContent}>
              <Text style={styles.commentTitle}>Add a comment</Text>
              {activePost ? (
                <>
                  <Text style={styles.commentSubtitle}>
                    Replying to {activePost.user.name}
                  </Text>
                  <View style={styles.commentHistory}>
                    {activePost.comments.length ? (
                      <ScrollView
                        style={styles.commentList}
                        contentContainerStyle={styles.commentListContent}
                        showsVerticalScrollIndicator={false}
                      >
                        {activePost.comments.map((comment) => (
                          <View key={comment.id} style={styles.commentItem}>
                            <Ionicons
                              name="person-circle"
                              size={36}
                              color="#7b29df"
                              style={styles.commentAvatar}
                            />
                            <View style={styles.commentBody}>
                              <Text style={styles.commentAuthor}>
                                {comment.userName}
                              </Text>
                              <Text style={styles.commentMessage}>
                                {comment.text}
                              </Text>
                              <Text style={styles.commentTimestamp}>
                                {formatCommentTimestamp(comment.createdAt)}
                              </Text>
                            </View>
                          </View>
                        ))}
                      </ScrollView>
                    ) : (
                      <Text style={styles.noCommentsText}>
                        Be the first to respond.
                      </Text>
                    )}
                  </View>
                </>
              ) : null}
              <TextInput
                value={commentDraft}
                onChangeText={setCommentDraft}
                style={styles.commentInput}
                placeholder="Share your thoughts..."
                placeholderTextColor="#999"
                multiline
              />
              <View style={styles.commentActions}>
                <Pressable
                  onPress={closeCommentModal}
                  style={styles.commentActionButton}
                  accessibilityRole="button"
                >
                  <Text style={styles.commentActionText}>Cancel</Text>
                </Pressable>
                <Pressable
                  onPress={handleSubmitComment}
                  disabled={!commentDraft.trim() || !user}
                  style={[
                    styles.commentActionButton,
                    !commentDraft.trim() || !user
                      ? styles.commentSubmitButtonDisabled
                      : styles.commentSubmitButton,
                  ]}
                  accessibilityRole="button"
                >
                  <Text
                    style={[
                      styles.commentSubmitButtonText,
                      !commentDraft.trim() || !user
                        ? styles.commentSubmitButtonTextDisabled
                        : null,
                    ]}
                  >
                    Post
                  </Text>
                </Pressable>
              </View>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      <Modal
        animationType="fade"
        transparent
        visible={Boolean(sharePostId)}
        onRequestClose={closeShareModal}
      >
        <View style={styles.shareModalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFillObject}
            onPress={closeShareModal}
            accessibilityRole="button"
          />
          <View style={styles.shareSheet}>
            <Text style={styles.shareTitle}>Share post</Text>
            {sharePost ? (
              <Text style={styles.shareSubtitle}>
                Share {sharePost.user.name}'s update
              </Text>
            ) : null}
            <Pressable
              onPress={handleShareToFeed}
              style={styles.shareOption}
              accessibilityRole="button"
            >
              <Ionicons
                name="megaphone-outline"
                size={20}
                color="#7b29df"
                style={styles.shareOptionIcon}
              />
              <Text style={styles.shareOptionText}>Share to feed</Text>
            </Pressable>
            <Pressable
              onPress={handleShareExternal}
              style={styles.shareOption}
              accessibilityRole="button"
            >
              <Ionicons
                name="share-social-outline"
                size={20}
                color="#7b29df"
                style={styles.shareOptionIcon}
              />
              <Text style={styles.shareOptionText}>Share outside the app</Text>
            </Pressable>
            <Pressable
              onPress={closeShareModal}
              style={[styles.shareOption, styles.shareCancelOption]}
              accessibilityRole="button"
            >
              <Ionicons
                name="close-circle-outline"
                size={20}
                color="#7b29df"
                style={styles.shareOptionIcon}
              />
              <Text style={styles.shareOptionText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <View
        style={[
          styles.navBar,
          {
            paddingBottom: 16 + insets.bottom,
            paddingTop: 12,
          },
        ]}
      >
        <Pressable
          style={[styles.navButton, styles.navButtonActive]}
          accessibilityRole="button"
        >
          <Ionicons name="home" size={22} color="white" />
        </Pressable>
        <Pressable
          onPress={() => router.push("/create-post")}
          style={styles.navButton}
        >
          <Ionicons name="add-circle" size={24} color="white" />
        </Pressable>
        <Pressable
          onPress={() => router.push("/reports")}
          style={styles.navButton}
        >
          <Ionicons name="alert-circle" size={22} color="white" />
        </Pressable>
        <Pressable
          onPress={() => router.push("/places")}
          style={styles.navButton}
        >
          <Ionicons name="map" size={22} color="white" />
        </Pressable>
        <Pressable
          onPress={() => router.push("/messages")}
          style={styles.navButton}
        >
          <Ionicons name="chatbubble-ellipses" size={22} color="white" />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f0fa",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#333",
  },
  createButton: {
    backgroundColor: "#ff70a3",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    marginRight: 12,
  },
  createButtonText: {
    color: "white",
    fontWeight: "bold",
  },
  profileButton: {
    padding: 8,
  },
  feed: {
    flex: 1,
  },
  feedContent: {
    paddingBottom: 120,
  },
  post: {
    backgroundColor: "white",
    margin: 12,
    borderRadius: 12,
    padding: 16,
    ...Platform.select({
      web: {
        boxShadow: "0px 2px 4px rgba(0, 0, 0, 0.1)",
      },
      default: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
      },
    }),
  },
  postHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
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
  timestamp: {
    color: "#666",
    fontSize: 12,
  },
  postHeaderText: {
    flex: 1,
    marginRight: 8,
  },
  postHeaderActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  messageActionButton: {
    padding: 6,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#e2d7ff",
    backgroundColor: "rgba(123, 41, 223, 0.08)",
  },
  followButton: {
    borderWidth: 1,
    borderColor: "#7b29df",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 16,
  },
  followButtonText: {
    color: "#7b29df",
    fontWeight: "600",
  },
  followingButton: {
    backgroundColor: "#7b29df",
  },
  followingButtonText: {
    color: "white",
  },
  content: {
    marginBottom: 12,
    color: "#333",
  },
  postImage: {
    width: "100%",
    height: 200,
    borderRadius: 8,
    marginBottom: 12,
  },
  postVideo: {
    width: "100%",
    height: 220,
    borderRadius: 8,
    marginBottom: 12,
    backgroundColor: "black",
  },
  postActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: "#eee",
    paddingTop: 12,
  },
  actionButton: {
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  actionContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  actionText: {
    color: "#7b29df",
    fontWeight: "600",
    marginLeft: 6,
  },
  actionTextActive: {
    color: "#ff70a3",
  },
  emptyState: {
    alignItems: "center",
    padding: 40,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 8,
  },
  emptySubtitle: {
    color: "#666",
    textAlign: "center",
    marginBottom: 16,
  },
  emptyAction: {
    backgroundColor: "#7b29df",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 24,
  },
  emptyActionText: {
    color: "white",
    fontWeight: "bold",
  },
  commentModalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
  },
  commentModalWrapper: {
    flex: 1,
    justifyContent: "flex-end",
  },
  commentModalContent: {
    backgroundColor: "white",
    padding: 20,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  commentTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 4,
  },
  commentSubtitle: {
    color: "#666",
    marginBottom: 12,
  },
  commentHistory: {
    maxHeight: 260,
    marginBottom: 12,
  },
  commentList: {
    flexGrow: 0,
  },
  commentListContent: {
    paddingBottom: 4,
  },
  commentItem: {
    flexDirection: "row",
    marginBottom: 12,
  },
  commentAvatar: {
    marginRight: 10,
  },
  commentBody: {
    flex: 1,
    backgroundColor: "#f5f0fa",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  commentAuthor: {
    fontWeight: "600",
    color: "#333",
  },
  commentMessage: {
    color: "#444",
    marginTop: 4,
  },
  commentTimestamp: {
    color: "#888",
    fontSize: 12,
    marginTop: 6,
  },
  noCommentsText: {
    color: "#666",
    fontStyle: "italic",
  },
  commentInput: {
    minHeight: 80,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 12,
    padding: 12,
    textAlignVertical: "top",
    color: "#333",
  },
  commentActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 16,
  },
  commentActionButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  commentActionText: {
    color: "#666",
    fontWeight: "600",
  },
  commentSubmitButton: {
    backgroundColor: "#7b29df",
    marginLeft: 8,
  },
  commentSubmitButtonDisabled: {
    backgroundColor: "#d6c8f2",
    marginLeft: 8,
  },
  commentSubmitButtonText: {
    color: "white",
    fontWeight: "600",
  },
  commentSubmitButtonTextDisabled: {
    color: "#f0ecfb",
  },
  shareModalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
  },
  shareSheet: {
    backgroundColor: "white",
    padding: 20,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    gap: 12,
  },
  shareTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
  shareSubtitle: {
    color: "#666",
  },
  shareOption: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
  },
  shareOptionIcon: {
    marginRight: 12,
  },
  shareOptionText: {
    color: "#7b29df",
    fontWeight: "600",
  },
  shareCancelOption: {
    borderTopWidth: 1,
    borderTopColor: "#eee",
    marginTop: 4,
    paddingTop: 14,
  },
  navBar: {
    flexDirection: "row",
    backgroundColor: "#c261ab",
    padding: 16,
    justifyContent: "space-around",
  },
  navButton: {
    padding: 12,
  },
  navButtonActive: {
    backgroundColor: "#a23cc8",
    borderRadius: 20,
  },
});
