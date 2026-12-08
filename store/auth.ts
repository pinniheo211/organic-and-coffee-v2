"use client";

import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { ApiError, apiRequest, setAccessToken, unwrapApiData, type ApiEnvelope } from "./index";
import type {
  AuthResponse,
  ChangePasswordInput,
  CreateAddressInput,
  CustomerAddress,
  ForgotPasswordInput,
  LoginInput,
  MfaChallengeVerifyInput,
  ProfileResponse,
  RegisterInput,
  ResendVerificationInput,
  ResetPasswordInput,
  SessionState,
  UpdateProfileInput,
  User,
  VerifyEmailInput,
} from "./types/auth";
import type { MyOrdersPage, Order } from "./types/order";

export const authKeys = {
  all: ["auth"] as const,
  session: () => [...authKeys.all, "session"] as const,
  profile: () => [...authKeys.all, "profile"] as const,
  addresses: () => [...authKeys.all, "addresses"] as const,
  myOrders: (page = 1, pageSize = 5) => [...authKeys.all, "my-orders", page, pageSize] as const,
};

/**
 * Query options for fetching current session / authentication state.
 * With JWT the server validates the access token from Authorization header.
 */
export const sessionQueryOptions = () =>
  queryOptions({
    queryKey: authKeys.session(),
    queryFn: ({ signal }) => apiRequest<SessionState>("/session", { signal }),
    staleTime: 60 * 1000,
  });

export function useSessionQuery() {
  return useQuery(sessionQueryOptions());
}

/**
 * Hook to log in with email and password.
 * Stores the returned JWT access token in memory.
 */
export function useLoginMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (credentials: LoginInput) => {
      const response = await apiRequest<AuthResponse>("/auth/login", {
        method: "POST",
        body: credentials,
      });
      // Persist access token in memory for subsequent requests
      if (response?.accessToken) {
        setAccessToken(response.accessToken);
      }
      return response;
    },
    onSuccess: async (response) => {
      if (response?.user) {
        queryClient.setQueryData(authKeys.session(), {
          authenticated: true,
          user: response.user,
        });
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: authKeys.session() }),
        queryClient.invalidateQueries({ queryKey: authKeys.profile() }),
        queryClient.invalidateQueries({ queryKey: ["cart"] }),
      ]);
    },
  });
}

/**
 * Hook to register a new customer account.
 */
export function useRegisterMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: RegisterInput) => {
      const { confirmPassword, ...payload } = data;
      return apiRequest<{ message?: string }>("/auth/register", {
        method: "POST",
        body: payload,
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: authKeys.session() });
    },
  });
}

/**
 * Hook to verify email with token.
 */
export function useVerifyEmailMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: VerifyEmailInput) => {
      return apiRequest<{ message?: string }>("/auth/verify-email", {
        method: "POST",
        body: data,
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: authKeys.session() });
    },
  });
}

/**
 * Hook to resend email verification link.
 */
export function useResendVerificationMutation() {
  return useMutation({
    mutationFn: async (data: ResendVerificationInput) => {
      return apiRequest<{ message?: string }>("/auth/resend-verification", {
        method: "POST",
        body: data,
      });
    },
  });
}

/**
 * Hook to verify MFA challenge.
 * Stores returned JWT access token in memory.
 */
export function useMfaVerifyMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: MfaChallengeVerifyInput) => {
      const response = await apiRequest<AuthResponse>("/auth/mfa/challenge-verify", {
        method: "POST",
        body: data,
      });
      if (response?.accessToken) {
        setAccessToken(response.accessToken);
      }
      return response;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: authKeys.all });
    },
  });
}

/**
 * Hook to log out current session.
 * Clears the in-memory JWT access token.
 */
export function useLogoutMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      try {
        await apiRequest<void>("/auth/logout", { method: "POST" });
      } finally {
        // Always clear browser credentials, even when the API is unavailable.
        setAccessToken(null);
      }
    },
    onSettled: async () => {
      await queryClient.cancelQueries({ queryKey: authKeys.all });
      queryClient.removeQueries({ queryKey: authKeys.all });
      queryClient.setQueryData(authKeys.session(), {
        authenticated: false,
        user: null,
      });
      await queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });
}

/**
 * Hook to revoke all active sessions for current user.
 */
export function useLogoutAllMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      await apiRequest<void>("/auth/logout-all", { method: "POST" });
      setAccessToken(null);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: authKeys.all });
    },
  });
}

/**
 * Hook to request password reset token.
 */
export function useForgotPasswordMutation() {
  return useMutation({
    mutationFn: async (data: ForgotPasswordInput) => {
      return apiRequest<{ message?: string }>("/auth/forgot-password", {
        method: "POST",
        body: data,
      });
    },
  });
}

/**
 * Hook to reset password using token.
 */
export function useResetPasswordMutation() {
  return useMutation({
    mutationFn: async (data: ResetPasswordInput) => {
      return apiRequest<{ message?: string }>("/auth/reset-password", {
        method: "POST",
        body: data,
      });
    },
  });
}

/**
 * Query options for current user profile.
 */
export const profileQueryOptions = () =>
  queryOptions({
    queryKey: authKeys.profile(),
    queryFn: ({ signal }) => apiRequest<ProfileResponse>("/me", { signal }),
    staleTime: 0,
  });

export function useProfileQuery() {
  return useQuery(profileQueryOptions());
}

/**
 * Hook to update user profile.
 * Calls PUT /me then immediately refetches /me to ensure latest state.
 */
export function useUpdateProfileMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: UpdateProfileInput) => {
      return apiRequest<User>("/me", {
        method: "PUT",
        body: data,
      });
    },
    onSuccess: async () => {
      // Refresh the profile envelope and session from the server.
      await Promise.all([
        queryClient.refetchQueries({ queryKey: authKeys.profile(), type: "all" }),
        queryClient.refetchQueries({ queryKey: authKeys.session(), type: "all" }),
      ]);
    },
  });
}

/**
 * Hook to change user password.
 */
export function useChangePasswordMutation() {
  return useMutation({
    mutationFn: async (data: ChangePasswordInput) => {
      return apiRequest<void>("/me/password", {
        method: "PUT",
        body: data,
      });
    },
  });
}

/**
 * Hook to list saved delivery addresses.
 */
export const addressesQueryOptions = () =>
  queryOptions({
    queryKey: authKeys.addresses(),
    queryFn: async ({ signal }) => {
      try {
        const res = await apiRequest<unknown>("/me/addresses", { signal });
        if (Array.isArray(res)) return res as CustomerAddress[];
        if (res && typeof res === "object") {
          const obj = res as Record<string, unknown>;
          if (Array.isArray(obj.items)) return obj.items as CustomerAddress[];
          if (Array.isArray(obj.addresses)) return obj.addresses as CustomerAddress[];
          if (Array.isArray(obj.data)) return obj.data as CustomerAddress[];
        }
        return [] as CustomerAddress[];
      } catch {
        return [] as CustomerAddress[];
      }
    },
  });

export function useAddressesQuery() {
  return useQuery(addressesQueryOptions());
}

/**
 * Hook to create a delivery address.
 */
export function useCreateAddressMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateAddressInput) => {
      return apiRequest<CustomerAddress>("/me/addresses", {
        method: "POST",
        body: data,
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: authKeys.addresses() });
    },
  });
}

/**
 * Hook to delete a delivery address.
 */
export function useDeleteAddressMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      return apiRequest<void>(`/me/addresses/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: authKeys.addresses() });
    },
  });
}

/**
 * Hook to fetch paginated user orders.
 */
export const myOrdersQueryOptions = (page = 1, pageSize = 5) =>
  queryOptions({
    queryKey: authKeys.myOrders(page, pageSize),
    queryFn: async ({ signal }) => {
      const response = await apiRequest<ApiEnvelope<unknown>>("/me/orders", {
        signal,
        query: { page, pageSize },
      });
      const data = unwrapApiData<unknown>(response);
      if (!data || typeof data !== "object" || Array.isArray(data)) {
        throw new ApiError("The server returned an invalid orders response.", 0, "INVALID_RESPONSE");
      }

      const result = data as Record<string, unknown>;
      const isInteger = (value: unknown): value is number =>
        typeof value === "number" && Number.isInteger(value) && value >= 0;
      if (
        !Array.isArray(result.items) ||
        !isInteger(result.total) ||
        !isInteger(result.page) || result.page < 1 ||
        !isInteger(result.pageSize) || result.pageSize < 1 ||
        !isInteger(result.totalPages)
      ) {
        throw new ApiError("The server returned an invalid orders response.", 0, "INVALID_RESPONSE");
      }

      return {
        items: result.items as Order[],
        total: result.total,
        page: result.page,
        pageSize: result.pageSize,
        totalPages: result.totalPages,
      } satisfies MyOrdersPage;
    },
  });

export function useMyOrdersQuery(page = 1, pageSize = 5) {
  return useQuery(myOrdersQueryOptions(page, pageSize));
}
