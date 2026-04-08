import { useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { supabase } from "../../lib/supabase";
import { colors } from "../../lib/colors";

const CODE_LENGTH = 6;

export default function ConfirmEmailScreen() {
  const { email } = useLocalSearchParams<{ email: string }>();
  const router = useRouter();
  const [code, setCode] = useState<string[]>(Array(CODE_LENGTH).fill(""));
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState(false);
  const inputs = useRef<(TextInput | null)[]>([]);

  function handleChange(text: string, index: number) {
    // Only allow digits
    const digit = text.replace(/[^0-9]/g, "").slice(-1);
    const newCode = [...code];
    newCode[index] = digit;
    setCode(newCode);
    setError("");

    if (digit && index < CODE_LENGTH - 1) {
      inputs.current[index + 1]?.focus();
    }

    // Auto-submit when all digits are filled
    if (digit && index === CODE_LENGTH - 1 && newCode.every((d) => d)) {
      verifyCode(newCode.join(""));
    }
  }

  function handleKeyPress(key: string, index: number) {
    if (key === "Backspace" && !code[index] && index > 0) {
      const newCode = [...code];
      newCode[index - 1] = "";
      setCode(newCode);
      inputs.current[index - 1]?.focus();
    }
  }

  function handlePaste(text: string) {
    const digits = text.replace(/[^0-9]/g, "").slice(0, CODE_LENGTH);
    if (digits.length === CODE_LENGTH) {
      const newCode = digits.split("");
      setCode(newCode);
      inputs.current[CODE_LENGTH - 1]?.focus();
      verifyCode(digits);
    }
  }

  async function verifyCode(otp: string) {
    if (!email) return;
    setLoading(true);
    setError("");

    const { error: verifyError } = await supabase.auth.verifyOtp({
      email,
      token: otp,
      type: "signup",
    });

    setLoading(false);

    if (verifyError) {
      setError("Code invalide ou expiré. Vérifiez et réessayez.");
      return;
    }

    // Session établie : on bascule vers l'onboarding.
    // Le RootNavigator redirigera automatiquement vers /home si le profil existe déjà.
    router.replace("/(app)/onboarding");
  }

  async function handleResend() {
    if (!email || resending) return;
    setResending(true);
    setResent(false);

    const { error: resendError } = await supabase.auth.resend({
      type: "signup",
      email,
    });

    setResending(false);

    if (resendError) {
      setError("Impossible de renvoyer le code. Réessayez plus tard.");
    } else {
      setResent(true);
      setCode(Array(CODE_LENGTH).fill(""));
      inputs.current[0]?.focus();
    }
  }

  function handleSubmit() {
    const otp = code.join("");
    if (otp.length < CODE_LENGTH) {
      setError("Entrez le code à 6 chiffres");
      return;
    }
    verifyCode(otp);
  }

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <View style={styles.iconCircle}>
          <Text style={styles.iconText}>✉</Text>
        </View>

        <Text style={styles.title}>Vérifiez votre boîte mail</Text>

        <Text style={styles.message}>
          Un code de vérification a été envoyé à :
        </Text>

        <Text style={styles.email}>{email}</Text>

        <Text style={styles.message}>
          Saisissez le code à 6 chiffres ci-dessous.
        </Text>

        <View style={styles.codeContainer}>
          {code.map((digit, index) => (
            <TextInput
              key={index}
              ref={(ref) => {
                inputs.current[index] = ref;
              }}
              style={[
                styles.codeInput,
                digit ? styles.codeInputFilled : null,
                error ? styles.codeInputError : null,
              ]}
              value={digit}
              onChangeText={(text) => {
                if (text.length > 1) {
                  handlePaste(text);
                } else {
                  handleChange(text, index);
                }
              }}
              onKeyPress={({ nativeEvent }) =>
                handleKeyPress(nativeEvent.key, index)
              }
              keyboardType="number-pad"
              maxLength={1}
              selectTextOnFocus
              autoFocus={index === 0}
            />
          ))}
        </View>

        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {resent ? (
          <Text style={styles.resentText}>
            Un nouveau code a été envoyé.
          </Text>
        ) : null}

        <Pressable
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.buttonText}>Vérifier</Text>
          )}
        </Pressable>

        <View style={styles.tipBox}>
          <Text style={styles.tipTitle}>Vous ne trouvez pas l'email ?</Text>
          <Text style={styles.tipText}>
            Vérifiez dans vos spams ou courriers indésirables.
          </Text>
        </View>

        <Pressable
          onPress={handleResend}
          disabled={resending}
          style={styles.resendButton}
          hitSlop={8}
        >
          <Text style={styles.resendText}>
            {resending ? "Envoi en cours..." : "Renvoyer le code"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
    paddingHorizontal: 28,
    paddingTop: 80,
    paddingBottom: 40,
  },
  content: {
    flex: 1,
    alignItems: "center",
    paddingTop: 40,
  },
  iconCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.primaryLight,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 28,
  },
  iconText: {
    fontSize: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: colors.dark,
    textAlign: "center",
    marginBottom: 20,
  },
  message: {
    fontSize: 16,
    color: colors.medium,
    textAlign: "center",
    lineHeight: 24,
    marginBottom: 8,
  },
  email: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.dark,
    textAlign: "center",
    marginBottom: 16,
  },
  codeContainer: {
    flexDirection: "row",
    gap: 8,
    marginTop: 24,
    marginBottom: 24,
  },
  codeInput: {
    width: 48,
    height: 56,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 12,
    fontSize: 20,
    fontWeight: "700",
    color: colors.dark,
    textAlign: "center",
    backgroundColor: colors.page,
  },
  codeInputFilled: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryPale,
  },
  codeInputError: {
    borderColor: colors.error,
  },
  errorBox: {
    backgroundColor: colors.errorBg,
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    width: "100%",
  },
  errorText: {
    color: colors.error,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  resentText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 16,
  },
  button: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: "center",
    width: "100%",
    marginBottom: 20,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: colors.white,
    fontSize: 17,
    fontWeight: "700",
  },
  tipBox: {
    backgroundColor: colors.primaryPale,
    borderRadius: 12,
    padding: 16,
    width: "100%",
    marginBottom: 16,
  },
  tipTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.dark,
    marginBottom: 4,
  },
  tipText: {
    fontSize: 14,
    color: colors.medium,
    lineHeight: 20,
  },
  resendButton: {
    paddingVertical: 8,
  },
  resendText: {
    fontSize: 15,
    color: colors.primary,
    fontWeight: "600",
  },
});
