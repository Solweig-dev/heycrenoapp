import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../lib/colors";

type Props = {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  text?: string;
};

/**
 * Centered empty state with an icon, title and optional helper text.
 */
export default function EmptyState({ icon, title, text }: Props) {
  return (
    <View style={styles.container}>
      <Ionicons name={icon} size={64} color={colors.light} />
      <Text style={styles.title}>{title}</Text>
      {text ? <Text style={styles.text}>{text}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 40,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.dark,
    marginTop: 16,
    marginBottom: 8,
  },
  text: {
    fontSize: 14,
    color: colors.medium,
    textAlign: "center",
    lineHeight: 20,
  },
});
