import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useAuth } from "../../context/AuthContext";
import { colors } from "../../lib/colors";

const RADIUS_DEFAULT = 30;
const RADIUS_OPTIONS = [10, 20, 30, 50, 100, 200];

export default function OnboardingScreen() {
  const { completeOnboarding } = useAuth();
  const [step, setStep] = useState(1);

  // Step 1
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [activity, setActivity] = useState("");

  // Step 2
  const [city, setCity] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [radius, setRadius] = useState(RADIUS_DEFAULT);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function handleStep1() {
    setError("");
    if (!firstName.trim()) {
      setError("Entrez votre prénom");
      return;
    }
    if (!lastName.trim()) {
      setError("Entrez votre nom");
      return;
    }
    if (!activity.trim()) {
      setError("Entrez votre activité");
      return;
    }
    setStep(2);
  }

  async function handleFinish() {
    setError("");
    if (!city.trim()) {
      setError("Entrez votre ville");
      return;
    }
    const postalRegex = /^[0-9]{5}$/;
    if (!postalRegex.test(postalCode.trim())) {
      setError("Entrez un code postal à 5 chiffres");
      return;
    }

    setLoading(true);
    const { error: apiError } = await completeOnboarding({
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      professional_activity: activity.trim(),
      city: city.trim(),
      postal_code: postalCode.trim(),
      intervention_radius_km: radius,
    });
    setLoading(false);

    if (apiError) {
      setError(apiError);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header with back + progress */}
        <View style={styles.header}>
          {step === 2 ? (
            <Pressable
              onPress={() => {
                setError("");
                setStep(1);
              }}
              hitSlop={12}
              style={styles.backButton}
            >
              <Text style={styles.backArrow}>&#8592;</Text>
            </Pressable>
          ) : (
            <View style={styles.backPlaceholder} />
          )}
        </View>

        <ProgressBar step={step} />

        {step === 1 ? (
          <View style={styles.stepContainer}>
            <Text style={styles.title}>Comment vous appelez-vous ?</Text>

            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Prénom</Text>
              <TextInput
                style={styles.input}
                placeholder="Jean"
                placeholderTextColor={colors.light}
                value={firstName}
                onChangeText={setFirstName}
                autoCapitalize="words"
                autoComplete="given-name"
                returnKeyType="next"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Nom</Text>
              <TextInput
                style={styles.input}
                placeholder="Dupont"
                placeholderTextColor={colors.light}
                value={lastName}
                onChangeText={setLastName}
                autoCapitalize="words"
                autoComplete="family-name"
                returnKeyType="next"
              />
            </View>

            <Text style={styles.sectionTitle}>Quel est votre métier ?</Text>

            <View style={styles.inputGroup}>
              <TextInput
                style={styles.input}
                placeholder="Ex : Plombier, Coiffeur, Coach sportif..."
                placeholderTextColor={colors.light}
                value={activity}
                onChangeText={setActivity}
                autoCapitalize="sentences"
                returnKeyType="done"
                onSubmitEditing={handleStep1}
              />
            </View>

            <View style={styles.spacer} />

            <Pressable style={styles.button} onPress={handleStep1}>
              <Text style={styles.buttonText}>Continuer</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.stepContainer}>
            <Text style={styles.title}>Où exercez-vous ?</Text>

            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Ville</Text>
              <TextInput
                style={styles.input}
                placeholder="Paris, Lyon, Marseille..."
                placeholderTextColor={colors.light}
                value={city}
                onChangeText={setCity}
                autoCapitalize="words"
                returnKeyType="next"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Code postal</Text>
              <TextInput
                style={styles.input}
                placeholder="75001"
                placeholderTextColor={colors.light}
                value={postalCode}
                onChangeText={setPostalCode}
                keyboardType="number-pad"
                maxLength={5}
                returnKeyType="done"
              />
            </View>

            <Text style={styles.sectionTitle}>
              Jusqu'où vous déplacez-vous ?
            </Text>

            <RadiusSelector value={radius} onChange={setRadius} />

            <View style={styles.spacer} />

            <Pressable
              style={[styles.button, loading && styles.buttonDisabled]}
              onPress={handleFinish}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.buttonText}>C'est parti !</Text>
              )}
            </Pressable>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function ProgressBar({ step }: { step: number }) {
  return (
    <View style={styles.progressContainer}>
      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            { width: step === 1 ? "50%" : "100%" },
          ]}
        />
      </View>
      <Text style={styles.progressLabel}>Étape {step}/2</Text>
    </View>
  );
}

function RadiusSelector({
  value,
  onChange,
}: {
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <View style={styles.radiusGrid}>
      {RADIUS_OPTIONS.map((option) => (
        <Pressable
          key={option}
          style={[
            styles.radiusChip,
            value === option && styles.radiusChipActive,
          ]}
          onPress={() => onChange(option)}
        >
          <Text
            style={[
              styles.radiusChipText,
              value === option && styles.radiusChipTextActive,
            ]}
          >
            {option} km
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 28,
    paddingTop: 60,
    paddingBottom: 40,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.page,
    justifyContent: "center",
    alignItems: "center",
  },
  backArrow: {
    fontSize: 22,
    color: colors.dark,
  },
  backPlaceholder: {
    width: 40,
    height: 40,
  },
  progressContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 32,
    gap: 12,
  },
  progressTrack: {
    flex: 1,
    height: 6,
    backgroundColor: colors.border,
    borderRadius: 3,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: colors.primary,
    borderRadius: 3,
  },
  progressLabel: {
    fontSize: 13,
    color: colors.medium,
    fontWeight: "600",
  },
  stepContainer: {
    flex: 1,
  },
  title: {
    fontSize: 26,
    fontWeight: "700",
    color: colors.dark,
    marginBottom: 28,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.dark,
    marginBottom: 16,
    marginTop: 8,
  },
  errorBox: {
    backgroundColor: colors.errorBg,
    borderRadius: 12,
    padding: 14,
    marginBottom: 20,
  },
  errorText: {
    color: colors.error,
    fontSize: 14,
    lineHeight: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.dark,
    marginBottom: 8,
  },
  input: {
    backgroundColor: colors.page,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: colors.dark,
  },
  radiusGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 20,
  },
  radiusChip: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: colors.page,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  radiusChipActive: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  radiusChipText: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.medium,
  },
  radiusChipTextActive: {
    color: colors.primary,
  },
  spacer: {
    flex: 1,
    minHeight: 24,
  },
  button: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: "center",
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: colors.white,
    fontSize: 17,
    fontWeight: "700",
  },
});
