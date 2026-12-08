export type CartLineKind = "shop";

export interface CartLine {
  id: string;
  productId: string;
  sku: string;
  slug: string;
  name: string;
  unitLabel: string;
  sellUnit: string;
  baseUnit: string;
  baseQuantity: number;
  category: {
    id: string;
    slug: string;
    name: string;
  };
  unitPriceMinor: number;
  lineGrossMinor: number;
  quantity: number;
  kind?: CartLineKind;
  available: boolean;
  currency: string;
  imageFit?: "cover" | "contain";
  sourceAssetPath?: string | null;
  issues?: unknown[];
}

export interface Cart {
  id: string;
  version: number;
  status: string;
  expiresAt?: string;
  lines: CartLine[];
  itemCount: number;
  goodsSubtotalMinor: number;
  currency: string;
}

export interface AddCartLineInput {
  productId: string;
  quantity: number;
  kind?: CartLineKind;
}

export interface UpdateCartLineInput {
  lineId: string;
  quantity: number;
  version?: number;
}

export interface ImportCartItem {
  productId: string;
  quantity: number;
}

export interface ImportCartInput {
  items: ImportCartItem[];
}
