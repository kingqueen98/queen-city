import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { supabase, hasSupabaseConfig } from "../lib/supabase";

export interface PostComment {
  id: string;
  userId: string;
  userName: string;
  text: string;
  createdAt: string;
}

export interface Post {
  id: string;
  userId: string;
  user: {
    name: string;
    avatar: string;
  };
  content: string;
  image?: string;
  video?: string;
  likes: number;
  likedByCurrentUser: boolean;
  comments: PostComment[];
  timestamp: string;
}

interface PostsContextShape {
  posts: Post[];
  addPost: (
    post: Omit<
      Post,
      "id" | "likes" | "likedByCurrentUser" | "comments" | "timestamp"
    >
  ) => void;
  toggleLike: (postId: string) => void;
  addComment: (
    postId: string,
    input: { userId: string; userName: string; text: string }
  ) => void;
  refreshFromSupabase: () => Promise<void>;
}

const PostsContext = createContext<PostsContextShape | undefined>(undefined);
const SUPABASE_ENABLED = hasSupabaseConfig;

type SupabasePostRow = {
  id: string;
  user_id: string | null;
  user_name: string | null;
  user_avatar: string | null;
  content: string | null;
  image_url?: string | null;
  video_url?: string | null;
  likes?: number | null;
  liked_by_current_user?: boolean | null;
  comments?: unknown;
  timestamp?: string | null;
  created_at?: string | null;
};

function coerceDate(
  value: string | Date | null | undefined
): Date | null {
  if (!value) {
    return null;
  }
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatPostTimestamp(
  value: string | Date | null | undefined
): string {
  const date = coerceDate(value);
  if (!date) {
    return "Just now";
  }

  return date.toLocaleString([], {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function nowIso(): string {
  return new Date().toISOString();
}

function createPostId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  // fallback for older runtimes
  const random = () =>
    Math.floor((1 + Math.random()) * 0x10000)
      .toString(16)
      .slice(1);

  return `${random()}${random()}-${random()}-${random()}-${random()}-${random()}${random()}${random()}`;
}


function normaliseComments(input: unknown, postId: string): PostComment[] {
  if (!Array.isArray(input)) {
    return [];
  }

  return input
    .map((raw, index) => {
      if (!raw || typeof raw !== "object") {
        return null;
      }

      const value = raw as Partial<PostComment> & Record<string, unknown>;

      return {
        id:
          typeof value.id === "string"
            ? value.id
            : `${postId}-comment-${index}`,
        userId:
          typeof value.userId === "string"
            ? value.userId
            : (value.user_id as string | undefined) ?? "member",
        userName:
          typeof value.userName === "string"
            ? value.userName
            : (value.user_name as string | undefined) ?? "Community member",
        text: typeof value.text === "string" ? value.text : "",
        createdAt:
          typeof value.createdAt === "string"
            ? value.createdAt
            : new Date().toISOString(),
      };
    })
    .filter((comment): comment is PostComment => Boolean(comment));
}

function mapFromSupabase(row: SupabasePostRow): Post {
  const comments = normaliseComments(row.comments, row.id);

  const createdAtDate =
    coerceDate(row.created_at) ?? coerceDate(row.timestamp);
  const timestamp = formatPostTimestamp(createdAtDate);

  return {
    id: row.id,
    userId: row.user_id ?? "member",
    user: {
      name: row.user_name ?? "Community member",
      avatar:
        row.user_avatar ??
        "https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=200&q=80",
    },
    content: row.content ?? "",
    image: row.image_url ?? undefined,
    video: row.video_url ?? undefined,
    likes: typeof row.likes === "number" ? row.likes : 0,
    likedByCurrentUser: Boolean(row.liked_by_current_user),
    comments,
    timestamp,
  };
}

export function PostsProvider({ children }: { children: ReactNode }) {
  const [posts, setPosts] = useState<Post[]>(SUPABASE_ENABLED ? [] : INITIAL_POSTS);

  const refreshFromSupabase = useCallback(async () => {
    if (!supabase) {
      return;
    }

    try {
      const { data, error } = await supabase
        .from("posts")
        .select(
          "id,user_id,user_name,user_avatar,content,image_url,video_url,likes,liked_by_current_user,comments,timestamp,created_at"
        )
        .order("created_at", { ascending: false });

      if (error) {
        throw error;
      }

      if (!data) {
        return;
      }

      const mapped = data.map(mapFromSupabase);
      setPosts(mapped);
    } catch (error) {
      if (__DEV__) {
        console.warn("[Supabase] Failed to load posts", error);
      }
    }
  }, []);

  const addPost: PostsContextShape["addPost"] = useCallback(
    (newPost) => {
      const newId = createPostId();
      const createdAtIso = nowIso();
      const hydrated: Post = {
        id: newId,
        likes: 0,
        likedByCurrentUser: false,
        comments: [],
        timestamp: formatPostTimestamp(createdAtIso),
        ...newPost,
      };

      setPosts((current) => [hydrated, ...current]);

      if (supabase) {
        const payload = {
          id: hydrated.id,
          user_id: hydrated.userId,
          user_name: hydrated.user.name,
          user_avatar: hydrated.user.avatar,
          content: hydrated.content,
          image_url: hydrated.image ?? null,
          video_url: hydrated.video ?? null,
          likes: hydrated.likes,
          liked_by_current_user: hydrated.likedByCurrentUser,
          comments: hydrated.comments,
          timestamp: createdAtIso,
          created_at: createdAtIso,
        };

        void (async () => {
          const { error } = await supabase
            .from("posts")
            .upsert(payload, { onConflict: "id" });
          if (error) {
            if (__DEV__) {
              console.warn("[Supabase] Failed to persist post", error);
            }
          } else {
            await refreshFromSupabase();
          }
        })();
      }
    },
    [refreshFromSupabase]
  );

  useEffect(() => {
    if (!SUPABASE_ENABLED) {
      return;
    }

    void refreshFromSupabase();
  }, [refreshFromSupabase]);

  const toggleLike: PostsContextShape["toggleLike"] = useCallback((postId) => {
    setPosts((current) =>
      current.map((post) =>
        post.id === postId
          ? {
              ...post,
              likes: Math.max(
                post.likes + (post.likedByCurrentUser ? -1 : 1),
                0
              ),
              likedByCurrentUser: !post.likedByCurrentUser,
            }
          : post
      )
    );

    if (supabase) {
      const target = posts.find((post) => post.id === postId);
      if (target) {
        const nextLikes = Math.max(
          target.likes + (target.likedByCurrentUser ? -1 : 1),
          0
        );
        const nextLiked = !target.likedByCurrentUser;

        void (async () => {
          const { error } = await supabase
            .from("posts")
            .update({
              likes: nextLikes,
              liked_by_current_user: nextLiked,
            })
            .eq("id", postId);
          if (error && __DEV__) {
            console.warn("[Supabase] Failed to update likes", error);
          }
        })();
      }
    }
  }, [posts]);

  const addComment: PostsContextShape["addComment"] = useCallback(
    (postId, { userId, userName, text }) => {
      if (!text.trim()) {
        return;
      }

      const comment: PostComment = {
        id: `${postId}-comment-${Date.now()}`,
        userId,
        userName,
        text,
        createdAt: new Date().toISOString(),
      };

      setPosts((current) =>
        current.map((post) =>
          post.id === postId
            ? {
                ...post,
                comments: [comment, ...post.comments],
              }
            : post
        )
      );

      if (supabase) {
        const existingComments =
          posts.find((post) => post.id === postId)?.comments ?? [];

        void (async () => {
          const { error } = await supabase
            .from("posts")
            .update({
              comments: [comment, ...existingComments],
            })
            .eq("id", postId);
          if (error && __DEV__) {
            console.warn("[Supabase] Failed to persist comment", error);
          }
        })();
      }
    },
    [posts]
  );

  const value = useMemo(
    () => ({
      posts,
      addPost,
      toggleLike,
      addComment,
      refreshFromSupabase,
    }),
    [posts, addPost, toggleLike, addComment, refreshFromSupabase]
  );

  return (
    <PostsContext.Provider value={value}>{children}</PostsContext.Provider>
  );
}

export function usePosts() {
  const context = useContext(PostsContext);
  if (!context) {
    throw new Error("usePosts must be used within a PostsProvider");
  }
  return context;
}
