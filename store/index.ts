import { mockApiRequest } from "./mock-api";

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

/** Keeps the existing endpoint contract while serving demo data locally. */
export async function apiRequest<T = unknown>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  if (!path.startsWith("/")) {
    throw new ApiError("Invalid API path: must start with /", 0, "INVALID_API_PATH");
  }
  try {
    return await mockApiRequest<T>(path, options);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof Error && error.name === "AbortError") throw error;
    const mockError = isRecord(error) ? error : {};
    throw new ApiError(
      error instanceof Error ? error.message : "The local demo request could not be completed.",
      typeof mockError.status === "number" ? mockError.status : 500,
      typeof mockError.code === "string" ? mockError.code : "LOCAL_DEMO_ERROR",
      mockError.details,
      "local-demo",
    );
  }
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
