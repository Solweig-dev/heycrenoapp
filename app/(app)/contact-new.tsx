import { forwardRef, useEffect, useRef, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../../lib/colors";
import { api, type ApiContact } from "../../lib/api";
import {
  getCachedContacts,
  invalidateContactsCache,
} from "../../lib/contactsCache";
import {
  createTag,
  searchTags,
  TAG_COLORS,
  type Tag,
} from "../../lib/tagsStore";

type ContactType = "particulier" | "entreprise";

const AVATAR_COLORS = [
  "#2D5A3D", // green primary
  "#1976D2", // blue
  "#F57C00", // orange
  "#D32F2F", // red
  "#7B1FA2", // purple
  "#607D8B", // slate
  "#00897B", // teal
  "#E91E63", // pink
];

function randomAvatarColor() {
  return AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
}

export default function NewContactScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const editingId = id ? Number(id) : null;
  const isEditing = editingId !== null;

  const [type, setType] = useState<ContactType>("particulier");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [addresses, setAddresses] = useState<string[]>([]);
  const [note, setNote] = useState<string | null>(null);
  const [tagPickerOpen, setTagPickerOpen] = useState(false);
  const [selectedTags, setSelectedTags] = useState<Tag[]>([]);
  const [tagQuery, setTagQuery] = useState("");
  const [tagResults, setTagResults] = useState<Tag[]>([]);
  const [pendingColor, setPendingColor] = useState<string>(TAG_COLORS[0]);
  // Initialize from the cached contact when editing to avoid a random-color flash
  const [avatarColor, setAvatarColor] = useState<string>(() => {
    if (id) {
      const cached = getCachedContacts()?.find((c) => c.id === Number(id));
      if (cached?.color) return cached.color;
    }
    return randomAvatarColor();
  });
  const [avatarPickerOpen, setAvatarPickerOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [focusedAddressIndex, setFocusedAddressIndex] = useState<number | null>(
    null
  );
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const firstInputRef = useRef<TextInput>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function addAddress() {
    setAddresses((prev) => {
      setFocusedAddressIndex(prev.length);
      return [...prev, ""];
    });
  }

  function updateAddress(index: number, value: string) {
    setAddresses((prev) => prev.map((a, i) => (i === index ? value : a)));
    if (focusedAddressIndex === index) {
      fetchSuggestions(value);
    }
  }

  function removeAddress(index: number) {
    setAddresses((prev) => prev.filter((_, i) => i !== index));
    if (focusedAddressIndex === index) {
      setFocusedAddressIndex(null);
      setSuggestions([]);
    }
  }

  function fetchSuggestions(query: string) {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const trimmed = query.trim();
    if (trimmed.length < 3) {
      setSuggestions([]);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await fetch(
          `https://api-adresse.data.gouv.fr/search/?q=${encodeURIComponent(
            trimmed
          )}&limit=5&autocomplete=1`
        );
        if (!res.ok) return;
        const json = await res.json();
        const labels: string[] = (json.features ?? [])
          .map((f: any) => f?.properties?.label)
          .filter(Boolean);
        setSuggestions(labels);
      } catch {
        // silent fail — autocomplete is non-critical
      }
    }, 250);
  }

  function selectSuggestion(label: string) {
    if (focusedAddressIndex === null) return;
    setAddresses((prev) =>
      prev.map((a, i) => (i === focusedAddressIndex ? label : a))
    );
    setSuggestions([]);
  }

  // ----- Tags -----
  useEffect(() => {
    if (!tagPickerOpen) return;
    let cancelled = false;
    searchTags(tagQuery).then((results) => {
      if (!cancelled) {
        // Exclude tags already selected
        const ids = new Set(selectedTags.map((t) => t.id));
        setTagResults(results.filter((t) => !ids.has(t.id)));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [tagPickerOpen, tagQuery, selectedTags]);

  function openTagPicker() {
    setTagPickerOpen(true);
    setTagQuery("");
  }

  function closeTagPicker() {
    setTagPickerOpen(false);
    setTagQuery("");
  }

  function toggleTag(tag: Tag) {
    setSelectedTags((prev) =>
      prev.some((t) => t.id === tag.id)
        ? prev.filter((t) => t.id !== tag.id)
        : [...prev, tag]
    );
    setTagQuery("");
  }

  function removeTag(tagId: number) {
    setSelectedTags((prev) => prev.filter((t) => t.id !== tagId));
  }

  async function handleCreateTag() {
    const name = tagQuery.trim();
    if (!name) return;
    const tag = await createTag(name, pendingColor);
    setSelectedTags((prev) =>
      prev.some((t) => t.id === tag.id) ? prev : [...prev, tag]
    );
    setTagQuery("");
  }

  // Auto-focus the first field on create (not on edit)
  useEffect(() => {
    if (isEditing) return;
    const t = setTimeout(() => firstInputRef.current?.focus(), 300);
    return () => clearTimeout(t);
  }, [type, isEditing]);

  // Clear pending debounce timers on unmount
  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  // Prefill state when editing an existing contact
  useEffect(() => {
    if (!isEditing || editingId === null) return;

    function applyContact(c: ApiContact) {
      setType(c.type);
      setFirstName(c.first_name ?? "");
      setLastName(c.last_name ?? "");
      setCompanyName(c.company_name ?? "");
      setPhone(c.phone ?? "");
      setEmail(c.email ?? "");
      setNote(c.note && c.note.trim() ? c.note : null);
      setAddresses((c.addresses ?? []).map((a) => a.full_address));
      setSelectedTags(c.tags ?? []);
      setAvatarColor(c.color);
    }

    // Try cache first for instant prefill
    const cached = getCachedContacts()?.find((c) => c.id === editingId);
    if (cached) applyContact(cached);

    // Then refresh from API
    api.contacts.get(editingId).then(({ data, error }) => {
      if (error || !data) return;
      applyContact(data);
    });
  }, [editingId, isEditing]);

  const avatarInitials =
    type === "particulier"
      ? `${firstName.trim()[0] ?? ""}${lastName.trim()[0] ?? ""}`.toUpperCase()
      : (companyName.trim()[0] ?? "").toUpperCase();

  const isDirty =
    firstName.trim() !== "" ||
    lastName.trim() !== "" ||
    companyName.trim() !== "" ||
    phone.trim() !== "" ||
    email.trim() !== "" ||
    addresses.some((a) => a.trim() !== "") ||
    (note !== null && note.trim() !== "") ||
    selectedTags.length > 0;

  const canSave =
    type === "particulier"
      ? firstName.trim().length > 0
      : companyName.trim().length > 0;

  function handleCancel() {
    if (!isDirty) {
      router.back();
      return;
    }
    Alert.alert(
      "Supprimer les modifications ?",
      undefined,
      [
        { text: "Continuer la modification", style: "cancel" },
        {
          text: "Supprimer",
          style: "destructive",
          onPress: () => router.back(),
        },
      ],
      { cancelable: true }
    );
  }

  async function handleSave() {
    if (!canSave || saving) return;
    setSaving(true);

    const cleanedAddresses = addresses
      .map((a) => a.trim())
      .filter((a) => a.length > 0);

    const payload = {
      type,
      first_name:
        type === "particulier" ? firstName.trim() || undefined : undefined,
      last_name:
        type === "particulier" ? lastName.trim() || undefined : undefined,
      company_name:
        type === "entreprise" ? companyName.trim() || undefined : undefined,
      phone: phone.trim() || undefined,
      email: email.trim() || undefined,
      note: note?.trim() || undefined,
      color: avatarColor,
      addresses: cleanedAddresses.length > 0 ? cleanedAddresses : undefined,
      tag_ids: selectedTags.length > 0 ? selectedTags.map((t) => t.id) : undefined,
    };

    const { error } =
      isEditing && editingId !== null
        ? await api.contacts.update(editingId, payload)
        : await api.contacts.create(payload);

    setSaving(false);

    if (error) {
      Alert.alert("Impossible d'enregistrer", error);
      return;
    }

    invalidateContactsCache();
    router.back();
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={handleCancel} hitSlop={8}>
          <Text style={styles.headerCancel}>Annuler</Text>
        </Pressable>
        <Text style={styles.headerTitle}>
          {isEditing ? "Modifier le contact" : "Nouveau contact"}
        </Text>
        <Pressable
          onPress={handleSave}
          disabled={!canSave || saving}
          hitSlop={8}
        >
          <Text
            style={[
              styles.headerSave,
              (!canSave || saving) && styles.headerSaveDisabled,
            ]}
          >
            {saving ? "..." : "Enregistrer"}
          </Text>
        </Pressable>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          {/* Avatar */}
          <View style={styles.avatarSection}>
            <Pressable
              onPress={() => setAvatarPickerOpen((v) => !v)}
              style={[styles.avatar, { backgroundColor: avatarColor }]}
            >
              {avatarInitials ? (
                <Text style={styles.avatarInitials}>{avatarInitials}</Text>
              ) : (
                <Ionicons
                  name={
                    type === "particulier"
                      ? "person-outline"
                      : "business-outline"
                  }
                  size={32}
                  color={colors.white}
                />
              )}
              <View style={styles.avatarBadge}>
                <Ionicons
                  name={type === "particulier" ? "person" : "business"}
                  size={12}
                  color={avatarColor}
                />
              </View>
            </Pressable>

            {avatarPickerOpen && (
              <View style={styles.avatarColorRow}>
                {AVATAR_COLORS.map((color) => (
                  <Pressable
                    key={color}
                    onPress={() => {
                      setAvatarColor(color);
                      setAvatarPickerOpen(false);
                    }}
                    style={[
                      styles.avatarSwatch,
                      { backgroundColor: color },
                      avatarColor === color && styles.avatarSwatchActive,
                    ]}
                  >
                    {avatarColor === color && (
                      <Ionicons
                        name="checkmark"
                        size={14}
                        color={colors.white}
                      />
                    )}
                  </Pressable>
                ))}
              </View>
            )}
          </View>

          {/* Type segmented control */}
          <View style={styles.segmented}>
            <SegmentButton
              label="Particulier"
              active={type === "particulier"}
              onPress={() => setType("particulier")}
            />
            <SegmentButton
              label="Entreprise"
              active={type === "entreprise"}
              onPress={() => setType("entreprise")}
            />
          </View>

          {/* Identity fields */}
          <View style={styles.card}>
            {type === "particulier" ? (
              <>
                <FieldRow
                  ref={firstInputRef}
                  label="Prénom"
                  value={firstName}
                  onChangeText={setFirstName}
                  autoCapitalize="words"
                />
                <Divider />
                <FieldRow
                  label="Nom"
                  value={lastName}
                  onChangeText={setLastName}
                  autoCapitalize="words"
                />
              </>
            ) : (
              <FieldRow
                ref={firstInputRef}
                label="Nom de l'entreprise"
                value={companyName}
                onChangeText={setCompanyName}
                autoCapitalize="words"
              />
            )}
          </View>

          {/* Contact fields */}
          <View style={styles.card}>
            <FieldRow
              label="Téléphone"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
            />
            <Divider />
            <FieldRow
              label="Email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          {/* Addresses */}
          {addresses.length > 0 && (
            <View style={styles.card}>
              {addresses.map((address, index) => (
                <View key={index}>
                  {index > 0 && <Divider />}
                  <View style={styles.addressRow}>
                    <View style={styles.addressIcon}>
                      <Ionicons
                        name="location-outline"
                        size={20}
                        color={colors.medium}
                      />
                    </View>
                    <TextInput
                      style={styles.addressInput}
                      value={address}
                      onChangeText={(text) => updateAddress(index, text)}
                      onFocus={() => {
                        setFocusedAddressIndex(index);
                        fetchSuggestions(address);
                      }}
                      onBlur={() => {
                        // Small delay so the suggestion tap can register first
                        setTimeout(() => {
                          setFocusedAddressIndex((current) =>
                            current === index ? null : current
                          );
                          setSuggestions([]);
                        }, 150);
                      }}
                      placeholder="Numéro, rue, code postal, ville"
                      placeholderTextColor={colors.light}
                      multiline
                      autoCapitalize="words"
                    />
                    <Pressable
                      onPress={() => removeAddress(index)}
                      hitSlop={10}
                      style={styles.addressRemove}
                    >
                      <Ionicons
                        name="close-circle"
                        size={22}
                        color={colors.light}
                      />
                    </Pressable>
                  </View>

                  {focusedAddressIndex === index && suggestions.length > 0 && (
                    <View style={styles.suggestions}>
                      {suggestions.map((label, i) => (
                        <Pressable
                          key={`${label}-${i}`}
                          style={({ pressed }) => [
                            styles.suggestionRow,
                            pressed && { backgroundColor: colors.primaryPale },
                          ]}
                          onPress={() => selectSuggestion(label)}
                        >
                          <Ionicons
                            name="navigate-outline"
                            size={16}
                            color={colors.primary}
                          />
                          <Text style={styles.suggestionText} numberOfLines={2}>
                            {label}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  )}
                </View>
              ))}
              <Divider />
              <AddRow
                icon="add"
                label="Ajouter une adresse"
                onPress={addAddress}
              />
            </View>
          )}

          {/* Note */}
          {note !== null && (
            <View style={styles.card}>
              <View style={styles.noteRow}>
                <View style={styles.noteHeader}>
                  <Ionicons
                    name="document-text-outline"
                    size={18}
                    color={colors.medium}
                  />
                  <Text style={styles.noteHeaderLabel}>Note</Text>
                  <Pressable
                    onPress={() => setNote(null)}
                    hitSlop={10}
                    style={{ marginLeft: "auto" }}
                  >
                    <Ionicons
                      name="close-circle"
                      size={22}
                      color={colors.light}
                    />
                  </Pressable>
                </View>
                <TextInput
                  style={styles.noteInput}
                  value={note}
                  onChangeText={setNote}
                  placeholder="Ex. Recommandé par M. Martin, paie en espèces…"
                  placeholderTextColor={colors.light}
                  multiline
                  autoFocus
                  textAlignVertical="top"
                />
              </View>
            </View>
          )}

          {/* Tags */}
          {(selectedTags.length > 0 || tagPickerOpen) && (
            <View style={styles.card}>
              <View style={styles.tagsHeader}>
                <Ionicons
                  name="pricetag-outline"
                  size={18}
                  color={colors.medium}
                />
                <Text style={styles.tagsHeaderLabel}>Tags</Text>
                {tagPickerOpen && (
                  <Pressable
                    onPress={closeTagPicker}
                    hitSlop={10}
                    style={{ marginLeft: "auto" }}
                  >
                    <Ionicons
                      name="close-circle"
                      size={22}
                      color={colors.light}
                    />
                  </Pressable>
                )}
              </View>

              {selectedTags.length > 0 && (
                <View style={styles.tagsPills}>
                  {selectedTags.map((tag) => (
                    <View
                      key={tag.id}
                      style={[styles.pill, { backgroundColor: tag.color }]}
                    >
                      <Text style={styles.pillText}>{tag.name}</Text>
                      <Pressable
                        onPress={() => removeTag(tag.id)}
                        hitSlop={6}
                      >
                        <Ionicons
                          name="close"
                          size={14}
                          color={colors.white}
                        />
                      </Pressable>
                    </View>
                  ))}
                </View>
              )}

              {tagPickerOpen && (
                <View style={styles.tagPicker}>
                  <View style={styles.tagSearchBar}>
                    <Ionicons
                      name="search"
                      size={16}
                      color={colors.medium}
                    />
                    <TextInput
                      style={styles.tagSearchInput}
                      placeholder="Rechercher ou créer un tag"
                      placeholderTextColor={colors.light}
                      value={tagQuery}
                      onChangeText={setTagQuery}
                      autoFocus
                      autoCapitalize="none"
                      autoCorrect={false}
                    />
                  </View>

                  {tagResults.length > 0 && (
                    <View style={styles.tagResults}>
                      {tagResults.map((tag) => (
                        <Pressable
                          key={tag.id}
                          style={({ pressed }) => [
                            styles.tagResultRow,
                            pressed && {
                              backgroundColor: colors.primaryPale,
                            },
                          ]}
                          onPress={() => toggleTag(tag)}
                        >
                          <View
                            style={[
                              styles.tagDot,
                              { backgroundColor: tag.color },
                            ]}
                          />
                          <Text style={styles.tagResultText}>{tag.name}</Text>
                        </Pressable>
                      ))}
                    </View>
                  )}

                  {tagQuery.trim().length > 0 &&
                    !tagResults.some(
                      (t) =>
                        t.name.toLowerCase() ===
                        tagQuery.trim().toLowerCase()
                    ) && (
                      <View style={styles.tagCreateBlock}>
                        <Text style={styles.tagCreateLabel}>
                          Couleur du tag
                        </Text>
                        <View style={styles.colorRow}>
                          {TAG_COLORS.map((color) => (
                            <Pressable
                              key={color}
                              onPress={() => setPendingColor(color)}
                              style={[
                                styles.colorSwatch,
                                { backgroundColor: color },
                                pendingColor === color &&
                                  styles.colorSwatchActive,
                              ]}
                            >
                              {pendingColor === color && (
                                <Ionicons
                                  name="checkmark"
                                  size={16}
                                  color={colors.white}
                                />
                              )}
                            </Pressable>
                          ))}
                        </View>
                        <Pressable
                          onPress={handleCreateTag}
                          style={({ pressed }) => [
                            styles.tagCreateButton,
                            pressed && { opacity: 0.85 },
                          ]}
                        >
                          <Ionicons
                            name="add"
                            size={18}
                            color={colors.white}
                          />
                          <Text style={styles.tagCreateButtonText}>
                            Créer « {tagQuery.trim()} »
                          </Text>
                        </Pressable>
                      </View>
                    )}
                </View>
              )}
            </View>
          )}

          {/* Add-more rows */}
          <View style={styles.card}>
            {addresses.length === 0 && (
              <>
                <AddRow
                  icon="location-outline"
                  label="Ajouter une adresse"
                  onPress={addAddress}
                />
                <Divider />
              </>
            )}
            {note === null && (
              <>
                <AddRow
                  icon="document-text-outline"
                  label="Ajouter une note"
                  onPress={() => setNote("")}
                />
                <Divider />
              </>
            )}
            {!tagPickerOpen && (
              <AddRow
                icon="pricetag-outline"
                label={selectedTags.length > 0 ? "Modifier les tags" : "Ajouter un tag"}
                onPress={openTagPicker}
              />
            )}
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

/* ---------------- Subcomponents ---------------- */

function SegmentButton({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.segmentButton, active && styles.segmentButtonActive]}
    >
      <Text
        style={[
          styles.segmentLabel,
          active && styles.segmentLabelActive,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

type FieldRowProps = {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  keyboardType?: "default" | "phone-pad" | "email-address";
  autoCapitalize?: "none" | "words" | "sentences";
};

const FieldRow = forwardRef<TextInput, FieldRowProps>(function FieldRow(
  { label, value, onChangeText, keyboardType, autoCapitalize },
  ref
) {
  return (
    <View style={styles.fieldRow}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        ref={ref}
        style={styles.fieldInput}
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        placeholderTextColor={colors.light}
      />
    </View>
  );
});

function AddRow({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress?: () => void;
}) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.addRow,
        pressed && { opacity: 0.6 },
      ]}
      onPress={onPress}
    >
      <Ionicons name={icon} size={22} color={colors.primary} />
      <Text style={styles.addLabel}>{label}</Text>
    </Pressable>
  );
}

function Divider() {
  return <View style={styles.divider} />;
}

/* ---------------- Styles ---------------- */

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.page,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 12,
    backgroundColor: colors.page,
  },
  headerCancel: {
    fontSize: 17,
    color: colors.medium,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: colors.dark,
  },
  headerSave: {
    fontSize: 17,
    fontWeight: "700",
    color: colors.primary,
  },
  headerSaveDisabled: {
    color: colors.light,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingBottom: 60,
  },
  avatarSection: {
    alignItems: "center",
    paddingVertical: 16,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarColorRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: colors.white,
    borderRadius: 14,
  },
  avatarSwatch: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarSwatchActive: {
    borderWidth: 2,
    borderColor: colors.dark,
  },
  avatarInitials: {
    color: colors.white,
    fontSize: 30,
    fontWeight: "700",
    letterSpacing: 1,
  },
  avatarBadge: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.page,
    justifyContent: "center",
    alignItems: "center",
  },
  segmented: {
    flexDirection: "row",
    backgroundColor: colors.white,
    borderRadius: 10,
    padding: 4,
    marginTop: 8,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: colors.border,
  },
  segmentButton: {
    flex: 1,
    height: 36,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  segmentButtonActive: {
    backgroundColor: colors.primary,
  },
  segmentLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.medium,
  },
  segmentLabelActive: {
    color: colors.white,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 14,
    overflow: "hidden",
    marginBottom: 24,
  },
  fieldRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    minHeight: 48,
  },
  fieldLabel: {
    fontSize: 15,
    color: colors.medium,
    width: 100,
  },
  fieldInput: {
    flex: 1,
    fontSize: 17,
    color: colors.dark,
    paddingVertical: 14,
  },
  divider: {
    height: 0.5,
    backgroundColor: colors.border,
    marginLeft: 18,
  },
  addRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  addLabel: {
    fontSize: 16,
    color: colors.primary,
    fontWeight: "600",
  },
  addressRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingHorizontal: 18,
    paddingVertical: 14,
    gap: 12,
  },
  addressIcon: {
    paddingTop: 2,
  },
  addressInput: {
    flex: 1,
    fontSize: 16,
    color: colors.dark,
    lineHeight: 22,
    minHeight: 22,
    padding: 0,
  },
  addressRemove: {
    paddingTop: 2,
  },
  suggestions: {
    backgroundColor: colors.primaryPale,
    borderTopWidth: 0.5,
    borderTopColor: colors.border,
  },
  suggestionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  suggestionText: {
    flex: 1,
    fontSize: 14,
    color: colors.dark,
    lineHeight: 19,
  },
  noteRow: {
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  noteHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  noteHeaderLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.medium,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  noteInput: {
    fontSize: 16,
    color: colors.dark,
    lineHeight: 22,
    minHeight: 80,
    padding: 0,
  },
  tagsHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 10,
  },
  tagsHeaderLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.medium,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  tagsPills: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    paddingHorizontal: 18,
    paddingBottom: 14,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingLeft: 12,
    paddingRight: 8,
    paddingVertical: 6,
    borderRadius: 14,
  },
  pillText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.white,
  },
  tagPicker: {
    paddingHorizontal: 18,
    paddingBottom: 14,
    borderTopWidth: 0.5,
    borderTopColor: colors.border,
    paddingTop: 14,
  },
  tagSearchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.page,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 40,
  },
  tagSearchInput: {
    flex: 1,
    fontSize: 15,
    color: colors.dark,
    paddingVertical: 0,
  },
  tagResults: {
    marginTop: 10,
  },
  tagResultRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: 8,
  },
  tagDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  tagResultText: {
    fontSize: 15,
    color: colors.dark,
  },
  tagCreateBlock: {
    marginTop: 14,
  },
  tagCreateLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.medium,
    textTransform: "uppercase",
    letterSpacing: 0.4,
    marginBottom: 8,
  },
  colorRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 14,
  },
  colorSwatch: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  colorSwatchActive: {
    borderWidth: 2,
    borderColor: colors.dark,
  },
  tagCreateButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 12,
  },
  tagCreateButtonText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: "700",
  },
});
