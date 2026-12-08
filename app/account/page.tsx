"use client";

import { useState, useMemo, useEffect, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  useSessionQuery,
  useProfileQuery,
  useUpdateProfileMutation,
  useChangePasswordMutation,
  useAddressesQuery,
  useCreateAddressMutation,
  useDeleteAddressMutation,
  useMyOrdersQuery,
  useLogoutMutation,
} from "@/store/auth";
import { PageHero } from "@/components/page-hero";
import { CreditCardPanel } from "@/components/credit-card-panel";
import { AccountSidebar } from "@/components/account/account-sidebar";
import { AccountLoadingState } from "@/components/account/account-loading-state";
import { AccountSignedOut } from "@/components/account/account-signed-out";
import { AddressesTab } from "@/components/account/addresses-tab";
import { OrdersTab } from "@/components/account/orders-tab";
import { ProfileTab } from "@/components/account/profile-tab";
import { SecurityTab } from "@/components/account/security-tab";
import type { AccountTab } from "@/components/account/types";
import {
  updateProfileSchema,
  changePasswordSchema,
  customerAddressSchema,
} from "@/store/validations/auth";
import { ApiError, getAccessToken, type CustomerAddress, type Order } from "@/store";

export default function AccountPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AccountTab>("profile");
  const [ordersPage, setOrdersPage] = useState(1);

  // Queries
  const { data: session, isLoading: isSessionLoading, refetch: refetchSession } = useSessionQuery();
  const { data: profile, isLoading: isProfileLoading, refetch: refetchProfile } = useProfileQuery();
  const { data: addresses, isLoading: isAddressesLoading } = useAddressesQuery();
  const ordersQuery = useMyOrdersQuery(ordersPage, 3);
  const { data: ordersData, isLoading: isOrdersLoading } = ordersQuery;

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("tab") === "orders") {
      setActiveTab("orders");
    }
  }, []);

  // Mutations
  const logoutMutation = useLogoutMutation();
  const updateProfileMutation = useUpdateProfileMutation();
  const changePasswordMutation = useChangePasswordMutation();
  const createAddressMutation = useCreateAddressMutation();
  const deleteAddressMutation = useDeleteAddressMutation();

  // Profile Edit State
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);
  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({});

  // Password Change State
  const [passwordMessage, setPasswordMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);
  const [passwordErrors, setPasswordErrors] = useState<Record<string, string>>({});

  // Address Form State
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addressMessage, setAddressMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);
  const [addressErrors, setAddressErrors] = useState<Record<string, string>>({});

  const addressList = useMemo<CustomerAddress[]>(() => {
    if (Array.isArray(addresses)) return addresses;
    if (addresses && typeof addresses === "object") {
      const obj = addresses as Record<string, unknown>;
      if (Array.isArray(obj.items)) return obj.items as CustomerAddress[];
      if (Array.isArray(obj.addresses)) return obj.addresses as CustomerAddress[];
      if (Array.isArray(obj.data)) return obj.data as CustomerAddress[];
    }
    return [];
  }, [addresses]);

  const orders = useMemo<Order[]>(() => {
    if (Array.isArray(ordersData)) return ordersData as Order[];
    if (ordersData && typeof ordersData === "object") {
      const obj = ordersData as Record<string, unknown>;
      if (Array.isArray(obj.items)) return obj.items as Order[];
      if (Array.isArray(obj.orders)) return obj.orders as Order[];
      if (Array.isArray(obj.data)) return obj.data as Order[];
    }
    return [];
  }, [ordersData]);
  const currentUser = profile?.data || session?.user;
  const isAuthenticated = Boolean(
    session?.authenticated ||
    currentUser ||
    (typeof window !== "undefined" && getAccessToken())
  );

  async function handleLogout() {
    try {
      await logoutMutation.mutateAsync();
    } catch {
      // The mutation clears local credentials even if the logout request fails.
    } finally {
      router.replace("/");
      router.refresh();
    }
  }

  // Profile Submit
  async function handleUpdateProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileMessage(null);
    setProfileErrors({});

    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const preferredName = String(form.get("preferredName") ?? "").trim();
    const phone = String(form.get("phone") ?? "").trim();
    const birthday = String(form.get("birthday") ?? "").trim();

    const parsed = updateProfileSchema.safeParse({
      name: name || undefined,
      preferredName: preferredName || null,
      phone: phone || null,
      birthday: birthday || null,
    });

    if (!parsed.success) {
      const errMap: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (field) errMap[String(field)] = issue.message;
      }
      setProfileErrors(errMap);
      return;
    }

    try {
      await updateProfileMutation.mutateAsync(parsed.data);
      // Gọi lại API /me ngay lập tức để cập nhật thông tin
      await Promise.all([
        refetchProfile(),
        refetchSession(),
      ]);
      setProfileMessage({ text: "Profile updated successfully!", type: "success" });
      setEditingProfile(false);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Failed to update profile. Please try again.";
      setProfileMessage({ text: msg, type: "error" });
    }
  }

  // Password Change Submit
  async function handleChangePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordMessage(null);
    setPasswordErrors({});

    const form = new FormData(event.currentTarget);
    const currentPassword = String(form.get("currentPassword") ?? "");
    const newPassword = String(form.get("newPassword") ?? "");

    const parsed = changePasswordSchema.safeParse({ currentPassword, newPassword });
    if (!parsed.success) {
      const errMap: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (field) errMap[String(field)] = issue.message;
      }
      setPasswordErrors(errMap);
      return;
    }

    try {
      await changePasswordMutation.mutateAsync(parsed.data);
      setPasswordMessage({ text: "Password changed successfully!", type: "success" });
      (event.target as HTMLFormElement).reset();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Failed to change password. Please verify current password.";
      setPasswordMessage({ text: msg, type: "error" });
    }
  }

  // Address Submit
  async function handleCreateAddress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAddressMessage(null);
    setAddressErrors({});

    const form = new FormData(event.currentTarget);
    const raw = {
      recipientName: String(form.get("recipientName") ?? "").trim(),
      phone: String(form.get("phone") ?? "").trim(),
      line1: String(form.get("line1") ?? "").trim(),
      line2: String(form.get("line2") ?? "").trim() || null,
      suburb: String(form.get("suburb") ?? "").trim(),
      state: String(form.get("state") ?? "").trim().toUpperCase(),
      postcode: String(form.get("postcode") ?? "").trim(),
      country: "AU",
      isDefault: form.get("isDefault") === "on",
    };

    const parsed = customerAddressSchema.safeParse(raw);
    if (!parsed.success) {
      const errMap: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (field) errMap[String(field)] = issue.message;
      }
      setAddressErrors(errMap);
      return;
    }

    try {
      await createAddressMutation.mutateAsync(parsed.data);
      setAddressMessage({ text: "Delivery address added successfully!", type: "success" });
      setShowAddressForm(false);
      (event.target as HTMLFormElement).reset();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Failed to add address. Please try again.";
      setAddressMessage({ text: msg, type: "error" });
    }
  }

  // Address Delete
  async function handleDeleteAddress(id: string) {
    if (!confirm("Are you sure you want to remove this delivery address?")) return;
    try {
      await deleteAddressMutation.mutateAsync(id);
    } catch (err) {
      alert(err instanceof ApiError ? err.message : "Unable to delete address.");
    }
  }

  if (isSessionLoading && isProfileLoading) {
    return <AccountLoadingState />;
  }

  if (!isAuthenticated) {
    return <AccountSignedOut />;
  }


  return (
    <article>
      <PageHero
        title="My Account"
        eyebrow={currentUser?.name ? `Welcome back, ${currentUser.name}` : "Member Portal"}
      >
        Manage your profile, view orders, and update delivery preferences.
      </PageHero>

      <div className="mx-auto max-w-[82rem] px-4 py-8 sm:px-6 md:py-12">
        <div className="grid gap-8 lg:grid-cols-[18rem_minmax(0,1fr)]">
          <AccountSidebar
            currentUser={currentUser}
            activeTab={activeTab}
            orderCount={orders.length}
            isLoggingOut={logoutMutation.isPending}
            onTabChange={setActiveTab}
            onLogout={handleLogout}
          />
          {/* Main Content Panels */}
          <main className="min-w-0">
            {activeTab === "credit-card" && currentUser?.role === "customer" && <CreditCardPanel />}
            {activeTab === "profile" && (
              <ProfileTab
                currentUser={currentUser}
                editingProfile={editingProfile}
                profileMessage={profileMessage}
                profileErrors={profileErrors}
                isSaving={updateProfileMutation.isPending}
                onEdit={() => setEditingProfile(true)}
                onCancel={() => {
                  setEditingProfile(false);
                  setProfileErrors({});
                }}
                onSubmit={handleUpdateProfile}
              />
            )}
            {activeTab === "orders" && (
              <OrdersTab
                orders={orders}
                ordersData={ordersData}
                isLoading={ordersQuery.isLoading}
                isError={ordersQuery.isError}
                isFetching={ordersQuery.isFetching}
                onRetry={() => void ordersQuery.refetch()}
                onPageChange={setOrdersPage}
              />
            )}
            {activeTab === "addresses" && (
              <AddressesTab
                addresses={addressList}
                isLoading={isAddressesLoading}
                isCreating={createAddressMutation.isPending}
                isDeleting={deleteAddressMutation.isPending}
                showForm={showAddressForm}
                message={addressMessage}
                errors={addressErrors}
                onOpenForm={() => setShowAddressForm(true)}
                onCancelForm={() => {
                  setShowAddressForm(false);
                  setAddressErrors({});
                }}
                onSubmit={handleCreateAddress}
                onDelete={handleDeleteAddress}
              />
            )}
            {activeTab === "security" && (
              <SecurityTab
                passwordMessage={passwordMessage}
                passwordErrors={passwordErrors}
                isSaving={changePasswordMutation.isPending}
                onSubmit={handleChangePassword}
              />
            )}
          </main>
        </div>
      </div>
    </article>
  );
}
