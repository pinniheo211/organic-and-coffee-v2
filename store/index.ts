export type HttpMethod = "GET" | "POST" | "PATCH" | "DELETE" | "PUT";

export interface RequestOptions {
  method?: HttpMethod;
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
  signal?: AbortSignal;
  idempotencyKey?: string;
  version?: number;
  headers?: Record<string, string>;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
    public readonly details?: unknown,
    public readonly requestId?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export interface ApiEnvelope<T> {
  data: T;
  requestId: string;
}

export function unwrapApiData<T>(response: unknown): T {
  if (!isRecord(response) || !("data" in response) || typeof response.requestId !== "string") {
    throw new ApiError("The server returned an invalid response.", 0, "INVALID_RESPONSE");
  }
  return response.data as T;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const TOKEN_COOKIE_KEY = "auth_token";
const AUTH_COOKIE_KEYS = [
  TOKEN_COOKIE_KEY,
  "accessToken",
  "access_token",
  "token",
  "jwt",
  "om_session_dev",
  "om_session",
  "__Host-om_session",
  "session",
];

// In-memory JWT token storage with localStorage and cookie synchronization
let activeAccessToken: string | null = null;

export function setAccessToken(token: string | null) {
  activeAccessToken = token;

  if (typeof window !== "undefined") {
    if (token) {
      try {
        localStorage.setItem(TOKEN_COOKIE_KEY, token);
      } catch {
        // Ignore localStorage quota or privacy errors
      }
      // Set cookie for Next.js proxy/middleware (valid for 7 days)
      document.cookie = `${TOKEN_COOKIE_KEY}=${encodeURIComponent(token)}; path=/; max-age=604800; SameSite=Lax`;
    } else {
      try {
        localStorage.removeItem(TOKEN_COOKIE_KEY);
      } catch {
        // Ignore errors
      }
      for (const cookieName of AUTH_COOKIE_KEYS) {
        document.cookie = `${cookieName}=; path=/; max-age=0; SameSite=Lax`;
      }
    }
  }
}

export function getAccessToken(): string | null {
  if (activeAccessToken) return activeAccessToken;

  if (typeof window !== "undefined") {
    try {
      const stored = localStorage.getItem(TOKEN_COOKIE_KEY);
      if (stored) {
        activeAccessToken = stored;
        return stored;
      }
    } catch {
      // Ignore errors
    }

    const match = document.cookie.match(new RegExp(`(?:^|; )${TOKEN_COOKIE_KEY}=([^;]*)`));
    if (match?.[1]) {
      const decoded = decodeURIComponent(match[1]);
      activeAccessToken = decoded;
      return decoded;
    }
  }

  return null;
}

export function getApiBaseUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "");
  if (envUrl) return envUrl;
  return "http://localhost:4000/api/v1";
}

/**
 * Universal typed API request helper.
 * Attaches JWT Bearer token when available.
 * Uses credentials: "include" to send refresh-token cookie automatically.
 */
export async function apiRequest<T = unknown>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const baseUrl = getApiBaseUrl();

  if (!path.startsWith("/")) {
    throw new ApiError("Invalid API path: must start with /", 0, "INVALID_API_PATH");
  }

  const {
    method = "GET",
    query,
    body,
    signal,
    idempotencyKey,
    version,
    headers: customHeaders = {},
  } = options;

  const headers = new Headers({
    Accept: "application/json",
    ...customHeaders,
  });

  // Attach JWT access token if available
  const accessToken = getAccessToken();
  if (accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }

  if (body !== undefined && !(body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  if (idempotencyKey) {
    headers.set("Idempotency-Key", idempotencyKey);
  }

  if (version !== undefined) {
    headers.set("If-Match", String(version));
  }

  const search = new URLSearchParams();
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null) {
        search.set(key, String(value));
      }
    }
  }

  const queryString = search.toString();
  const url = `${baseUrl}${path}${queryString ? `?${queryString}` : ""}`;

  let requestBody: BodyInit | undefined;
  if (body !== undefined) {
    requestBody = body instanceof FormData ? body : JSON.stringify(body);
  }

  const response = await fetch(url, {
    method,
    headers,
    credentials: "include", // send refresh-token cookie
    cache: "no-store",
    body: requestBody,
    signal,
  });

  if (response.status === 204) {
    return null as T;
  }

  const text = await response.text();
  let payload: unknown;
  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    throw new ApiError(
      "The server returned an unexpected response format.",
      response.status,
      "INVALID_RESPONSE",
    );
  }

  if (!response.ok) {
    // On 401, clear stored credentials and redirect to login.
    // Only redirect if there was a token (session expired), not on every unauthenticated request.
    if (response.status === 401) {
      const hadToken = Boolean(getAccessToken());
      setAccessToken(null);
      if (typeof window !== "undefined") {
        // Redirect to login only when a stored token just expired (not a fresh unauthenticated visit)
        // and we're not already on the login page.
        if (hadToken && window.location.pathname !== "/login") {
          window.location.href = "/login";
        }
      }
    }

    const errorObj = isRecord(payload) && isRecord(payload.error) ? payload.error : null;
    const fallbackMessage =
      isRecord(payload) && typeof payload.message === "string"
        ? payload.message
        : "The request could not be completed.";

    throw new ApiError(
      typeof errorObj?.message === "string" ? errorObj.message : fallbackMessage,
      response.status,
      typeof errorObj?.code === "string"
        ? errorObj.code
        : isRecord(payload) && typeof payload.code === "string"
          ? payload.code
          : undefined,
      errorObj?.details ?? (isRecord(payload) ? payload.details : undefined),
      isRecord(payload) && typeof payload.requestId === "string"
        ? payload.requestId
        : undefined,
    );
  }

  return payload as T;
}

/**
 * React Query retry policy: retry only on network errors or 5xx server issues.
 * Never retry on 401/403/422 or client errors.
 */
export function retryApiQuery(failureCount: number, error: Error): boolean {
  if (error.name === "AbortError") return false;
  if (error instanceof ApiError && (error.status < 500 || error.code === "INVALID_RESPONSE")) {
    return false;
  }
  return failureCount < 2;
}

export * from "./types";
export * from "./validations";
