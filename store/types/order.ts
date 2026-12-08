export type FulfilmentService = "collect" | "delivery";
export type PaymentMethod = "stripe" | "manual";

export interface FulfilmentZone {
  id: string;
  code: string;
  name: string;
  feeMinor: number;
  minimumSubtotalMinor: number;
  freeShippingThresholdMinor: number | null;
  leadMinutes: number;
  postcodes: { state: string; postcode: string }[];
}

export interface FulfilmentSlot {
  id: string;
  service: FulfilmentService;
  zoneId: string | null;
  startsAt: string;
  endsAt: string;
  cutoffAt: string;
  timezone: string;
  capacity: number;
  availableSpots: number;
}

export interface SlotFilters {
  service?: FulfilmentService;
  zoneId?: string;
}

export interface CheckoutContact {
  name: string;
  email: string;
  phone: string;
}

export interface CheckoutAddress {
  line1: string;
  line2?: string | null;
  suburb: string;
  state: string;
  postcode: string;
  country: "AU";
}

export interface CreateQuoteInput {
  contact: CheckoutContact;
  fulfilment: FulfilmentService;
  slotId: string;
  paymentMethod: PaymentMethod;
  acceptedTerms: true;
  termsVersion: string;
  address?: CheckoutAddress;
  note?: string | null;
}

export interface CheckoutLine {
  productId: string;
  sku: string;
  name: string;
  unitLabel: string;
  sellUnit: string;
  baseQuantity: number;
  quantity: number;
  unitPriceMinor: number;
  lineGrossMinor: number;
  taxRateBps: number;
  lineTaxMinor: number;
  sourceAssetPath: string | null;
}

export interface CheckoutTotals {
  currency: "AUD";
  goodsSubtotalMinor: number;
  discountMinor: number;
  shippingMinor: number;
  taxTotalMinor: number;
  grandTotalMinor: number;
}

export interface CheckoutQuote {
  id: string;
  cartId: string;
  cartVersion: number;
  expiresAt: string;
  contact: CheckoutContact;
  address: CheckoutAddress | null;
  fulfilment: FulfilmentService;
  slot: Pick<FulfilmentSlot, "id" | "startsAt" | "endsAt">;
  paymentMethod: PaymentMethod;
  lines: CheckoutLine[];
  totals: CheckoutTotals;
  policyVersion: number;
  termsVersion: string;
}

// GET /checkout/quotes/:id returns the stored snapshot without the slot detail.
export type CheckoutQuoteDetail = Omit<CheckoutQuote, "slot" | "policyVersion" | "termsVersion">;

export interface SubmitOrderInput {
  quoteId: string;
  idempotencyKey: string;
}

export type OrderStatus =
  | "pending_payment"
  | "pending_acceptance"
  | "confirmed"
  | "preparing"
  | "ready"
  | "out_for_delivery"
  | "completed"
  | "cancelled"
  | "expired";

export interface SubmittedOrder {
  orderId: string;
  /** Some deployments also return the same identifier as `id`. */
  id?: string;
  orderNumber: string;
  status: OrderStatus;
  paymentStatus: string;
  paymentSessionStatus: string;
  grandTotalMinor: number;
  currency: "AUD";
  version: number;
}

export interface OrderDetail {
  id: string;
  number: string;
  status: OrderStatus;
  paymentStatus: string;
  fulfilment: FulfilmentService;
  currency: "AUD";
  goodsSubtotalMinor: number;
  shippingMinor: number;
  taxTotalMinor: number;
  grandTotalMinor: number;
  contact: CheckoutContact;
  address: CheckoutAddress | null;
  slot: Pick<FulfilmentSlot, "id" | "startsAt" | "endsAt">;
  lines: {
    id: string;
    productId: string;
    sku: string;
    name: string;
    unitLabel: string;
    quantity: number;
    unitPriceMinor: number;
    lineGrossMinor: number;
    taxRateBps: number;
    lineTaxMinor: number;
    sourceAssetPath?: string | null;
  }[];
  latestPaymentAttempt: { id: string; status: string; checkoutUrl: string | null } | null;
  createdAt: string;
  events: OrderEvent[];
}

export interface OrderEvent {
  id?: string;
  eventType: string;
  fromStatus?: OrderStatus | null;
  toStatus?: OrderStatus | null;
  reason?: string | null;
  createdAt: string;
}

export interface MyOrdersPage {
  items: Order[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// Account history uses GET /me/orders, which has a smaller response than order detail.
export interface OrderItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  number?: string;
  status: OrderStatus;
  fulfilment?: FulfilmentService;
  grandTotalMinor?: number;
  total?: number;
  currency?: string;
  itemCount?: number;
  slotStartsAt?: string;
  createdAt: string;
  items?: OrderItem[];
}

export interface CancelOrderInput {
  reason?: string;
}

export interface ClaimOrderInput {
  claimToken: string;
}

export interface EnquiryInput {
  intent: "supply" | "general";
  name: string;
  email: string;
  business?: string | null;
  phone?: string | null;
  message: string;
}
