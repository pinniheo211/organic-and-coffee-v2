"use client";

import { CreditCard, KeyRound, Loader2, LogOut, MapPin, Package, UserRound } from "lucide-react";
import type { ReactNode } from "react";
import type { AccountSidebarProps, AccountTab } from "./types";

export function AccountSidebar({
  currentUser,
  activeTab,
  orderCount,
  isLoggingOut,
  onTabChange,
  onLogout,
}: AccountSidebarProps) {
  return (
    <aside className="h-fit border border-line bg-white p-5 md:p-6">
      <div className="flex items-center gap-3.5 pb-6 border-b border-line">
        <div className="grid size-12 place-items-center rounded-full bg-forest text-white font-serif text-xl">
          {(currentUser?.name || currentUser?.email || "U")[0]?.toUpperCase()}
        </div>
        <div className="min-w-0">
          <p className="font-serif text-lg leading-tight truncate text-ink">{currentUser?.name || "Customer"}</p>
          <p className="text-xs text-ink/55 truncate">{currentUser?.email || ""}</p>
        </div>
      </div>

      <nav className="mt-4 grid gap-1" aria-label="Account Tabs">
        <AccountTabButton tab="profile" activeTab={activeTab} onTabChange={onTabChange}>
          <UserRound size={18} />
          <span>Profile Information</span>
        </AccountTabButton>

        <AccountTabButton tab="orders" activeTab={activeTab} onTabChange={onTabChange}>
          <Package size={18} />
          <span>Order History</span>
          {orderCount > 0 && (
            <span className="ml-auto rounded-full bg-forest/10 px-2 py-0.5 text-xs text-forest font-bold">
              {orderCount}
            </span>
          )}
        </AccountTabButton>

        <AccountTabButton tab="addresses" activeTab={activeTab} onTabChange={onTabChange}>
          <MapPin size={18} />
          <span>Delivery Addresses</span>
        </AccountTabButton>

        {currentUser?.role === "customer" && (
          <AccountTabButton tab="credit-card" activeTab={activeTab} onTabChange={onTabChange}>
            <CreditCard size={18} />
            <span>Credit Card</span>
          </AccountTabButton>
        )}

        <AccountTabButton tab="security" activeTab={activeTab} onTabChange={onTabChange}>
          <KeyRound size={18} />
          <span>Security & Password</span>
        </AccountTabButton>
      </nav>

      <div className="mt-6 pt-5 border-t border-line">
        <button
          type="button"
          onClick={onLogout}
          disabled={isLoggingOut}
          className="flex w-full items-center gap-3 px-3.5 py-2.5 text-sm font-medium text-ember hover:bg-ember/10 transition-colors"
        >
          {isLoggingOut ? <Loader2 className="animate-spin" size={18} /> : <LogOut size={18} />}
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}

function AccountTabButton({
  tab,
  activeTab,
  onTabChange,
  children,
}: {
  tab: AccountTab;
  activeTab: AccountTab;
  onTabChange: (tab: AccountTab) => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={() => onTabChange(tab)}
      className={`flex w-full items-center gap-3 px-3.5 py-3 text-sm font-medium transition-colors ${activeTab === tab
        ? "bg-recess text-forest font-semibold"
        : "text-ink/75 hover:bg-recess/60 hover:text-ink"
        }`}
    >
      {children}
    </button>
  );
}
