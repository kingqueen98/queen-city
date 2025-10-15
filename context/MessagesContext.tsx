import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { useAuth } from "./AuthContext";
import { supabase } from "../lib/supabase";
import { Conversation, Message } from "../data/conversations";

interface EnsureConversationUser {
  id: string;
  name: string;
  avatar?: string;
}

type ProfileRow = {
  id: string;
  display_name?: string | null;
  username?: string | null;
  avatar_url?: string | null;
};

interface MessagesContextShape {
  conversations: Conversation[];
  getConversationById: (id: string) => Conversation | undefined;
  getConversationByUserId: (userId: string) => Conversation | undefined;
  ensureConversation: (user: EnsureConversationUser) => Promise<Conversation | null>;
  loadMessages: (conversationId: string) => Promise<void>;
  getMessages: (conversationId: string) => Message[];
  sendMessage: (
    conversationId: string,
    recipientId: string,
    text: string
  ) => Promise<void>;
  markConversationRead: (conversationId: string) => Promise<void>;
}

const MessagesContext = createContext<MessagesContextShape | undefined>(
  undefined
);

const FALLBACK_AVATAR =
  "https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=200&q=80";

function formatDateTime(input: string | null): string {
  if (!input) {
    return "";
  }
  const date = new Date(input);
  return date.toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function MessagesProvider({ children }: { children: ReactNode }) {
  const { currentUserId } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messagesByConversation, setMessagesByConversation] = useState<
    Record<string, Message[]>
  >({});

  const getConversationById = useCallback(
    (id: string) => conversations.find((conversation) => conversation.id === id),
    [conversations]
  );

  const getConversationByUserId = useCallback(
    (userId: string) =>
      conversations.find((conversation) => conversation.user.id === userId),
    [conversations]
  );

  const loadConversations = useCallback(async () => {
    if (!supabase || !currentUserId) {
      setConversations([]);
      return [];
    }

    const { data, error } = await supabase
      .from("conversations")
      .select(
        "id, participant_a, participant_b, last_message, last_message_at, created_at"
      )
      .or(`participant_a.eq.${currentUserId},participant_b.eq.${currentUserId}`)
      .order("last_message_at", { ascending: false, nullsLast: true });

    if (error) {
      if (__DEV__) {
        console.warn("[Supabase] Failed to load conversations", error);
      }
      setConversations([]);
      return [];
    }

    const partnerIds = Array.from(
      new Set(
        (data ?? []).map((row) =>
          row.participant_a === currentUserId
            ? row.participant_b
            : row.participant_a
        )
      )
    ).filter(Boolean);

    let profileMap = new Map<string, ProfileRow>();
    if (partnerIds.length) {
      const { data: profiles, error: profileError } = await supabase
        .from("profiles")
        .select<ProfileRow>("id, display_name, username, avatar_url")
        .in("id", partnerIds);

      if (profileError && __DEV__) {
        console.warn("[Supabase] Failed to load member profiles", profileError);
      } else {
        profileMap = new Map(
          (profiles ?? []).map((profile) => [profile.id, profile])
        );
      }
    }

    const mapped: Conversation[] = (data ?? []).map((row) => {
      const partnerId =
        row.participant_a === currentUserId
          ? row.participant_b
          : row.participant_a;
      const partnerProfile = profileMap.get(partnerId);
      const partnerName =
        partnerProfile?.display_name ??
        partnerProfile?.username ??
        "Queen City Member";
      const partnerAvatar = partnerProfile?.avatar_url ?? FALLBACK_AVATAR;

      return {
        id: row.id,
        user: {
          id: partnerId,
          name: partnerName,
          avatar: partnerAvatar,
          online: false,
        },
        lastMessage: row.last_message ?? "Say hi 👋",
        timestamp: formatDateTime(row.last_message_at ?? row.created_at),
        unread: 0,
        messages: [],
      };
    });

    setConversations(mapped);
    return mapped;
  }, [currentUserId]);

  const loadMessages = useCallback(
    async (conversationId: string) => {
      if (!supabase || !currentUserId) {
        setMessagesByConversation((prev) => ({
          ...prev,
          [conversationId]: prev[conversationId] ?? [],
        }));
        return;
      }

      const { data, error } = await supabase
        .from("messages")
        .select(
          "id, conversation_id, sender_id, recipient_id, body, created_at, read_at"
        )
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: false });

      if (error) {
        if (__DEV__) {
          console.warn("[Supabase] Failed to load messages", error);
        }
        return;
      }

      const mapped: Message[] =
        data?.map((row) => ({
          id: row.id,
          text: row.body,
          fromCurrentUser: row.sender_id === currentUserId,
          sentAt: formatDateTime(row.created_at),
        })) ?? [];

      const unreadCount =
        data?.filter(
          (row) => row.recipient_id === currentUserId && !row.read_at
        ).length ?? 0;

      setMessagesByConversation((prev) => ({
        ...prev,
        [conversationId]: mapped,
      }));

      setConversations((prev) =>
        prev.map((conversation) =>
          conversation.id === conversationId
            ? {
                ...conversation,
                unread: unreadCount,
                messages: mapped,
                lastMessage: mapped[0]?.text ?? conversation.lastMessage,
                timestamp: mapped[0]?.sentAt ?? conversation.timestamp,
              }
            : conversation
        )
      );
    },
    [currentUserId]
  );

  useEffect(() => {
    if (!currentUserId) {
      setConversations([]);
      setMessagesByConversation({});
      return;
    }

    void loadConversations();
  }, [currentUserId, loadConversations]);

  const ensureConversation: MessagesContextShape["ensureConversation"] =
    useCallback(
      async (user) => {
        if (!currentUserId) {
          return null;
        }

        const existing = conversations.find(
          (conversation) => conversation.user.id === user.id
        );
        if (existing) {
          return existing;
        }

        if (!supabase) {
          const conversation: Conversation = {
            id: `local-${user.id}`,
            user: {
              id: user.id,
              name: user.name,
              avatar: user.avatar ?? FALLBACK_AVATAR,
              online: false,
            },
            lastMessage: "Say hi 👋",
            timestamp: "",
            unread: 0,
            messages: [],
          };
          setConversations((current) => [conversation, ...current]);
          return conversation;
        }

        const participants = [currentUserId, user.id].sort();

        let conversationRow:
          | {
              id: string;
              participant_a: string;
              participant_b: string;
              last_message: string | null;
              last_message_at: string | null;
              created_at: string;
            }
          | null = null;

        const insertAttempt = await supabase
          .from("conversations")
          .insert({
            participant_a: participants[0],
            participant_b: participants[1],
          })
          .select(
            "id, participant_a, participant_b, last_message, last_message_at, created_at"
          )
          .single();

        if (insertAttempt.error) {
          if (insertAttempt.error.code === "23505") {
            const existingRow = await supabase
              .from("conversations")
              .select(
                "id, participant_a, participant_b, last_message, last_message_at, created_at"
              )
              .eq("participant_a", participants[0])
              .eq("participant_b", participants[1])
              .maybeSingle();
            conversationRow = existingRow.data ?? null;
          } else {
            if (__DEV__) {
              console.warn("[Supabase] Failed to create conversation", insertAttempt.error);
            }
            return null;
          }
        } else {
          conversationRow = insertAttempt.data;
        }

        const updated = await loadConversations();

        return (
          updated.find((conversation) => conversation.user.id === user.id) ?? {
            id: conversationRow?.id ?? `local-${user.id}`,
            user: {
              id: user.id,
              name: user.name,
              avatar: user.avatar ?? FALLBACK_AVATAR,
              online: false,
            },
            lastMessage: conversationRow?.last_message ?? "Say hi 👋",
            timestamp: formatDateTime(conversationRow?.last_message_at ?? null),
            unread: 0,
            messages: [],
          }
        );
      },
      [conversations, currentUserId, loadConversations]
    );

  const sendMessage = useCallback(
    async (conversationId: string, recipientId: string, text: string) => {
      if (!supabase || !currentUserId || !text.trim()) {
        return;
      }

      const { error } = await supabase.from("messages").insert({
        conversation_id: conversationId,
        sender_id: currentUserId,
        recipient_id: recipientId,
        body: text.trim(),
      });

      if (error) {
        if (__DEV__) {
          console.warn("[Supabase] Failed to send message", error);
        }
        return;
      }

      await Promise.all([loadMessages(conversationId), loadConversations()]);
    },
    [currentUserId, loadConversations, loadMessages]
  );

  const markConversationRead = useCallback(
    async (conversationId: string) => {
      if (!supabase || !currentUserId) {
        return;
      }

      await supabase
        .from("messages")
        .update({ read_at: new Date().toISOString() })
        .eq("conversation_id", conversationId)
        .eq("recipient_id", currentUserId)
        .is("read_at", null);

      await loadMessages(conversationId);
    },
    [currentUserId, loadMessages]
  );

  const getMessages = useCallback(
    (conversationId: string) => messagesByConversation[conversationId] ?? [],
    [messagesByConversation]
  );

  const value = useMemo(
    () => ({
      conversations,
      getConversationById,
      getConversationByUserId,
      ensureConversation,
      loadMessages,
      getMessages,
      sendMessage,
      markConversationRead,
    }),
    [
      conversations,
      ensureConversation,
      getConversationById,
      getConversationByUserId,
      getMessages,
      loadMessages,
      markConversationRead,
      sendMessage,
    ]
  );

  return (
    <MessagesContext.Provider value={value}>
      {children}
    </MessagesContext.Provider>
  );
}

export function useMessages() {
  const context = useContext(MessagesContext);
  if (!context) {
    throw new Error("useMessages must be used within a MessagesProvider");
  }
  return context;
}
