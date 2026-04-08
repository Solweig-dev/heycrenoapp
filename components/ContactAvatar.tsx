import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../lib/colors";
import { getContactInitials } from "../lib/contactFormat";
import type { ApiContact } from "../lib/api";

type Props = {
  contact: Pick<
    ApiContact,
    "type" | "first_name" | "last_name" | "company_name" | "color"
  >;
  size?: number;
};

/**
 * Colored circular avatar showing a contact's initials.
 * Falls back to a person/business icon when there are no initials yet.
 */
export default function ContactAvatar({ contact, size = 48 }: Props) {
  const initials = getContactInitials(contact);
  const fontSize = Math.round(size * 0.36);

  return (
    <View
      style={[
        styles.avatar,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: contact.color,
        },
      ]}
    >
      {initials ? (
        <Text style={[styles.text, { fontSize }]}>{initials}</Text>
      ) : (
        <Ionicons
          name={contact.type === "entreprise" ? "business-outline" : "person-outline"}
          size={Math.round(size * 0.45)}
          color={colors.white}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    justifyContent: "center",
    alignItems: "center",
  },
  text: {
    color: colors.white,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
});
