import { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  Pressable,
  StyleSheet,
  Image,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Redirect, router } from "expo-router";
import { useMessages } from "../context/MessagesContext";
import { useAuth } from "../context/AuthContext";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { supabase } from "../lib/supabase";

export default function MessagesScreen() {
  const [query, setQuery] = useState("");
  const {
    conversations,
    ensureConversation,
    markConversationRead,
    getConversationByUserId,
    getConversationById,
  } = useMessages();
  const {
    isAuthenticated,
    needsPasswordSetup,
    needsProfileSetup,
    followers,
    following,
  } = useAuth();
  const insets = useSafeAreaInsets();
  const [contacts, setContacts] = useState<
    { id: string; name: string; avatar: string }[]
  >([]);

  useEffect(() => {
    const loadContacts = async () => {
      if (!supabase) {
        setContacts([]);
        return;
      }

      const ids = Array.from(new Set([...followers, ...following]));
      if (ids.length === 0) {
        setContacts([]);
        return;
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("id, display_name, username, avatar_url")
        .in("id", ids);

      if (error) {
        if (__DEV__) {
          console.warn("[Supabase] Failed to load contacts", error);
        }
        return;
      }

      setContacts(
        data.map((row) => ({
          id: row.id,
          name: row.display_name ?? row.username ?? "Member",
          avatar:
            row.avatar_url ??
            "https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=200&q=80",
        }))
      );
    };

    void loadContacts();
  }, [followers, following]);

  const conversationItems = useMemo(
    () =>
      conversations.map((conversation) => ({
        key: conversation.id,
        type: "conversation" as const,
        conversationId: conversation.id,
        partnerId: conversation.user.id,
        name: conversation.user.name,
        avatar: conversation.user.avatar,
        subtitle: conversation.lastMessage,
        timestamp: conversation.timestamp,
        unread: conversation.unread,
      })),
    [conversations]
  );

  const filteredConversations = useMemo(() => {
    const loweredQuery = query.trim().toLowerCase();

    const conversationUserIds = new Set(
      conversationItems.map((item) => item.partnerId)
    );

    const contactItems = contacts
      .filter((contact) => !conversationUserIds.has(contact.id))
      .map((contact) => ({
        key: `contact-${contact.id}`,
        type: "contact" as const,
        partnerId: contact.id,
        name: contact.name,
        avatar: contact.avatar,
        subtitle: "Start a conversation",
        timestamp: "",
        unread: 0,
      }));

    return [...conversationItems, ...contactItems].filter((item) =>
      item.name.toLowerCase().includes(loweredQuery)
    );
  }, [contacts, conversationItems, query]);

  const handleNewMessage = () => {
  };

  const handleOpenConversation = async (
    item: (typeof filteredConversations)[number]
  ) => {
    if (item.type === "conversation") {
      await markConversationRead(item.conversationId);
      router.push(`/messages/${item.conversationId}`);
      return;
    }

    const conversation = await ensureConversation({
      id: item.partnerId,
      name: item.name,
      avatar: item.avatar,
    });
    if (!conversation) {
      Alert.alert(
        "Unable to open chat",
        "We couldn't create a conversation with that member just yet."
      );
      return;
    }
    await markConversationRead(conversation.id);
    router.push(`/messages/${conversation.id}`);
  };

  const renderConversation = ({
    item,
  }: {
    item: (typeof filteredConversations)[number];
  }) => {
    const conversation =
      item.type === "conversation"
        ? getConversationById(item.conversationId)
        : getConversationByUserId(item.partnerId);
    return (
      <Pressable
        onPress={() => {
          void handleOpenConversation(item);
        }}
        style={styles.messageItem}
      >
        <View style={styles.avatarContainer}>
          <Image source={{ uri: item.avatar }} style={styles.avatar} />
        </View>

        <View style={styles.messageContent}>
          <Text style={styles.userName}>{item.name}</Text>
          <Text style={styles.lastMessage} numberOfLines={1}>
            {conversation?.lastMessage ?? item.subtitle}
          </Text>
        </View>

        <View style={styles.messageMeta}>
          <Text style={styles.timestamp}>
            {conversation?.timestamp ?? item.timestamp ?? ""}
          </Text>
          {(conversation?.unread ?? item.unread) ? (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadText}>
                {conversation?.unread ?? item.unread}
              </Text>
            </View>
          ) : null}
        </View>
      </Pressable>
    );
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
        <Text style={styles.headerTitle}>Messages</Text>
        <Pressable
          onPress={handleNewMessage}
          style={styles.newMessageButton}
          accessibilityRole="button"
        >
          <Ionicons name="create-outline" size={22} color="#fff" />
        </Pressable>
      </View>

      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search messages..."
          placeholderTextColor="#666"
          value={query}
          onChangeText={setQuery}
        />
      </View>

      <FlatList
        data={filteredConversations}
        renderItem={renderConversation}
        keyExtractor={(item) => item.key}
        style={styles.messagesList}
        contentContainerStyle={{ paddingBottom: 40 + insets.bottom }}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateTitle}>No conversations yet</Text>
            <Text style={styles.emptyStateSubtitle}>
              Follow members to start a chat with them here.
            </Text>
          </View>
        }
        keyboardShouldPersistTaps="handled"
      />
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
  newMessageButton: {
    padding: 8,
    borderRadius: 16,
  },
  searchContainer: {
    padding: 16,
    backgroundColor: "white",
  },
  searchInput: {
    backgroundColor: "#f0f0f0",
    padding: 12,
    borderRadius: 8,
    color: "#333",
  },
  messagesList: {
    flex: 1,
  },
  messageItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  avatarContainer: {
    position: "relative",
    marginRight: 12,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  onlineIndicator: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    backgroundColor: "#4CAF50",
    borderRadius: 6,
    borderWidth: 2,
    borderColor: "white",
  },
  messageContent: {
    flex: 1,
  },
  userName: {
    fontWeight: "bold",
    color: "#333",
    marginBottom: 4,
  },
  lastMessage: {
    color: "#666",
  },
  messageMeta: {
    alignItems: "flex-end",
  },
  timestamp: {
    color: "#999",
    fontSize: 12,
    marginBottom: 4,
  },
  unreadBadge: {
    backgroundColor: "#ff70a3",
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  unreadText: {
    color: "white",
    fontSize: 12,
    fontWeight: "bold",
  },
  emptyState: {
    padding: 40,
    alignItems: "center",
  },
  emptyStateTitle: {
    fontWeight: "bold",
    fontSize: 18,
    color: "#333",
    marginBottom: 8,
  },
  emptyStateSubtitle: {
    color: "#666",
    textAlign: "center",
  },
});
