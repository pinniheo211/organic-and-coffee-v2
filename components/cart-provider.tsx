"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { useCartQuery } from "@/store/cart";

export type CafeCartLine = {
  kind: "cafe";
  slug: string;
  qty: number;
  name: string;
  price: number;
  image: string;
  details: string[];
  note: string;
};

export type CartLine = { slug: string; qty: number } | CafeCartLine;
type NewCafeCartLine = Omit<CafeCartLine, "kind">;

type CartValue = {
  ready: boolean;
  lines: CartLine[];
  count: number;
  add: (slug: string, qty?: number) => void;
  addCafe: (line: NewCafeCartLine) => void;
  setQty: (slug: string, qty: number) => void;
  remove: (slug: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const serverCartQuery = useCartQuery();
  const [lines, setLines] = useState<CartLine[]>([]);

  const serverCart = serverCartQuery.data;
  const serverCount = serverCart?.itemCount ?? serverCart?.lines.reduce((sum, line) => sum + line.quantity, 0) ?? 0;
  const ready = !serverCartQuery.isPending;
  const value = useMemo<CartValue>(() => {
    return {
      ready,
      lines,
      count: serverCount,
      add(slug, qty = 1) {
        setLines((current) => {
          const found = current.find((line) => line.slug === slug);
          if (!found) return [...current, { slug, qty }];
          return current.map((line) => (line.slug === slug ? { ...line, qty: line.qty + qty } : line));
        });
      },
      addCafe(line) {
        setLines((current) => {
          const found = current.find((item) => item.slug === line.slug);
          if (!found) return [...current, { ...line, kind: "cafe" }];
          return current.map((item) => (item.slug === line.slug ? { ...item, qty: item.qty + line.qty } : item));
        });
      },
      setQty(slug, qty) {
        setLines((current) =>
          qty < 1
            ? current.filter((line) => line.slug !== slug)
            : current.map((line) => (line.slug === slug ? { ...line, qty } : line)),
        );
      },
      remove(slug) {
        setLines((current) => current.filter((line) => line.slug !== slug));
      },
      clear() {
        setLines([]);
      },
    };
  }, [lines, ready, serverCount]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error("useCart must be used within CartProvider");
  return value;
}
