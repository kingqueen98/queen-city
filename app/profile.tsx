import { View, Text, Image, Pressable, StyleSheet, ScrollView } from "react-native";
import { router } from "expo-router";

export default function ProfileScreen() {
  const user = {
    name: 'Your Name',
    username: '@yourusername',
    avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200',
    bio: 'Digital creator | Photography enthusiast | Coffee lover ☕',
    followers: 1250,
    following: 890,
    posts: 45
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>←</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Profile</Text>
        <Pressable style={styles.settingsButton}>
          <Text style={styles.settingsText}>⚙️</Text>
        </Pressable>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.profileHeader}>
          <Image source={{ uri: user.avatar }} style={styles.profileAvatar} />
          <Text style={styles.profileName}>{user.name}</Text>
          <Text style={styles.profileUsername}>{user.username}</Text>
          <Text style={styles.profileBio}>{user.bio}</Text>
          
          <View style={styles.stats}>
            <View style={styles.stat}>
              <Text style={styles.statNumber}>{user.posts}</Text>
              <Text style={styles.statLabel}>Posts</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statNumber}>{user.followers}</Text>
              <Text style={styles.statLabel}>Followers</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statNumber}>{user.following}</Text>
              <Text style={styles.statLabel}>Following</Text>
            </View>
          </View>
        </View>

        <View style={styles.actions}>
          <Pressable style={styles.editButton}>
            <Text style={styles.editButtonText}>Edit Profile</Text>
          </Pressable>
          <Pressable style={styles.messageButton}>
            <Text style={styles.messageButtonText}>Message</Text>
          </Pressable>
        </View>

        <View style={styles.gallery}>
          <Text style={styles.galleryTitle}>Your Posts</Text>
          <View style={styles.galleryGrid}>
            {[1, 2, 3, 4, 5, 6].map((item) => (
              <View key={item} style={styles.galleryItem}>
                <Image
                  source={{ uri: `https://picsum.photos/200/200?random=${item}` }}
                  style={styles.galleryImage}
                />
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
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
  settingsButton: {
    padding: 8,
  },
  settingsText: {
    color: 'white',
    fontSize: 20,
  },
  content: {
    flex: 1,
  },
  profileHeader: {
    alignItems: 'center',
    padding: 20,
    backgroundColor: 'white',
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
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  profileUsername: {
    color: '#666',
    marginBottom: 8,
  },
  profileBio: {
    textAlign: 'center',
    color: '#333',
    marginBottom: 16,
  },
  stats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
  },
  stat: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#7b29df',
  },
  statLabel: {
    color: '#666',
    fontSize: 12,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    margin: 12,
  },
  editButton: {
    backgroundColor: '#ff70a3',
    padding: 12,
    borderRadius: 8,
    flex: 1,
    marginRight: 8,
  },
  editButtonText: {
    color: 'white',
    textAlign: 'center',
    fontWeight: 'bold',
  },
  messageButton: {
    backgroundColor: '#7b29df',
    padding: 12,
    borderRadius: 8,
    flex: 1,
    marginLeft: 8,
  },
  messageButtonText: {
    color: 'white',
    textAlign: 'center',
    fontWeight: 'bold',
  },
  gallery: {
    margin: 12,
  },
  galleryTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  galleryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  galleryItem: {
    width: '32%',
    aspectRatio: 1,
    marginBottom: 4,
  },
  galleryImage: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
});