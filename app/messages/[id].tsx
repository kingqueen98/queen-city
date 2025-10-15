import { useEffect, useState } from "react";
import {
  View,
  Text,
  Image,
  Pressable,
  StyleSheet,
  FlatList,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useMessages } from "../../context/MessagesContext";
import { Message } from "../../data/conversations";
import { useAuth } from "../../context/AuthContext";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function ConversationDetailScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const {
    getConversationById,
    sendMessage,
    markConversationRead,
    loadMessages,
    getMessages,
  } = useMessages();
  const {
    isAuthenticated,
    needsPasswordSetup,
    needsProfileSetup,
  } = useAuth();
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState("");

  const conversation = id ? getConversationById(id) : undefined;
  const conversationId =
    typeof id === "string" ? id : conversation?.id ?? "";

  const messages = getMessages(conversationId);

  useEffect(() => {
    if (conversationId) {
      void loadMessages(conversationId);
    }
  }, [conversationId, loadMessages]);

  useEffect(() => {
    if (!conversation || !conversationId) {
      return;
    }
    void (async () => {
      await loadMessages(conversationId);
      await markConversationRead(conversationId);
    })();
  }, [conversation, conversationId, loadMessages, markConversationRead]);

  const handleSend = async () => {
    const trimmed = draft.trim();
    if (!conversation || !trimmed) {
      return;
    }

    await sendMessage(conversationId, conversation.user.id, trimmed);
    setDraft("");
  };

  if (!isAuthenticated) {
    return <Redirect href="/login" />;
  }

  if (needsPasswordSetup) {
    return <Redirect href="/setup/password" />;
  }

  if (needsProfileSetup) {
    return <Redirect href="/setup/profile" />;
  }

  if (!conversation) {
    return (
      <View style={styles.missingContainer}>
        <Text style={styles.missingTitle}>Conversation not found</Text>
        <Pressable onPress={() => router.back()} style={styles.missingButton}>
          <Text style={styles.missingButtonText}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  const renderMessage = ({ item }: { item: Message }) => (
    <View
      style={[
        styles.messageBubble,
        item.fromCurrentUser ? styles.messageOutgoing : styles.messageIncoming,
      ]}
    >
      <Text
        style={[
          styles.messageText,
          item.fromCurrentUser
            ? styles.messageTextOutgoing
            : styles.messageTextIncoming,
        ]}
      >
        {item.text}
      </Text>
      <Text
        style={[
          styles.messageTimestamp,
          item.fromCurrentUser
            ? styles.messageTimestampOutgoing
            : styles.messageTimestampIncoming,
        ]}
      >
        {item.sentAt}
      </Text>
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.select({ ios: "padding", android: undefined })}
      keyboardVerticalOffset={Platform.OS === "ios" ? 64 : 0}
    >
        <View style={[styles.container, { paddingBottom: insets.bottom }]}>
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            style={styles.backButton}
            accessibilityRole="button"
          >
            <Ionicons name="chevron-back" size={24} color="#fff" />
          </Pressable>
          <View style={styles.headerInfo}>
            <Image
              source={{ uri: conversation.user.avatar }}
              style={styles.avatar}
            />
            <View>
              <Text style={styles.userName}>{conversation.user.name}</Text>
              <Text style={styles.userStatus}>
                {conversation.user.online ? "Online now" : "Offline"}
              </Text>
            </View>
          </View>
          <Pressable
            style={styles.headerAction}
            accessibilityRole="button"
          >
            <Ionicons name="call-outline" size={22} color="#fff" />
          </Pressable>
        </View>

        <FlatList
          data={messages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.messagesContainer}
          renderItem={renderMessage}
          inverted
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>No messages yet.</Text>
            </View>
          }
        />

        <View
          style={[
            styles.composer,
            { paddingBottom: 12 + insets.bottom },
          ]}
        >
          <TextInput
            style={styles.input}
            placeholder="Type a message"
            placeholderTextColor="#666"
            value={draft}
            onChangeText={setDraft}
            multiline
            maxLength={500}
          />
          <Pressable
            onPress={handleSend}
            style={[
              styles.sendButton,
              !draft.trim() && styles.sendButtonDisabled,
            ]}
            disabled={!draft.trim()}
          >
            <Text style={styles.sendButtonText}>Send</Text>
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: "#fff7ad",
  },
  header: {
    backgroundColor: "#7b29df",
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backButton: {
    padding: 8,
    borderRadius: 16,
  },
  headerInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginHorizontal: 12,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },
  userName: {
    color: "white",
    fontWeight: "bold",
    fontSize: 16,
  },
  userStatus: {
    color: "#f6d3ff",
    fontSize: 12,
  },
  headerAction: {
    padding: 8,
    borderRadius: 16,
  },
  messagesContainer: {
    padding: 16,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 24,
  },
  emptyStateText: {
    color: "#666",
    fontStyle: "italic",
  },
  messageBubble: {
    maxWidth: "80%",
    padding: 12,
    borderRadius: 16,
    marginBottom: 12,
  },
  messageOutgoing: {
    backgroundColor: "#7b29df",
    alignSelf: "flex-end",
    borderBottomRightRadius: 4,
  },
  messageIncoming: {
    backgroundColor: "white",
    alignSelf: "flex-start",
    borderBottomLeftRadius: 4,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 20,
  },
  messageTextOutgoing: {
    color: "white",
  },
  messageTextIncoming: {
    color: "#333",
  },
  messageTimestamp: {
    fontSize: 10,
    marginTop: 6,
    textAlign: "right",
  },
  messageTimestampOutgoing: {
    color: "#f8e9ff",
  },
  messageTimestampIncoming: {
    color: "#555",
  },
  composer: {
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: "#e8d9ff",
    backgroundColor: "white",
    flexDirection: "row",
    alignItems: "flex-end",
  },
  input: {
    flex: 1,
    backgroundColor: "#f5f5f5",
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 10,
    maxHeight: 120,
    color: "#333",
    marginRight: 8,
  },
  sendButton: {
    backgroundColor: "#7b29df",
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 18,
  },
  sendButtonDisabled: {
    opacity: 0.6,
  },
  sendButtonText: {
    color: "white",
    fontWeight: "bold",
  },
  missingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fff7ad",
    padding: 24,
  },
  missingTitle: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 16,
    color: "#333",
  },
  missingButton: {
    backgroundColor: "#7b29df",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 24,
  },
  missingButtonText: {
    color: "white",
    fontWeight: "bold",
  },
});
