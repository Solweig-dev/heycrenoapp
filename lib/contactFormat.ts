import type { ApiContact } from "./api";

/**
 * Returns the human-readable name for a contact.
 * Falls back to "Sans nom" if no name fields are filled.
 */
export function getContactDisplayName(contact: {
  type: ApiContact["type"];
  first_name?: string | null;
  last_name?: string | null;
  company_name?: string | null;
}): string {
  if (contact.type === "entreprise") {
    return contact.company_name?.trim() || "Sans nom";
  }
  const parts = [contact.first_name, contact.last_name]
    .map((s) => s?.trim())
    .filter((s): s is string => Boolean(s));
  return parts.join(" ") || "Sans nom";
}

/**
 * Returns the up-to-2 uppercase initials for a contact's avatar.
 */
export function getContactInitials(contact: {
  type: ApiContact["type"];
  first_name?: string | null;
  last_name?: string | null;
  company_name?: string | null;
}): string {
  if (contact.type === "entreprise") {
    return (contact.company_name?.trim()[0] ?? "?").toUpperCase();
  }
  return `${contact.first_name?.trim()[0] ?? ""}${
    contact.last_name?.trim()[0] ?? ""
  }`.toUpperCase();
}

/**
 * Removes whitespace from a phone number for use in `tel:` / `sms:` links.
 */
export function cleanPhone(phone: string): string {
  return phone.replace(/\s/g, "");
}
