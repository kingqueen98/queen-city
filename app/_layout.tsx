import { useEffect } from "react";
import { Stack } from "expo-router";
import { StatusBar, StyleSheet, View } from "react-native";
import * as SplashScreen from "expo-splash-screen";
import { useFonts } from "expo-font";
import { Ionicons } from "@expo/vector-icons";
import { PostsProvider } from "../context/PostsContext";
import { MessagesProvider } from "../context/MessagesContext";
import { ReportsProvider } from "../context/ReportsContext";
import { SafePlacesProvider } from "../context/SafePlacesContext";
import { AuthProvider } from "../context/AuthContext";

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    ...Ionicons.font,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError]);

  if (fontError) {
    throw fontError;
  }

  if (!fontsLoaded) {
    return null;
  }

  return (
    <AuthProvider>
      <PostsProvider>
        <MessagesProvider>
          <ReportsProvider>
            <SafePlacesProvider>
              <View style={styles.container}>
                <StatusBar barStyle="light-content" />
                <Stack screenOptions={{ headerShown: false }} />
              </View>
            </SafePlacesProvider>
          </ReportsProvider>
        </MessagesProvider>
      </PostsProvider>
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ff70a3',
  },
});
