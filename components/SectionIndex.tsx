import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors } from "../lib/colors";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ#".split("");

type Props = {
  /** Set of letters that have at least one contact */
  availableLetters: Set<string>;
  /** Called when the user taps a letter that has contacts */
  onLetterPress: (letter: string) => void;
};

/**
 * Vertical alphabetical index displayed on the right side of the contacts list.
 * Letters with no matching section are dimmed and not interactive.
 */
export default function SectionIndex({ availableLetters, onLetterPress }: Props) {
  return (
    <View style={styles.container} pointerEvents="box-none">
      <View style={styles.column}>
        {ALPHABET.map((letter) => {
          const active = availableLetters.has(letter);
          return (
            <Pressable
              key={letter}
              disabled={!active}
              hitSlop={4}
              onPress={() => onLetterPress(letter)}
              style={styles.letterTouchable}
            >
              <Text
                style={[
                  styles.letter,
                  active ? styles.letterActive : styles.letterInactive,
                ]}
              >
                {letter}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    top: 0,
    bottom: 0,
    right: 4,
    justifyContent: "center",
  },
  column: {
    alignItems: "center",
  },
  letterTouchable: {
    paddingVertical: 1,
    paddingHorizontal: 4,
  },
  letter: {
    fontSize: 11,
    fontWeight: "700",
    lineHeight: 13,
  },
  letterActive: {
    color: colors.primary,
  },
  letterInactive: {
    color: colors.light,
    opacity: 0.5,
  },
});
