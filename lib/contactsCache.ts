import type { ApiContact } from "./api";

/**
 * In-memory cache for the contacts list.
 * Lives for the duration of the app session (cleared on app restart).
 *
 * Used by the Contacts screen to avoid re-fetching on every navigation.
 * Invalidated explicitly after a contact is created/updated/deleted.
 */

let cache: ApiContact[] | null = null;
let stale = false;

export function getCachedContacts(): ApiContact[] | null {
  return cache;
}

export function setCachedContacts(contacts: ApiContact[]): void {
  cache = contacts;
  stale = false;
}

export function invalidateContactsCache(): void {
  stale = true;
}

export function isContactsCacheStale(): boolean {
  return stale;
}

export function clearContactsCache(): void {
  cache = null;
  stale = false;
}
