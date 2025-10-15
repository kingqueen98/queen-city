import { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ScrollView,
  Image,
  Alert,
} from "react-native";
import { Redirect, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";

import { useAuth } from "../context/AuthContext";
import { useReports } from "../context/ReportsContext";

const REPORT_CATEGORY_OPTIONS = [
  "Dating app",
  "Social media",
  "Catfishing",
  "Harassment",
  "Violence",
  "Financial scam",
  "Stalking",
  "Other",
];

export default function ReportsScreen() {
  const {
    isAuthenticated,
    needsPasswordSetup,
    needsProfileSetup,
    user,
  } = useAuth();
  const { reports, addReport, refreshReports } = useReports();
  const insets = useSafeAreaInsets();

  const [name, setName] = useState("");
  const [imageUri, setImageUri] = useState("");
  const [imageData, setImageData] = useState<{
    base64?: string | null;
    mimeType?: string | null;
    fileName?: string | null;
  } | null>(null);
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [customCategoryText, setCustomCategoryText] = useState("");

  useEffect(() => {
    void refreshReports();
  }, [refreshReports]);

  if (!isAuthenticated) {
    return <Redirect href="/login" />;
  }

  if (needsPasswordSetup) {
    return <Redirect href="/setup/password" />;
  }

  if (needsProfileSetup || !user) {
    return <Redirect href="/setup/profile" />;
  }

  const pickImage = async () => {
    const { status } =
      await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== ImagePicker.PermissionStatus.GRANTED) {
      Alert.alert(
        "Permission needed",
        "Allow photo access to attach an image."
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [4, 5],
      quality: 0.8,
      base64: true,
    });

    if (result.canceled || !result.assets?.length) {
      return;
    }

    const asset = result.assets[0];
    setImageUri(asset.uri);
    setImageData({
      base64: asset.base64 ?? null,
      mimeType:
        "mimeType" in asset && asset.mimeType
          ? asset.mimeType
          : asset.type === "image"
          ? "image/jpeg"
          : null,
      fileName: "fileName" in asset ? asset.fileName ?? null : null,
    });
  };

  const handleSubmit = async () => {
    if (!name.trim() || !description.trim()) {
      Alert.alert("Missing details", "Add a name and a description.");
      return;
    }

    const customCategories = customCategoryText
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);
    const finalCategories = Array.from(
      new Set([...selectedCategories, ...customCategories])
    );

    setIsSubmitting(true);
    try {
      await addReport({
        name: name.trim(),
        description: description.trim(),
        categories: finalCategories,
        imageUri: imageUri.trim() || undefined,
        imageBase64: imageData?.base64 ?? null,
        imageMimeType: imageData?.mimeType ?? null,
        imageFileName: imageData?.fileName ?? null,
      });
      setName("");
      setImageUri("");
      setImageData(null);
      setDescription("");
      setSelectedCategories([]);
      setCustomCategoryText("");
      Alert.alert("Report saved", "Thanks for warning the community.");
    } catch {
      Alert.alert("Try again", "We couldn't save that report right now.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[
        styles.scrollContent,
        { paddingBottom: 40 + Math.max(insets.bottom, 16) },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}></Text>
        </Pressable>
        <Text style={styles.headerTitle}>Warnings</Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Share a warning</Text>
        <Text style={styles.cardSubtitle}>
          Add the name they go by, a photo if you have one, and what to watch
          out for. Only members can see this.
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Name or alias"
          placeholderTextColor="#666"
          value={name}
          onChangeText={setName}
        />
        <Pressable onPress={pickImage} style={styles.imagePicker}>
          <Text style={styles.imagePickerText}>
            {imageUri ? "Replace photo" : "Pick a photo (optional)"}
          </Text>
          {imageUri ? (
            <Text style={styles.imagePickerHint}>
              {imageUri.startsWith("http")
                ? "Using external URL"
                : "Image ready to upload"}
            </Text>
          ) : (
            <Text style={styles.imagePickerHint}>
              Choose from your library or paste a link below.
            </Text>
          )}
        </Pressable>

        <TextInput
          style={styles.input}
          placeholder="Image URL (optional)"
          placeholderTextColor="#666"
          value={imageUri}
          onChangeText={setImageUri}
          autoCapitalize="none"
        />
        {imageUri ? (
          <Image source={{ uri: imageUri }} style={styles.previewImage} />
        ) : null}
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Their MO or what happened"
          placeholderTextColor="#666"
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={4}
        />
        <View style={styles.categorySection}>
          <Text style={styles.categoryLabel}>Categories</Text>
          <Text style={styles.categoryHint}>
            Pick everything that applies or add your own tags.
          </Text>
          <View style={styles.categoryOptions}>
            {REPORT_CATEGORY_OPTIONS.map((option) => {
              const isSelected = selectedCategories.includes(option);
              return (
                <Pressable
                  key={option}
                  onPress={() => {
                    setSelectedCategories((current) =>
                      current.includes(option)
                        ? current.filter((value) => value !== option)
                        : [...current, option]
                    );
                  }}
                  style={[
                    styles.categoryChip,
                    isSelected && styles.categoryChipSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.categoryChipText,
                      isSelected && styles.categoryChipTextSelected,
                    ]}
                  >
                    {option}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <TextInput
            style={[styles.input, styles.categoryInput]}
            placeholder="Add custom categories (comma separated)"
            placeholderTextColor="#666"
            value={customCategoryText}
            onChangeText={setCustomCategoryText}
          />
        </View>

        <Pressable
          onPress={handleSubmit}
          style={[styles.submitButton, isSubmitting && styles.submitDisabled]}
          disabled={isSubmitting}
        >
          <Text style={styles.submitButtonText}>
            {isSubmitting ? "Saving..." : "Post warning"}
          </Text>
        </Pressable>
      </View>

      <View style={styles.listHeader}>
        <Text style={styles.listTitle}>Recent warnings</Text>
        <Text style={styles.listSubtitle}>
          The newest reports from members of Queen City.
        </Text>
      </View>

      {reports.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>No warnings yet</Text>
          <Text style={styles.emptySubtitle}>
            Add the first report to help the community stay safe.
          </Text>
        </View>
      ) : (
        reports.map((report) => (
          <View key={report.id} style={styles.reportCard}>
            <View style={styles.reportHeader}>
              <Text style={styles.reportName}>{report.name}</Text>
              <Text style={styles.reportDate}>
                {new Date(report.createdAt).toLocaleDateString()}
              </Text>
            </View>
            {report.categories?.length ? (
              <View style={styles.badgeRow}>
                {report.categories.map((category, index) => (
                  <View
                    key={`${report.id}-${category}-${index}`}
                    style={styles.categoryBadge}
                  >
                    <Text style={styles.categoryBadgeText}>{category}</Text>
                  </View>
                ))}
              </View>
            ) : null}
            {report.imageUrl ? (
              <Image
                source={{ uri: report.imageUrl }}
                style={styles.reportImage}
              />
            ) : null}
            <Text style={styles.reportDescription}>{report.description}</Text>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff7ad",
  },
  scrollContent: {
    padding: 16,
    gap: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backButton: {
    padding: 8,
  },
  backText: {
    fontSize: 20,
    color: "#7b29df",
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: "#7b29df",
  },
  headerSpacer: {
    width: 24,
  },
  card: {
    backgroundColor: "white",
    borderRadius: 20,
    padding: 20,
    gap: 12,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#333",
  },
  cardSubtitle: {
    color: "#666",
  },
  input: {
    backgroundColor: "#f2ebff",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: "#333",
  },
  textArea: {
    minHeight: 120,
    textAlignVertical: "top",
  },
  categorySection: {
    marginTop: 12,
  },
  categoryLabel: {
    fontWeight: "700",
    color: "#333",
  },
  categoryHint: {
    color: "#666",
    fontSize: 12,
    marginTop: 4,
  },
  categoryOptions: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 8,
  },
  categoryChip: {
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: "#f2ebff",
    marginRight: 8,
    marginBottom: 8,
  },
  categoryChipSelected: {
    backgroundColor: "#7b29df",
  },
  categoryChipText: {
    color: "#7b29df",
    fontWeight: "600",
  },
  categoryChipTextSelected: {
    color: "white",
  },
  categoryInput: {
    marginTop: 8,
  },
  imagePicker: {
    backgroundColor: "#ede3ff",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 4,
  },
  imagePickerText: {
    color: "#7b29df",
    fontWeight: "600",
  },
  imagePickerHint: {
    color: "#666",
    fontSize: 12,
  },
  previewImage: {
    width: "100%",
    height: 200,
    borderRadius: 12,
    marginTop: 8,
    backgroundColor: "#e5d5ff",
  },
  submitButton: {
    backgroundColor: "#7b29df",
    paddingVertical: 12,
    borderRadius: 12,
  },
  submitDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: "white",
    textAlign: "center",
    fontWeight: "bold",
  },
  listHeader: {
    paddingHorizontal: 4,
  },
  listTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#333",
  },
  listSubtitle: {
    color: "#666",
  },
  emptyState: {
    backgroundColor: "white",
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 8,
    color: "#333",
  },
  emptySubtitle: {
    color: "#666",
    textAlign: "center",
  },
  reportCard: {
    backgroundColor: "white",
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 4,
  },
  categoryBadge: {
    backgroundColor: "#ede3ff",
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 16,
    marginRight: 8,
    marginBottom: 8,
  },
  categoryBadgeText: {
    color: "#7b29df",
    fontWeight: "600",
  },
  reportHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  reportName: {
    fontSize: 18,
    fontWeight: "700",
    color: "#333",
  },
  reportDate: {
    color: "#888",
    fontSize: 12,
  },
  reportImage: {
    width: "100%",
    height: 200,
    borderRadius: 12,
    backgroundColor: "#e5d5ff",
  },
  reportDescription: {
    color: "#444",
    lineHeight: 20,
  },
});
