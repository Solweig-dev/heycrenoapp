import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "../../../context/AuthContext";
import { colors } from "../../../lib/colors";
import { SCREEN_TOP_PADDING } from "../../../lib/layout";
import EmptyState from "../../../components/EmptyState";

export default function AccueilScreen() {
  const { user } = useAuth();
  const router = useRouter();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Bonjour {user?.first_name}</Text>
          <Text style={styles.subtitle}>Voici votre journée</Text>
        </View>
        <Pressable
          onPress={() => router.push("/(app)/profile")}
          hitSlop={8}
          style={styles.avatarButton}
        >
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>
              {user?.first_name?.[0]}
              {user?.last_name?.[0]}
            </Text>
          </View>
        </Pressable>
      </View>

      <EmptyState
        icon="sunny-outline"
        title="Tableau de bord à venir"
        text="Bientôt vous retrouverez ici vos rendez-vous du jour, vos contacts à relancer et l'activité récente."
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.page,
    paddingHorizontal: 24,
    paddingTop: SCREEN_TOP_PADDING,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 32,
  },
  greeting: {
    fontSize: 26,
    fontWeight: "700",
    color: colors.dark,
  },
  subtitle: {
    fontSize: 15,
    color: colors.medium,
    marginTop: 2,
  },
  avatarButton: {
    padding: 2,
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: "700",
  },
});
