import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Platform } from "react-native";
import * as FileSystem from "expo-file-system";
import { decode as decodeBase64 } from "base64-arraybuffer";

import { supabase } from "../lib/supabase";
import { useAuth } from "./AuthContext";

export interface SafePlace {
  id: string;
  categories: string[];
  name: string;
  description: string;
  location?: string;
  imageUrl?: string;
  createdBy: string;
  createdAt: string;
}

interface AddSafePlaceInput {
  name: string;
  description: string;
  categories: string[];
  location?: string;
  imageUri?: string;
  imageBase64?: string | null;
  imageMimeType?: string | null;
  imageFileName?: string | null;
}

interface SafePlacesContextShape {
  places: SafePlace[];
  addPlace: (input: AddSafePlaceInput) => Promise<void>;
  refreshPlaces: () => Promise<void>;
}

const SafePlacesContext = createContext<SafePlacesContextShape | undefined>(
  undefined
);

const SUPABASE_ENABLED = Boolean(supabase);

let safePlacesSupportsCategories = true;

interface UploadImageSource {
  uri?: string;
  base64?: string | null;
  mimeType?: string | null;
  fileName?: string | null;
}

function normalizeExtension(rawExtension?: string | null): string {
  if (!rawExtension) {
    return "jpg";
  }
  const lower = rawExtension.toLowerCase();
  if (lower === "jpeg") {
    return "jpg";
  }
  return lower;
}

function contentTypeForExtension(extension: string): string {
  switch (extension) {
    case "png":
      return "image/png";
    case "webp":
      return "image/webp";
    case "heic":
    case "heif":
      return "image/heic";
    case "jpg":
    case "jpeg":
    default:
      return "image/jpeg";
  }
}

async function uploadImage(source: UploadImageSource): Promise<string> {
  const trimmedUri = source.uri?.trim();

  if (!supabase) {
    if (trimmedUri) {
      return trimmedUri;
    }
    throw new Error("Supabase is not configured. Provide a hosted image URL instead.");
  }

  const path = `report-images/${Date.now()}-${Math.random()
    .toString(36)
    .slice(2)}`;
  let extension = normalizeExtension(
    source.mimeType?.split("/").pop() ??
      source.fileName?.split(".").pop() ??
      (trimmedUri?.split("?")[0]?.match(/\.([a-zA-Z0-9]+)$/)?.[1] ?? null)
  );
  let contentType = source.mimeType ?? contentTypeForExtension(extension);
  let payload: Blob | ArrayBuffer;

  if (source.base64) {
    payload = decodeBase64(source.base64);
  } else if (Platform.OS === "web") {
    if (!trimmedUri) {
      throw new Error("No image URI available to upload.");
    }
    const response = await fetch(trimmedUri);
    const blob = await response.blob();
    payload = blob;

    if (blob.type) {
      const derivedExtension = blob.type.split("/").pop();
      if (derivedExtension) {
        extension = normalizeExtension(derivedExtension);
        contentType = blob.type;
      }
    }
  } else {
    if (!trimmedUri) {
      throw new Error("No image URI available to upload.");
    }

    const fileInfo = await FileSystem.getInfoAsync(trimmedUri);

    if (!fileInfo.exists) {
      throw new Error(
        "We couldn't read the selected image. Please choose a different photo."
      );
    }

    const base64 = await FileSystem.readAsStringAsync(trimmedUri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    payload = decodeBase64(base64);
  }

  const fullPath = `${path}.${extension}`;

  const { error } = await supabase.storage
    .from("report-images")
    .upload(fullPath, payload, {
      contentType,
      upsert: true,
    });

  if (error) {
    throw error;
  }

  const { data } = supabase.storage
    .from("report-images")
    .getPublicUrl(fullPath);

  return data.publicUrl;
}

export function SafePlacesProvider({ children }: { children: ReactNode }) {
  const { currentUserId } = useAuth();
  const [places, setPlaces] = useState<SafePlace[]>(
    SUPABASE_ENABLED ? [] : LOCAL_SAMPLE_PLACES
  );

  const refreshPlaces = useCallback(async () => {
    if (!supabase) {
      return;
    }

    const selectColumns = safePlacesSupportsCategories
      ? "id, name, description, location, categories, image_url, created_by, created_at"
      : "id, name, description, location, image_url, created_by, created_at";

    const { data, error } = await supabase
      .from("safe_places")
      .select(selectColumns)
      .order("created_at", { ascending: false });

    if (error) {
      if (
        safePlacesSupportsCategories &&
        (error.code === "42703" ||
          error.message?.includes("categories"))
      ) {
        safePlacesSupportsCategories = false;
        if (__DEV__) {
          console.warn(
            "[Supabase] safe_places.categories missing; skipping categories until the column exists."
          );
        }
        await refreshPlaces();
        return;
      }
      if (__DEV__) {
        console.warn("[Supabase] Failed to load safe places", error);
      }
      return;
    }

    const mapped: SafePlace[] =
      data?.map((row) => ({
        id: row.id,
        name: row.name,
        description: row.description ?? "",
        categories:
          safePlacesSupportsCategories && "categories" in row
            ? Array.isArray(
                (row as { categories?: unknown }).categories
              )
              ? ((row as { categories?: unknown }).categories as string[])
              : []
            : [],
        location: row.location ?? undefined,
        imageUrl: row.image_url ?? undefined,
        createdBy: row.created_by ?? "unknown",
        createdAt: row.created_at ?? new Date().toISOString(),
      })) ?? [];

    setPlaces(mapped);
  }, []);

  useEffect(() => {
    if (!SUPABASE_ENABLED) {
      return;
    }
    if (!currentUserId) {
      setPlaces([]);
      return;
    }
    void refreshPlaces();
  }, [currentUserId, refreshPlaces]);

  const addPlace: SafePlacesContextShape["addPlace"] = useCallback(
    async (input) => {
      let finalImageUrl: string | undefined;
      const rawUri = input.imageUri?.trim();

      if (rawUri && rawUri.startsWith("http")) {
        finalImageUrl = rawUri;
      } else if (rawUri || input.imageBase64) {
        finalImageUrl = await uploadImage({
          uri: rawUri,
          base64: input.imageBase64 ?? null,
          mimeType: input.imageMimeType ?? null,
          fileName: input.imageFileName ?? null,
        });
      } else {
        finalImageUrl = undefined;
      }

      const hydrated: SafePlace = {
        id: `local-place-${Date.now()}`,
        name: input.name,
        description: input.description,
        categories: input.categories,
        location: input.location?.trim() || undefined,
        imageUrl: finalImageUrl,
        createdBy: currentUserId ?? "unknown",
        createdAt: new Date().toISOString(),
      };

      setPlaces((current) => [hydrated, ...current]);

      if (supabase) {
        if (!currentUserId) {
          throw new Error("You need to be signed in to add a place.");
        }

        const payload: Record<string, unknown> = {
          name: hydrated.name,
          description: hydrated.description,
          location: hydrated.location ?? null,
          image_url: finalImageUrl ?? null,
          created_by: currentUserId,
        };

        if (safePlacesSupportsCategories) {
          payload.categories = hydrated.categories;
        }

        const { error } = await supabase
          .from("safe_places")
          .insert(payload);

        if (error) {
          if (
            safePlacesSupportsCategories &&
            (error.code === "42703" ||
              error.message?.includes("categories"))
          ) {
            safePlacesSupportsCategories = false;
            if (__DEV__) {
              console.warn(
                "[Supabase] safe_places.categories missing during insert; retried without categories."
              );
            }
            const { error: fallbackError } = await supabase
              .from("safe_places")
              .insert({
                name: hydrated.name,
                description: hydrated.description,
                location: hydrated.location ?? null,
                image_url: finalImageUrl ?? null,
                created_by: currentUserId,
              });
            if (fallbackError && __DEV__) {
              console.warn(
                "[Supabase] Fallback insert without categories failed",
                fallbackError
              );
            }
            await refreshPlaces();
            return;
          }
          if (__DEV__) {
            console.warn("[Supabase] Failed to save place", error);
          }
          return;
        }

        await refreshPlaces();
      }
    },
    [currentUserId, refreshPlaces]
  );

  const value = useMemo(
    () => ({
      places,
      addPlace,
      refreshPlaces,
    }),
    [addPlace, places, refreshPlaces]
  );

  return (
    <SafePlacesContext.Provider value={value}>
      {children}
    </SafePlacesContext.Provider>
  );
}

export function useSafePlaces() {
  const context = useContext(SafePlacesContext);
  if (!context) {
    throw new Error("useSafePlaces must be used within a SafePlacesProvider");
  }
  return context;
}



