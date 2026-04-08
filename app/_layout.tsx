import { Slot, useRouter, useSegments } from "expo-router";
import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import * as Linking from "expo-linking";
import { AuthProvider, useAuth } from "../context/AuthContext";
import { supabase } from "../lib/supabase";
import { colors } from "../lib/colors";

function extractSessionParams(url: string) {
  // Supabase appends #access_token=...&refresh_token=... to the redirect URL
  const hashIndex = url.indexOf("#");
  if (hashIndex === -1) return null;

  const params = new URLSearchParams(url.substring(hashIndex + 1));
  const accessToken = params.get("access_token");
  const refreshToken = params.get("refresh_token");

  if (accessToken && refreshToken) {
    return { accessToken, refreshToken };
  }
  return null;
}

function useDeepLinkAuth() {
  useEffect(() => {
    // Handle the case where the app is opened from a deep link (cold start)
    Linking.getInitialURL().then((url) => {
      if (url) {
        const tokens = extractSessionParams(url);
        if (tokens) {
          supabase.auth.setSession({
            access_token: tokens.accessToken,
            refresh_token: tokens.refreshToken,
          });
        }
      }
    });

    // Handle deep links while the app is already running (warm start)
    const subscription = Linking.addEventListener("url", ({ url }) => {
      const tokens = extractSessionParams(url);
      if (tokens) {
        supabase.auth.setSession({
          access_token: tokens.accessToken,
          refresh_token: tokens.refreshToken,
        });
      }
    });

    return () => subscription.remove();
  }, []);
}

function RootNavigator() {
  const { session, user, needsOnboarding, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useDeepLinkAuth();

  useEffect(() => {
    if (loading) return;

    const inAuthGroup = segments[0] === "(auth)";

    if (!session) {
      if (!inAuthGroup) {
        router.replace("/(auth)/login");
      }
    } else if (needsOnboarding) {
      router.replace("/(app)/onboarding");
    } else if (user) {
      if (inAuthGroup || (segments as string[])[1] === "onboarding") {
        router.replace("/(app)/(tabs)");
      }
    }
  }, [session, user, needsOnboarding, loading, segments]);

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: colors.page,
        }}
      >
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return <Slot />;
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </GestureHandlerRootView>
  );
}
