import { View, Text, FlatList, Image, Pressable, StyleSheet } from "react-native";
import { router } from "expo-router";

interface Post {
  id: string;
  user: {
    name: string;
    avatar: string;
  };
  content: string;
  image?: string;
  video?: string;
  likes: number;
  comments: number;
  timestamp: string;
}

const mockPosts: Post[] = [
  {
    id: '1',
    user: {
      name: 'Alex Johnson',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150',
    },
    content: 'Beautiful day at the beach! 🌊',
    image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=400',
    likes: 24,
    comments: 5,
    timestamp: '2 hours ago'
  },
  {
    id: '2',
    user: {
      name: 'Maria Garcia',
      avatar: 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=150',
    },
    content: 'Just finished my morning run! 🏃‍♀️',
    video: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    likes: 18,
    comments: 3,
    timestamp: '4 hours ago'
  }
];

export default function HomeScreen() {
  const renderPost = ({ item }: { item: Post }) => (
    <View style={styles.post}>
      <View style={styles.postHeader}>
        <Image source={{ uri: item.user.avatar }} style={styles.avatar} />
        <View>
          <Text style={styles.userName}>{item.user.name}</Text>
          <Text style={styles.timestamp}>{item.timestamp}</Text>
        </View>
      </View>
      
      <Text style={styles.content}>{item.content}</Text>
      
      {item.image && (
        <Image source={{ uri: item.image }} style={styles.postImage} />
      )}
      
      {item.video && (
        <View style={styles.videoPlaceholder}>
          <Text style={styles.videoText}>🎥 Video Content</Text>
        </View>
      )}
      
      <View style={styles.postActions}>
        <Pressable style={styles.actionButton}>
          <Text style={styles.actionText}>❤️ {item.likes}</Text>
        </Pressable>
        <Pressable style={styles.actionButton}>
          <Text style={styles.actionText}>💬 {item.comments}</Text>
        </Pressable>
        <Pressable style={styles.actionButton}>
          <Text style={styles.actionText}>↗️ Share</Text>
        </Pressable>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>SocialFeed</Text>
        <Pressable onPress={() => router.push('/profile')} style={styles.profileButton}>
          <Text style={styles.profileButtonText}>👤</Text>
        </Pressable>
      </View>
      
      <FlatList
        data={mockPosts}
        renderItem={renderPost}
        keyExtractor={item => item.id}
        style={styles.feed}
      />
      
      <View style={styles.navBar}>
        <Pressable style={styles.navButton}>
          <Text style={styles.navText}>🏠</Text>
        </Pressable>
        <Pressable style={styles.navButton}>
          <Text style={styles.navText}>🔍</Text>
        </Pressable>
        <Pressable onPress={() => router.push('/messages')} style={styles.navButton}>
          <Text style={styles.navText}>💬</Text>
        </Pressable>
        <Pressable onPress={() => router.push('/profile')} style={styles.navButton}>
          <Text style={styles.navText}>👤</Text>
        </Pressable>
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
  headerTitle: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
  },
  profileButton: {
    padding: 8,
  },
  profileButtonText: {
    fontSize: 20,
  },
  feed: {
    flex: 1,
  },
  post: {
    backgroundColor: 'white',
    margin: 12,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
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
  timestamp: {
    color: '#666',
    fontSize: 12,
  },
  content: {
    marginBottom: 12,
    color: '#333',
  },
  postImage: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    marginBottom: 12,
  },
  videoPlaceholder: {
    width: '100%',
    height: 200,
    backgroundColor: '#ffa9f9',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  videoText: {
    color: 'white',
    fontWeight: 'bold',
  },
  postActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    borderTopColor: '#eee',
    paddingTop: 12,
  },
  actionButton: {
    padding: 8,
  },
  actionText: {
    color: '#7b29df',
  },
  navBar: {
    flexDirection: 'row',
    backgroundColor: '#c261ab',
    padding: 16,
    justifyContent: 'space-around',
  },
  navButton: {
    padding: 12,
  },
  navText: {
    fontSize: 20,
    color: 'white',
  },
});