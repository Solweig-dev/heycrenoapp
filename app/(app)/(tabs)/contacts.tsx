import { useCallback, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../../../lib/colors";
import { SCREEN_TOP_PADDING, TAB_BAR_HEIGHT } from "../../../lib/layout";
import { api, type ApiContact } from "../../../lib/api";
import { getContactDisplayName } from "../../../lib/contactFormat";
import {
  getCachedContacts,
  isContactsCacheStale,
  setCachedContacts,
} from "../../../lib/contactsCache";
import EmptyState from "../../../components/EmptyState";
import ContactRow from "../../../components/ContactRow";
import SectionIndex from "../../../components/SectionIndex";

type TypeFilter = "all" | "particulier" | "entreprise";

const FILTERS: { value: TypeFilter; label: string }[] = [
  { value: "all", label: "Tous" },
  { value: "particulier", label: "Particuliers" },
  { value: "entreprise", label: "Entreprises" },
];

type Section = {
  title: string;
  data: ApiContact[];
};

/** Bucket key for a contact: first letter of display name (uppercase, accents stripped) or "#". */
function bucketLetter(contact: ApiContact): string {
  const name = getContactDisplayName(contact);
  if (!name || name === "Sans nom") return "#";
  const first = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")[0]
    ?.toUpperCase();
  if (!first) return "#";
  return /[A-Z]/.test(first) ? first : "#";
}

export default function ContactsScreen() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const initialCache = getCachedContacts();
  const [contacts, setContacts] = useState<ApiContact[]>(initialCache ?? []);
  const [loading, setLoading] = useState(initialCache === null);
  const [refreshing, setRefreshing] = useState(false);
  const sectionListRef = useRef<SectionList<ApiContact, Section>>(null);

  const fetchContacts = useCallback(async (withSpinner = false) => {
    if (withSpinner) setLoading(true);
    const { data, error } = await api.contacts.list({ per_page: 500 });
    if (!error && data?.data) {
      setContacts(data.data);
      setCachedContacts(data.data);
    }
    setLoading(false);
    setRefreshing(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      const cached = getCachedContacts();
      if (cached === null || isContactsCacheStale()) {
        fetchContacts(cached === null);
      } else {
        setContacts(cached);
      }
    }, [fetchContacts])
  );

  function onRefresh() {
    setRefreshing(true);
    fetchContacts();
  }

  // Filter (type + search) — instant, local
  const filteredContacts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return contacts.filter((c) => {
      if (typeFilter !== "all" && c.type !== typeFilter) return false;
      if (!q) return true;
      const haystack = [
        c.first_name,
        c.last_name,
        c.company_name,
        c.phone,
        c.email,
        ...(c.addresses?.map((a) => a.full_address) ?? []),
        ...(c.tags?.map((t) => t.name) ?? []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [contacts, search, typeFilter]);

  // Group into alphabetical sections, then sort
  const sections = useMemo<Section[]>(() => {
    const buckets = new Map<string, ApiContact[]>();
    for (const contact of filteredContacts) {
      const key = bucketLetter(contact);
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key)!.push(contact);
    }
    const collator = new Intl.Collator("fr", { sensitivity: "base" });
    const result: Section[] = Array.from(buckets.entries())
      .map(([title, data]) => ({
        title,
        data: data.sort((a, b) =>
          collator.compare(getContactDisplayName(a), getContactDisplayName(b))
        ),
      }))
      .sort((a, b) => {
        if (a.title === "#") return 1;
        if (b.title === "#") return -1;
        return a.title.localeCompare(b.title);
      });
    return result;
  }, [filteredContacts]);

  const availableLetters = useMemo(
    () => new Set(sections.map((s) => s.title)),
    [sections]
  );

  function scrollToLetter(letter: string) {
    const sectionIndex = sections.findIndex((s) => s.title === letter);
    if (sectionIndex === -1) return;
    sectionListRef.current?.scrollToLocation({
      sectionIndex,
      itemIndex: 0,
      animated: true,
      viewOffset: 8,
    });
  }

  const totalCount = filteredContacts.length;
  const isEmpty = !loading && totalCount === 0;

  const counterLabel = useMemo(() => {
    const word =
      typeFilter === "particulier"
        ? totalCount > 1
          ? "particuliers"
          : "particulier"
        : typeFilter === "entreprise"
        ? totalCount > 1
          ? "entreprises"
          : "entreprise"
        : totalCount > 1
        ? "contacts"
        : "contact";
    return `${totalCount} ${word}`;
  }, [totalCount, typeFilter]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>Contacts</Text>
          {!loading && <Text style={styles.counter}>{counterLabel}</Text>}
        </View>

        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color={colors.medium} />
          <TextInput
            style={styles.searchInput}
            placeholder="Rechercher un contact"
            placeholderTextColor={colors.light}
            value={search}
            onChangeText={setSearch}
            autoCorrect={false}
            autoCapitalize="none"
          />
          {search ? (
            <Pressable onPress={() => setSearch("")} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={colors.light} />
            </Pressable>
          ) : null}
        </View>

        <View style={styles.filterRow}>
          {FILTERS.map((f) => {
            const active = typeFilter === f.value;
            return (
              <Pressable
                key={f.value}
                onPress={() => setTypeFilter(f.value)}
                style={[styles.filterChip, active && styles.filterChipActive]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    active && styles.filterChipTextActive,
                  ]}
                >
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : isEmpty ? (
        <EmptyState
          icon="people-outline"
          title={search || typeFilter !== "all" ? "Aucun résultat" : "Aucun contact"}
          text={
            search || typeFilter !== "all"
              ? "Essayez avec un autre nom, numéro ou filtre."
              : "Ajoutez votre premier client pour commencer à organiser votre carnet d'adresses."
          }
        />
      ) : (
        <View style={styles.listWrapper}>
          <SectionList
            ref={sectionListRef}
            sections={sections}
            keyExtractor={(item) => String(item.id)}
            renderItem={({ item }) => (
              <ContactRow
                contact={item}
                onPress={() => router.push(`/(app)/contact/${item.id}`)}
              />
            )}
            renderSectionHeader={({ section }) => (
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionHeaderText}>{section.title}</Text>
              </View>
            )}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            SectionSeparatorComponent={() => <View style={styles.sectionGap} />}
            stickySectionHeadersEnabled={false}
            contentContainerStyle={styles.list}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={colors.primary}
              />
            }
            showsVerticalScrollIndicator={false}
          />
          <SectionIndex
            availableLetters={availableLetters}
            onLetterPress={scrollToLetter}
          />
        </View>
      )}

      <Pressable
        style={({ pressed }) => [styles.fab, pressed && styles.fabPressed]}
        onPress={() => router.push("/(app)/contact-new")}
      >
        <Ionicons name="add" size={24} color={colors.white} />
        <Text style={styles.fabLabel}>Ajouter</Text>
      </Pressable>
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
    marginBottom: 16,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 10,
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: colors.dark,
  },
  counter: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.medium,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 44,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: colors.dark,
    paddingVertical: 0,
  },
  filterRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.medium,
  },
  filterChipTextActive: {
    color: colors.white,
  },
  listWrapper: {
    flex: 1,
  },
  list: {
    paddingHorizontal: 16,
    paddingRight: 28, // leave room for the section index
    paddingBottom: TAB_BAR_HEIGHT + 100,
  },
  sectionHeader: {
    paddingHorizontal: 4,
    paddingTop: 12,
    paddingBottom: 6,
  },
  sectionHeaderText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.medium,
    letterSpacing: 0.5,
  },
  separator: {
    height: 8,
  },
  sectionGap: {
    height: 0,
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  fab: {
    position: "absolute",
    right: 16,
    bottom: TAB_BAR_HEIGHT + 16,
    height: 56,
    paddingHorizontal: 20,
    borderRadius: 16,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  fabPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.97 }],
  },
  fabLabel: {
    color: colors.white,
    fontSize: 16,
    fontWeight: "700",
  },
});
