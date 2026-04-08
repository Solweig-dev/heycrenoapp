import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../context/AuthContext";
import { colors } from "../../lib/colors";

export default function ProfileScreen() {
  const { user, signOut } = useAuth();
  const router = useRouter();

  async function handleSignOut() {
    await signOut();
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={8}
          style={styles.closeButton}
        >
          <Ionicons name="close" size={26} color={colors.dark} />
        </Pressable>
        <Text style={styles.headerTitle}>Profil</Text>
        <View style={styles.closeButton} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.identity}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>
              {user?.first_name?.[0]}
              {user?.last_name?.[0]}
            </Text>
          </View>
          <Text style={styles.name}>
            {user?.first_name} {user?.last_name}
          </Text>
          <Text style={styles.email}>{user?.email}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Informations</Text>
          <View style={styles.card}>
            <Row label="Activité" value={user?.professional_activity} />
            <Divider />
            <Row label="Ville" value={user?.city} />
            <Divider />
            <Row label="Code postal" value={user?.postal_code} />
            <Divider />
            <Row
              label="Rayon d'intervention"
              value={
                user?.intervention_radius_km
                  ? `${user.intervention_radius_km} km`
                  : undefined
              }
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Compte</Text>
          <View style={styles.card}>
            <Pressable style={styles.actionRow} onPress={handleSignOut}>
              <Ionicons
                name="log-out-outline"
                size={22}
                color={colors.error}
              />
              <Text style={styles.actionTextDanger}>Se déconnecter</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function Row({ label, value }: { label: string; value?: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value ?? "—"}</Text>
    </View>
  );
}

function Divider() {
  return <View style={styles.divider} />;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.page },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  closeButton: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontSize: 17, fontWeight: "700", color: colors.dark },
  scroll: { paddingBottom: 40 },
  identity: { alignItems: "center", paddingVertical: 24 },
  avatarCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.primary,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  avatarText: { color: colors.white, fontSize: 30, fontWeight: "700" },
  name: { fontSize: 22, fontWeight: "700", color: colors.dark, marginBottom: 4 },
  email: { fontSize: 14, color: colors.medium },
  section: { paddingHorizontal: 24, marginTop: 24 },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.medium,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 10,
    marginLeft: 4,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 14,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  rowLabel: { fontSize: 15, color: colors.medium },
  rowValue: { fontSize: 15, color: colors.dark, fontWeight: "600" },
  divider: { height: 1, backgroundColor: colors.border, marginLeft: 18 },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  actionTextDanger: { fontSize: 15, color: colors.error, fontWeight: "600" },
});
