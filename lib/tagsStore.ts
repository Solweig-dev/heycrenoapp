import { api, type ApiTag } from "./api";

/**
 * Tag store backed by the Laravel API.
 * Mirrors the original local-store interface so the modal didn't need to change.
 */

export type Tag = ApiTag;

// 6 predefined colors aligned with HeyCreno's palette
export const TAG_COLORS = [
  "#2D5A3D", // green primary
  "#1976D2", // blue
  "#F57C00", // orange
  "#D32F2F", // red
  "#7B1FA2", // purple
  "#607D8B", // slate
];

function sortByName(tags: Tag[]): Tag[] {
  return [...tags].sort((a, b) =>
    a.name.localeCompare(b.name, "fr", { sensitivity: "base" })
  );
}

export async function listTags(): Promise<Tag[]> {
  const { data, error } = await api.tags.list();
  if (error || !data?.data) return [];
  return sortByName(data.data);
}

export async function searchTags(query: string): Promise<Tag[]> {
  const tags = await listTags();
  const q = query.trim().toLowerCase();
  if (!q) return tags;
  return tags.filter((t) => t.name.toLowerCase().includes(q));
}

export async function createTag(name: string, color: string): Promise<Tag> {
  const trimmed = name.trim();
  if (!trimmed) throw new Error("Tag name cannot be empty");

  const { data, error } = await api.tags.create(trimmed, color);
  if (error || !data) {
    throw new Error(error ?? "Impossible de créer le tag");
  }
  return data;
}
