import type { User } from "@/store/types/auth";

export type AccountTab = "profile" | "orders" | "addresses" | "credit-card" | "security";

export interface AccountMessage {
  text: string;
  type: "success" | "error";
}

export interface AccountSidebarProps {
  currentUser?: User | null;
  activeTab: AccountTab;
  orderCount: number;
  isLoggingOut: boolean;
  onTabChange: (tab: AccountTab) => void;
  onLogout: () => void;
}
