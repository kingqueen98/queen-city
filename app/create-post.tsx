import { View, Text, TextInput, Pressable, StyleSheet, Image } from "react-native";
import { router } from "expo-router";

export default function CreatePostScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>←</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Create Post</Text>
        <Pressable style={styles.postButton}>
          <Text style={styles.postButtonText}>Post</Text>
        </Pressable>
      </View>

      <View style={styles.content}>
        <View style={styles.userInfo}>
          <Image
            source={{ uri: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=50' }}
            style={styles.avatar}
          />
          <Text style={styles.userName}>Your Name</Text>
        </View>

        <TextInput
          style={styles.input}
          placeholder="What's on your mind?"
          placeholderTextColor="#666"
          multiline
          numberOfLines={4}
        />

        <View style={styles.mediaOptions}>
          <Pressable style={styles.mediaButton}>
            <Text style={styles.mediaText}>📷 Photo</Text>
          </Pressable>
          <Pressable style={styles.mediaButton}>
            <Text style={styles.mediaText}>🎥 Video</Text>
          </Pressable>
          <Pressable style={styles.mediaButton}>
            <Text style={styles.mediaText}>📍 Location</Text>
          </Pressable>
        </View>

        <View style={styles.preview}>
          <Text style={styles.previewText}>Media preview will appear here</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff7ad',
  },
  header: {
    backgroundColor: '#7b29df',
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  backButton: {
    padding: 8,
  },
  backText: {
    color: 'white',
    fontSize: 20,
  },
  headerTitle: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  postButton: {
    backgroundColor: '#ff70a3',
    padding: 8,
    borderRadius: 6,
  },
  postButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },
  userName: {
    fontWeight: 'bold',
    color: '#333',
  },
  input: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 16,
    fontSize: 16,
    color: '#333',
    marginBottom: 16,
    minHeight: 100,
  },
  mediaOptions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 16,
  },
  mediaButton: {
    backgroundColor: '#ffa9f9',
    padding: 12,
    borderRadius: 8,
  },
  mediaText: {
    color: 'white',
    fontWeight: 'bold',
  },
  preview: {
    backgroundColor: '#c261ab',
    borderRadius: 8,
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewText: {
    color: 'white',
    textAlign: 'center',
  },
});