import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../../../lib/colors";
import { api, type ApiContact } from "../../../lib/api";
import {
  cleanPhone,
  getContactDisplayName,
} from "../../../lib/contactFormat";
import {
  getCachedContacts,
  invalidateContactsCache,
} from "../../../lib/contactsCache";
import ContactAvatar from "../../../components/ContactAvatar";

export default function ContactDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const numericId = Number(id);

  const [contact, setContact] = useState<ApiContact | null>(() => {
    const cached = getCachedContacts();
    return cached?.find((c) => c.id === numericId) ?? null;
  });
  const [loading, setLoading] = useState(contact === null);
  const [menuOpen, setMenuOpen] = useState(false);

  // Re-fetch the contact every time the screen regains focus (after edit, etc.)
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;

      async function fetchFresh() {
        const { data, error } = await api.contacts.get(numericId);
        if (cancelled) return;
        if (error) {
          if (contact === null) {
            Alert.alert("Erreur", error, [
              { text: "OK", onPress: () => router.back() },
            ]);
          }
        } else if (data) {
          setContact(data);
        }
        setLoading(false);
      }

      fetchFresh();
      return () => {
        cancelled = true;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [numericId])
  );

  if (loading || !contact) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  const displayName = getContactDisplayName(contact);
  const hasPhone = !!contact.phone?.trim();

  function call() {
    if (!contact?.phone) return;
    Linking.openURL(`tel:${cleanPhone(contact.phone)}`).catch(() =>
      Alert.alert("Impossible", "Aucune application téléphone disponible.")
    );
  }

  function sms() {
    if (!contact?.phone) return;
    const separator = Platform.OS === "ios" ? "&" : "?";
    Linking.openURL(`sms:${cleanPhone(contact.phone)}${separator}body=`).catch(
      () => Alert.alert("Impossible", "Aucune application SMS disponible.")
    );
  }

  function mailto() {
    if (!contact?.email) return;
    Linking.openURL(`mailto:${contact.email}`).catch(() =>
      Alert.alert("Impossible", "Aucune application mail disponible.")
    );
  }

  function handleEdit() {
    setMenuOpen(false);
    // Defer navigation slightly so the close animation can play
    setTimeout(() => {
      router.push(`/(app)/contact-new?id=${numericId}`);
    }, 150);
  }

  function confirmDelete() {
    setMenuOpen(false);
    setTimeout(() => {
      Alert.alert(
        "Supprimer ce contact ?",
        "Cette action est irréversible.",
        [
          { text: "Annuler", style: "cancel" },
          {
            text: "Supprimer",
            style: "destructive",
            onPress: async () => {
              const { error } = await api.contacts.delete(numericId);
              if (error) {
                Alert.alert("Erreur", error);
                return;
              }
              invalidateContactsCache();
              router.back();
            },
          },
        ]
      );
    }, 200);
  }

  function openMap(address: string) {
    const url = Platform.select({
      ios: `http://maps.apple.com/?q=${encodeURIComponent(address)}`,
      android: `geo:0,0?q=${encodeURIComponent(address)}`,
    });
    if (url) Linking.openURL(url);
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          style={styles.headerButton}
        >
          <Ionicons name="chevron-back" size={26} color={colors.dark} />
        </Pressable>
        <View style={{ flex: 1 }} />
        <Pressable
          hitSlop={10}
          style={styles.headerButton}
          onPress={() => setMenuOpen(true)}
        >
          <Ionicons name="ellipsis-horizontal" size={22} color={colors.dark} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Identity */}
        <View style={styles.identity}>
          <ContactAvatar contact={contact} size={96} />
          <Text style={styles.name}>{displayName}</Text>
          <View style={styles.typeBadge}>
            <Ionicons
              name={contact.type === "entreprise" ? "business" : "person"}
              size={11}
              color={colors.medium}
            />
            <Text style={styles.typeBadgeText}>
              {contact.type === "entreprise" ? "Entreprise" : "Particulier"}
            </Text>
          </View>
        </View>

        {/* Primary actions: Call + SMS */}
        <View style={styles.primaryActions}>
          <Pressable
            onPress={call}
            disabled={!hasPhone}
            style={({ pressed }) => [
              styles.primaryAction,
              !hasPhone && styles.primaryActionDisabled,
              pressed && hasPhone && { opacity: 0.85 },
            ]}
          >
            <Ionicons
              name="call"
              size={22}
              color={hasPhone ? colors.white : colors.light}
            />
            <Text
              style={[
                styles.primaryActionLabel,
                !hasPhone && { color: colors.light },
              ]}
            >
              Appeler
            </Text>
          </Pressable>

          <Pressable
            onPress={sms}
            disabled={!hasPhone}
            style={({ pressed }) => [
              styles.primaryAction,
              !hasPhone && styles.primaryActionDisabled,
              pressed && hasPhone && { opacity: 0.85 },
            ]}
          >
            <Ionicons
              name="chatbubble"
              size={22}
              color={hasPhone ? colors.white : colors.light}
            />
            <Text
              style={[
                styles.primaryActionLabel,
                !hasPhone && { color: colors.light },
              ]}
            >
              SMS
            </Text>
          </Pressable>
        </View>

        {/* Coordonnées */}
        {(contact.phone || contact.email) && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Coordonnées</Text>
            <View style={styles.card}>
              {contact.phone && (
                <Pressable style={styles.row} onPress={call}>
                  <Ionicons
                    name="call-outline"
                    size={20}
                    color={colors.medium}
                  />
                  <View style={styles.rowBody}>
                    <Text style={styles.rowLabel}>Téléphone</Text>
                    <Text style={styles.rowValue}>{contact.phone}</Text>
                  </View>
                </Pressable>
              )}
              {contact.phone && contact.email && <Divider />}
              {contact.email && (
                <Pressable style={styles.row} onPress={mailto}>
                  <Ionicons
                    name="mail-outline"
                    size={20}
                    color={colors.medium}
                  />
                  <View style={styles.rowBody}>
                    <Text style={styles.rowLabel}>Email</Text>
                    <Text style={styles.rowValue}>{contact.email}</Text>
                  </View>
                </Pressable>
              )}
            </View>
          </View>
        )}

        {/* Adresses */}
        {contact.addresses && contact.addresses.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              {contact.addresses.length > 1 ? "Adresses" : "Adresse"}
            </Text>
            <View style={styles.card}>
              {contact.addresses.map((addr, i) => (
                <View key={addr.id}>
                  {i > 0 && <Divider />}
                  <Pressable
                    style={styles.row}
                    onPress={() => openMap(addr.full_address)}
                  >
                    <Ionicons
                      name="location-outline"
                      size={20}
                      color={colors.medium}
                    />
                    <View style={styles.rowBody}>
                      <Text style={styles.rowValue}>{addr.full_address}</Text>
                    </View>
                  </Pressable>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Note */}
        {contact.note && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Note</Text>
            <View style={styles.card}>
              <View style={styles.notePadding}>
                <Text style={styles.noteText}>{contact.note}</Text>
              </View>
            </View>
          </View>
        )}

        {/* Tags */}
        {contact.tags && contact.tags.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Tags</Text>
            <View style={styles.tagsRow}>
              {contact.tags.map((tag) => (
                <View
                  key={tag.id}
                  style={[styles.pill, { backgroundColor: tag.color }]}
                >
                  <Text style={styles.pillText}>{tag.name}</Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Bottom-sheet menu */}
      <Modal
        visible={menuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuOpen(false)}
      >
        <Pressable
          style={styles.menuBackdrop}
          onPress={() => setMenuOpen(false)}
        >
          <Pressable
            style={styles.menuSheet}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.menuHandle} />

            <View style={styles.menuCard}>
              <Pressable
                style={({ pressed }) => [
                  styles.menuRow,
                  pressed && { backgroundColor: colors.primaryPale },
                ]}
                onPress={handleEdit}
              >
                <View
                  style={[
                    styles.menuIconBox,
                    { backgroundColor: colors.primaryPale },
                  ]}
                >
                  <Ionicons
                    name="create-outline"
                    size={20}
                    color={colors.primary}
                  />
                </View>
                <View style={styles.menuTextBox}>
                  <Text style={styles.menuLabel}>Modifier</Text>
                  <Text style={styles.menuSubLabel}>
                    Mettre à jour les informations
                  </Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={colors.light}
                />
              </Pressable>

              <View style={styles.menuDivider} />

              <Pressable
                style={({ pressed }) => [
                  styles.menuRow,
                  pressed && { backgroundColor: colors.errorPale },
                ]}
                onPress={confirmDelete}
              >
                <View
                  style={[
                    styles.menuIconBox,
                    { backgroundColor: colors.errorPale },
                  ]}
                >
                  <Ionicons
                    name="trash-outline"
                    size={20}
                    color={colors.error}
                  />
                </View>
                <View style={styles.menuTextBox}>
                  <Text style={[styles.menuLabel, { color: colors.error }]}>
                    Supprimer
                  </Text>
                  <Text style={styles.menuSubLabel}>
                    Retirer définitivement ce contact
                  </Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={colors.light}
                />
              </Pressable>
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.menuCancel,
                pressed && { opacity: 0.7 },
              ]}
              onPress={() => setMenuOpen(false)}
            >
              <Text style={styles.menuCancelText}>Annuler</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

function Divider() {
  return <View style={styles.divider} />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.page,
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.page,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingTop: 50,
    paddingBottom: 8,
  },
  headerButton: {
    width: 44,
    height: 44,
    justifyContent: "center",
    alignItems: "center",
  },
  scroll: {
    paddingBottom: 60,
  },
  identity: {
    alignItems: "center",
    paddingTop: 8,
    paddingBottom: 24,
    paddingHorizontal: 24,
  },
  name: {
    fontSize: 26,
    fontWeight: "700",
    color: colors.dark,
    textAlign: "center",
  },
  typeBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.white,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 8,
  },
  typeBadgeText: {
    fontSize: 12,
    color: colors.medium,
    fontWeight: "600",
  },
  primaryActions: {
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 24,
    marginBottom: 28,
  },
  primaryAction: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: colors.primary,
    height: 56,
    borderRadius: 16,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  primaryActionDisabled: {
    backgroundColor: colors.border,
    shadowOpacity: 0,
    elevation: 0,
  },
  primaryActionLabel: {
    color: colors.white,
    fontSize: 16,
    fontWeight: "700",
  },
  section: {
    paddingHorizontal: 24,
    marginBottom: 24,
  },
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
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  rowBody: {
    flex: 1,
  },
  rowLabel: {
    fontSize: 12,
    color: colors.medium,
    marginBottom: 2,
  },
  rowValue: {
    fontSize: 16,
    color: colors.dark,
    fontWeight: "500",
  },
  divider: {
    height: 0.5,
    backgroundColor: colors.border,
    marginLeft: 18,
  },
  notePadding: {
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  noteText: {
    fontSize: 15,
    color: colors.dark,
    lineHeight: 22,
  },
  tagsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
  },
  pillText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.white,
  },
  // ----- Bottom-sheet menu -----
  menuBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.45)",
    justifyContent: "flex-end",
  },
  menuSheet: {
    paddingHorizontal: 12,
    paddingBottom: Platform.OS === "ios" ? 36 : 20,
    paddingTop: 8,
  },
  menuHandle: {
    alignSelf: "center",
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: "rgba(255, 255, 255, 0.6)",
    marginBottom: 12,
  },
  menuCard: {
    backgroundColor: colors.white,
    borderRadius: 18,
    overflow: "hidden",
    marginBottom: 10,
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 14,
  },
  menuIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  menuTextBox: {
    flex: 1,
  },
  menuLabel: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.dark,
  },
  menuSubLabel: {
    fontSize: 12,
    color: colors.medium,
    marginTop: 2,
  },
  menuDivider: {
    height: 0.5,
    backgroundColor: colors.border,
    marginLeft: 70,
  },
  menuCancel: {
    backgroundColor: colors.white,
    borderRadius: 18,
    paddingVertical: 16,
    alignItems: "center",
  },
  menuCancelText: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.dark,
  },
});
