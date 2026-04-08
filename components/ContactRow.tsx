import { useRef } from "react";
import { Alert, Linking, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { Swipeable } from "react-native-gesture-handler";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../lib/colors";
import { cleanPhone, getContactDisplayName } from "../lib/contactFormat";
import type { ApiContact } from "../lib/api";
import ContactAvatar from "./ContactAvatar";

type Props = {
  contact: ApiContact;
  onPress: () => void;
};

const SMS_BLUE = "#1976D2";

export default function ContactRow({ contact, onPress }: Props) {
  const swipeRef = useRef<Swipeable>(null);

  const subtitle = contact.phone || contact.email;
  const hasPhone = !!contact.phone?.trim();

  function close() {
    swipeRef.current?.close();
  }

  function call() {
    close();
    if (!contact.phone) return;
    Linking.openURL(`tel:${cleanPhone(contact.phone)}`).catch(() =>
      Alert.alert("Impossible", "Aucune application téléphone disponible.")
    );
  }

  function sms() {
    close();
    if (!contact.phone) return;
    const separator = Platform.OS === "ios" ? "&" : "?";
    Linking.openURL(`sms:${cleanPhone(contact.phone)}${separator}body=`).catch(
      () => Alert.alert("Impossible", "Aucune application SMS disponible.")
    );
  }

  function renderRightActions() {
    if (!hasPhone) return null;
    return (
      <View style={styles.actions}>
        <Pressable
          style={[styles.actionButton, { backgroundColor: SMS_BLUE }]}
          onPress={sms}
        >
          <Ionicons name="chatbubble" size={20} color={colors.white} />
          <Text style={styles.actionLabel}>SMS</Text>
        </Pressable>
        <Pressable
          style={[styles.actionButton, { backgroundColor: colors.primary }]}
          onPress={call}
        >
          <Ionicons name="call" size={20} color={colors.white} />
          <Text style={styles.actionLabel}>Appel</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <Swipeable
      ref={swipeRef}
      renderRightActions={renderRightActions}
      overshootRight={false}
      friction={2}
      rightThreshold={40}
    >
      <Pressable
        style={({ pressed }) => [
          styles.row,
          pressed && { backgroundColor: colors.primaryPale },
        ]}
        onPress={onPress}
      >
        <ContactAvatar contact={contact} size={48} />
        <View style={styles.body}>
          <Text style={styles.name} numberOfLines={1}>
            {getContactDisplayName(contact)}
          </Text>
          {subtitle ? (
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
          {contact.tags && contact.tags.length > 0 && (
            <View style={styles.tagsRow}>
              {contact.tags.slice(0, 3).map((tag) => (
                <View
                  key={tag.id}
                  style={[styles.tagPill, { backgroundColor: tag.color }]}
                >
                  <Text style={styles.tagPillText}>{tag.name}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.light} />
      </Pressable>
    </Swipeable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.white,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 14,
  },
  body: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.dark,
  },
  subtitle: {
    fontSize: 13,
    color: colors.medium,
    marginTop: 2,
  },
  tagsRow: {
    flexDirection: "row",
    gap: 6,
    marginTop: 6,
    flexWrap: "wrap",
  },
  tagPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  tagPillText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.white,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingLeft: 8,
  },
  actionButton: {
    width: 72,
    height: "100%",
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    gap: 4,
  },
  actionLabel: {
    color: colors.white,
    fontSize: 12,
    fontWeight: "700",
  },
});
