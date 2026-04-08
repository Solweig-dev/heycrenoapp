import { StyleSheet, Text, View } from "react-native";
import type { Ionicons } from "@expo/vector-icons";
import { colors } from "../lib/colors";
import { SCREEN_TOP_PADDING } from "../lib/layout";
import EmptyState from "./EmptyState";

type Props = {
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  emptyTitle: string;
  emptyText: string;
};

/**
 * Full-screen "coming soon" placeholder used by tabs that aren't built yet.
 */
export default function PlaceholderScreen({
  title,
  icon,
  emptyTitle,
  emptyText,
}: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
      </View>
      <EmptyState icon={icon} title={emptyTitle} text={emptyText} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.page,
    paddingTop: SCREEN_TOP_PADDING,
  },
  header: {
    paddingHorizontal: 24,
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: colors.dark,
  },
});
