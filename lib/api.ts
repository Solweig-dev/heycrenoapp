import { supabase } from "./supabase";

const API_URL = "http://localhost:8000/api";

export type ApiResult<T> = {
  data?: T;
  error?: string;
  status: number;
};

async function getToken(): Promise<string | null> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session?.access_token ?? null;
}

async function request<T>(
  method: string,
  path: string,
  body?: Record<string, unknown>
): Promise<ApiResult<T>> {
  const token = await getToken();

  if (!token) {
    return { error: "Non connecté", status: 401 };
  }

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  // 204 No Content (delete) → no body
  if (res.status === 204) {
    return { status: res.status };
  }

  let json: unknown = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }

  if (!res.ok) {
    const err = json as { errors?: Record<string, string[]>; message?: string };
    if (err?.errors) {
      const firstError = Object.values(err.errors).flat()[0] as string;
      return { error: firstError, status: res.status };
    }
    return {
      error: err?.message || "Une erreur est survenue",
      status: res.status,
    };
  }

  return { data: json as T, status: res.status };
}

/**
 * Wrapper for endpoints that return a single resource wrapped as { data: T }.
 * Returns the unwrapped resource directly.
 */
async function requestResource<T>(
  method: string,
  path: string,
  body?: Record<string, unknown>
): Promise<ApiResult<T>> {
  const result = await request<{ data: T }>(method, path, body);
  return {
    ...result,
    data: result.data?.data,
  };
}

/* ----------------- Types ----------------- */

export type ApiTag = {
  id: number;
  name: string;
  color: string;
};

export type ApiAddress = {
  id: number;
  full_address: string;
  position: number;
};

export type ApiContact = {
  id: number;
  type: "particulier" | "entreprise";
  first_name: string | null;
  last_name: string | null;
  company_name: string | null;
  phone: string | null;
  email: string | null;
  note: string | null;
  color: string;
  addresses?: ApiAddress[];
  tags?: ApiTag[];
  created_at: string;
  updated_at: string;
};

export type ApiUser = {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  professional_activity: string;
  city: string;
  postal_code: string;
  intervention_radius_km: number;
  onboarding_completed_at: string | null;
};

export type Paginated<T> = {
  data: T[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
};

export type CreateContactPayload = {
  type: "particulier" | "entreprise";
  first_name?: string;
  last_name?: string;
  company_name?: string;
  phone?: string;
  email?: string;
  note?: string;
  color: string;
  addresses?: string[];
  tag_ids?: number[];
};

export type ContactListParams = {
  q?: string;
  type?: string;
  tag_id?: number;
  page?: number;
  per_page?: number;
};

function buildQueryString(params?: Record<string, string | number | undefined>): string {
  if (!params) return "";
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") qs.set(key, String(value));
  }
  const s = qs.toString();
  return s ? `?${s}` : "";
}

/* ----------------- API ----------------- */

export const api = {
  // Auth / profile
  onboarding: (data: {
    first_name: string;
    last_name: string;
    professional_activity: string;
    city: string;
    postal_code: string;
    intervention_radius_km: number;
  }) => request<{ user: ApiUser; message?: string }>("POST", "/onboarding", data),

  me: () => request<ApiUser>("GET", "/me"),

  updateProfile: (data: Partial<ApiUser>) =>
    request<ApiUser>("PUT", "/me", data),

  // Contacts
  contacts: {
    list: (params?: ContactListParams) =>
      request<Paginated<ApiContact>>("GET", `/contacts${buildQueryString(params)}`),

    get: (id: number) => requestResource<ApiContact>("GET", `/contacts/${id}`),

    create: (payload: CreateContactPayload) =>
      requestResource<ApiContact>("POST", "/contacts", payload),

    update: (id: number, payload: Partial<CreateContactPayload>) =>
      requestResource<ApiContact>("PUT", `/contacts/${id}`, payload),

    delete: (id: number) => request<void>("DELETE", `/contacts/${id}`),
  },

  // Tags
  tags: {
    list: () => request<{ data: ApiTag[] }>("GET", "/tags"),

    create: (name: string, color: string) =>
      requestResource<ApiTag>("POST", "/tags", { name, color }),

    update: (id: number, payload: { name?: string; color?: string }) =>
      requestResource<ApiTag>("PUT", `/tags/${id}`, payload),

    delete: (id: number) => request<void>("DELETE", `/tags/${id}`),
  },
};
