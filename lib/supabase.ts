import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import * as Linking from "expo-linking";

const SUPABASE_URL = "https://mnxpxkznantaiqqijlpr.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1ueHB4a3puYW50YWlxcWlqbHByIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE1MDY1ODIsImV4cCI6MjA4NzA4MjU4Mn0.A249rvoiEHkhh91zPLvJbd1Li8qO1pwf3ovIqoSzRDw";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// URL used by Supabase to redirect back to the app after email confirmation
export const EMAIL_REDIRECT_URL = Linking.createURL("auth/callback");
