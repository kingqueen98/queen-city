import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Session } from "@supabase/supabase-js";
import * as Linking from "expo-linking";

import { supabase } from "../lib/supabase";

export interface UserProfile {
  id: string;
  name: string;
  username: string;
  avatar?: string;
  bio?: string;
}

type ProfileRow = {
  id: string;
  username?: string | null;
  display_name?: string | null;
  avatar_url?: string | null;
  bio?: string | null;
};

type SignInPayload = { username: string; password: string };

type SignInResult =
  | { success: true; nextStep: "profile" | "home" }
  | { success: false; message?: string };

type ProfileResult = { success: boolean; message?: string };
type InviteRequestResult = { success: boolean; email?: string; message?: string };

interface AuthContextShape {
  isAuthenticated: boolean;
  isLoading: boolean;
  needsPasswordSetup: boolean;
  needsProfileSetup: boolean;
  user: UserProfile | null;
  currentUserId: string | null;
  signIn: (payload: SignInPayload) => Promise<SignInResult>;
  completePasswordSetup: (
    password: string
  ) => Promise<{ success: true; nextStep: "home" } | SignInResult>;
  completeProfileSetup: (
    profile: Omit<UserProfile, "id">
  ) => Promise<ProfileResult>;
  updateProfile: (profile: Omit<UserProfile, "id">) => Promise<ProfileResult>;
  followers: string[];
  following: string[];
  isFollowing: (targetId: string) => boolean;
  toggleFollow: (targetId: string) => Promise<{ success: boolean; message?: string }>;
  getFollowerCount: (userId: string) => number;
  getFollowingCount: (userId: string) => number;
  getProfileById: (userId: string) => UserProfile | undefined;
  logout: () => Promise<void>;
  requestInviteEmail: (code: string) => Promise<InviteRequestResult>;
}

const AuthContext = createContext<AuthContextShape | undefined>(undefined);

function mapProfileRow(row: ProfileRow | null): UserProfile | null {
  if (!row) {
    return null;
  }

  return {
    id: row.id,
    name: row.display_name ?? "",
    username: row.username ?? "",
    avatar: row.avatar_url ?? undefined,
    bio: row.bio ?? undefined,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [followers, setFollowers] = useState<string[]>([]);
  const [following, setFollowing] = useState<string[]>([]);

  const loadFollowData = useCallback(async (userId: string) => {
    if (!supabase) {
      setFollowers([]);
      setFollowing([]);
      return;
    }

    const [{ data: followerRows, error: followerError }, { data: followingRows, error: followingError }] =
      await Promise.all([
        supabase
          .from("followers")
          .select("follower_id")
          .eq("followee_id", userId),
        supabase
          .from("followers")
          .select("followee_id")
          .eq("follower_id", userId),
      ]);

    if (followerError && __DEV__) {
      console.warn("[Supabase] Failed to load followers", followerError);
    }

    if (followingError && __DEV__) {
      console.warn("[Supabase] Failed to load following", followingError);
    }

    setFollowers(followerRows?.map((row) => row.follower_id) ?? []);
    setFollowing(followingRows?.map((row) => row.followee_id) ?? []);
  }, []);

  const loadProfile = useCallback(async (userId: string) => {
    if (!supabase) {
      setProfile(null);
      setProfileLoaded(true);
      return null;
    }

    const { data, error } = await supabase
      .from("profiles")
      .select("id, username, display_name, avatar_url, bio")
      .eq("id", userId)
      .maybeSingle();

    if (error && error.code !== "PGRST116") {
      if (__DEV__) {
        console.warn("[Supabase] Failed to load profile", error);
      }
    }

    const mapped = mapProfileRow(data);
    setProfile(mapped);
    setProfileLoaded(true);
    await loadFollowData(userId);
    return mapped;
  }, [loadFollowData]);

  useEffect(() => {
    if (!supabase) {
      setSession(null);
      setProfile(null);
      setProfileLoaded(true);
      setIsLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      const nextSession = data.session ?? null;
      setSession(nextSession);
      if (nextSession?.user) {
        void loadProfile(nextSession.user.id);
      } else {
        setProfile(null);
        setProfileLoaded(true);
        setFollowers([]);
        setFollowing([]);
      }
      setIsLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        setSession(nextSession ?? null);
        if (nextSession?.user) {
          setProfileLoaded(false);
          void loadProfile(nextSession.user.id);
        } else {
          setProfile(null);
          setProfileLoaded(true);
          setFollowers([]);
          setFollowing([]);
        }
      }
    );

    return () => {
      listener.subscription.unsubscribe();
    };
  }, [loadProfile]);

  const currentUserId = session?.user?.id ?? null;
  const isAuthenticated = Boolean(currentUserId);
  const needsProfileSetup =
    isAuthenticated && profileLoaded && (!profile || !profile.name);
  const hasStoredPassword = Boolean(session?.user?.user_metadata?.has_password);
  const needsPasswordSetup = isAuthenticated && !!session?.user && !hasStoredPassword;

  const signIn = useCallback<AuthContextShape["signIn"]>(
    async ({ username, password }) => {
      if (!supabase) {
        return {
          success: false,
          message: "Supabase is not configured. Add your project keys first.",
        };
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: username.trim(),
        password,
      });

      if (error || !data?.user) {
        return {
          success: false,
          message: error?.message ?? "Those credentials were not recognized.",
        };
      }

      setSession(data.session ?? null);
      setProfileLoaded(false);
      const loadedProfile = await loadProfile(data.user.id);

      return {
        success: true,
        nextStep: loadedProfile ? "home" : "profile",
      };
    },
    [loadProfile]
  );

  const requestInviteEmail = useCallback<
    AuthContextShape["requestInviteEmail"]
  >(async (code) => {
    if (!supabase) {
      return {
        success: false,
        message: "Supabase is not configured. Add your project keys first.",
      };
    }

    const trimmed = code.trim();
    if (!trimmed) {
      return {
        success: false,
        message: "Enter the invite code that was shared with you.",
      };
    }

    const normalised = trimmed.toUpperCase();

    const { data: email, error } = await supabase.rpc<string>(
      "redeem_invite_code",
      {
        code_input: normalised,
      }
    );

    if (error || !email) {
      if (__DEV__) {
        console.warn("[Supabase] Failed to redeem invite code", error);
      }
      const message =
        error?.message?.includes("redeem_invite_code")
          ? "Invite codes aren't configured yet. Ask an admin to set them up."
          : error?.message ?? "That invite code was not recognized.";
      return {
        success: false,
        message,
      };
    }

    const redirectTo = Linking.createURL("/");
    const { error: otpError } = await supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: true,
        emailRedirectTo: redirectTo,
      },
    });

    if (otpError) {
      if (__DEV__) {
        console.warn("[Supabase] Failed to send invite email", otpError);
      }
      return {
        success: false,
        message:
          otpError.message ??
          "We couldn't send that invite email. Try again or contact support.",
      };
    }

    return {
      success: true,
      email,
    };
  }, []);

  const persistProfile = useCallback(
    async (userId: string, payload: Omit<UserProfile, "id">) => {
      if (!supabase) {
        return {
          success: false,
          message: "Supabase is not configured.",
        };
      }

      const trimmedUsername = payload.username.trim();
      const normalizedUsername = trimmedUsername.startsWith("@")
        ? trimmedUsername
        : `@${trimmedUsername}`;

      const { error } = await supabase.from("profiles").upsert({
        id: userId,
        username: normalizedUsername,
        display_name: payload.name.trim(),
        avatar_url: payload.avatar?.trim() || null,
        bio: payload.bio?.trim() || null,
        updated_at: new Date().toISOString(),
      });

      if (error) {
        if (__DEV__) {
          console.warn("[Supabase] Failed to save profile", error);
        }
        return { success: false, message: error.message };
      }

      setProfile({
        id: userId,
        name: payload.name.trim(),
        username: normalizedUsername,
        avatar: payload.avatar?.trim() || undefined,
        bio: payload.bio?.trim() || undefined,
      });
      setProfileLoaded(true);
      return { success: true };
    },
    []
  );

  const completeProfileSetup: AuthContextShape["completeProfileSetup"] =
    useCallback(
      async (payload) => {
        if (!currentUserId) {
          return {
            success: false,
            message: "You need to be signed in to create a profile.",
          };
        }

        const result = await persistProfile(currentUserId, payload);
        if (result.success) {
          await loadProfile(currentUserId);
        }
        return result;
      },
      [currentUserId, loadProfile, persistProfile]
    );

  const updateProfile: AuthContextShape["updateProfile"] = useCallback(
    async (payload) => {
      if (!currentUserId) {
        return {
          success: false,
          message: "You need to be signed in to update your profile.",
        };
      }

      const result = await persistProfile(currentUserId, payload);
      if (result.success) {
        await loadProfile(currentUserId);
      }
      return result;
    },
    [currentUserId, loadProfile, persistProfile]
  );

  const toggleFollow: AuthContextShape["toggleFollow"] = useCallback(
    async (targetId) => {
      if (!supabase) {
        return {
          success: false,
          message: "Supabase is not configured.",
        };
      }

      if (!currentUserId) {
        return {
          success: false,
          message: "Sign in to follow people.",
        };
      }

      if (targetId === currentUserId) {
        return {
          success: false,
          message: "You can't follow yourself.",
        };
      }

      const alreadyFollowing = following.includes(targetId);

      if (alreadyFollowing) {
        const { error } = await supabase
          .from("followers")
          .delete()
          .eq("follower_id", currentUserId)
          .eq("followee_id", targetId);

        if (error) {
          if (__DEV__) {
            console.warn("[Supabase] Failed to unfollow member", error);
          }
          return { success: false, message: error.message };
        }

        setFollowing((prev) => prev.filter((id) => id !== targetId));
        if (targetId === profile?.id) {
          setFollowers((prev) => prev.filter((id) => id !== currentUserId));
        }
        return { success: true };
      }

      const { error } = await supabase.from("followers").insert({
        follower_id: currentUserId,
        followee_id: targetId,
      });

      if (error) {
        if (error.code === "23505") {
          // Already following – treat as success
          setFollowing((prev) =>
            prev.includes(targetId) ? prev : [...prev, targetId]
          );
          if (targetId === profile?.id) {
            setFollowers((prev) =>
              prev.includes(currentUserId) ? prev : [...prev, currentUserId]
            );
          }
          return { success: true };
        }

        if (__DEV__) {
          console.warn("[Supabase] Failed to follow member", error);
        }
        return { success: false, message: error.message };
      }

      setFollowing((prev) =>
        prev.includes(targetId) ? prev : [...prev, targetId]
      );
      if (targetId === profile?.id) {
        setFollowers((prev) =>
          prev.includes(currentUserId) ? prev : [...prev, currentUserId]
        );
      }

      return { success: true };
    },
    [currentUserId, following, profile?.id]
  );

  const completePasswordSetup: AuthContextShape["completePasswordSetup"] =
    useCallback(
      async (password) => {
        if (!supabase) {
          return {
            success: false,
            message:
              "Supabase is not configured. Add your project keys first.",
          };
        }

        if (!currentUserId) {
          return {
            success: false,
            message: "You need to be signed in to finish setup.",
          };
        }

        if (!password.trim()) {
          return {
            success: false,
            message: "Password cannot be empty.",
          };
        }

        const existingMetadata = (session?.user?.user_metadata ??
          {}) as Record<string, unknown>;

        const { error } = await supabase.auth.updateUser({
          password,
          data: { ...existingMetadata, has_password: true },
        });

        if (error) {
          if (__DEV__) {
            console.warn("[Supabase] Failed to set password", error);
          }
          return { success: false, message: error.message };
        }

        const { data: refreshed, error: refreshError } =
          await supabase.auth.getSession();
        if (!refreshError) {
          setSession(refreshed.session ?? null);
        }

        return {
          success: true,
          nextStep: needsProfileSetup ? "profile" : "home",
        };
      },
      [currentUserId, needsProfileSetup, session?.user?.user_metadata]
    );

  const logout = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setProfile(null);
    setProfileLoaded(false);
    setFollowers([]);
    setFollowing([]);
  }, []);

  const value = useMemo<AuthContextShape>(
    () => ({
      isAuthenticated,
      isLoading,
      needsPasswordSetup,
      needsProfileSetup,
      user: profile,
      currentUserId,
      signIn,
      completePasswordSetup,
      completeProfileSetup,
      updateProfile,
      requestInviteEmail,
      followers,
      following,
      isFollowing: (targetId: string) => following.includes(targetId),
      toggleFollow,
      getFollowerCount: (userId: string) =>
        userId === currentUserId ? followers.length : 0,
      getFollowingCount: (userId: string) =>
        userId === currentUserId ? following.length : 0,
      getProfileById: (userId) =>
        userId === profile?.id ? profile : undefined,
      logout,
    }),
    [
      completePasswordSetup,
      completeProfileSetup,
      currentUserId,
      isAuthenticated,
      isLoading,
      logout,
      needsPasswordSetup,
      needsProfileSetup,
      profile,
      signIn,
      requestInviteEmail,
      toggleFollow,
      updateProfile,
      followers,
      following,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
