import { categories as catalogCategories, products } from "@/lib/catalog";
import type { CafeSection, CategoryItem, ProductDetail, ProductFilters } from "@/store/types/product";
import type { Cart, CartLine } from "@/store/types/cart";
import type { CustomerAddress, User } from "@/store/types/auth";
import type {
  CheckoutAddress,
  CheckoutLine,
  CheckoutQuote,
  CheckoutQuoteDetail,
  CheckoutTotals,
  FulfilmentService,
  FulfilmentSlot,
  FulfilmentZone,
  OrderDetail,
  OrderStatus,
  SubmittedOrder,
} from "@/store/types/order";

type MockOptions = {
  method?: "GET" | "POST" | "PATCH" | "DELETE" | "PUT";
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
  signal?: AbortSignal;
  idempotencyKey?: string;
};

type SavedPaymentMethod = {
  id: string;
  brand: string;
  last4: string;
  expMonth: number;
  expYear: number;
  name: string;
};

type StoredOrder = {
  submitted: SubmittedOrder;
  detail: OrderDetail;
  idempotencyKey: string;
};

type MockState = {
  cart: Cart;
  user: User | null;
  users: User[];
  addresses: CustomerAddress[];
  quotes: CheckoutQuote[];
  orders: StoredOrder[];
  paymentMethods: SavedPaymentMethod[];
  enquiries: Record<string, unknown>[];
};

const storageKey = "organic-market-demo-state";
const requestId = "local-demo";
const nowIso = () => new Date().toISOString();
const slotIds = new Map<string, string>();
const makeId = (prefix: string) => {
  const random = globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2, 12);
  return `${prefix}-${random}`;
};

const categoryItems: CategoryItem[] = catalogCategories.map((name, sortOrder) => ({
  id: `category-${slugify(name)}`,
  name,
  slug: slugify(name),
  sortOrder,
  status: "active",
}));

const cafeSections: CafeSection[] = [
  {
    id: "cafe-breakfast", slug: "breakfast", title: "Breakfast", note: "Made fresh in our kitchen.",
    imageAlt: "Breakfast served at the café", imageSrc: "/assets/break1.webp",
    items: [
      { id: "cafe-shakshouka", name: "Shakshouka", description: "Egg baked in a rich tomato and capsicum sauce, served with toasted sourdough.", priceMinor: 2475, priceMode: "fixed", imageSrc: "/assets/cafe-shakshouka.webp" },
      { id: "cafe-granola", name: "House granola", description: "Toasted grains, seasonal fruit and yoghurt.", priceMinor: 1650, priceMode: "fixed", imageSrc: "/assets/IMG_5756.webp" },
      { id: "cafe-toast", name: "Sourdough toast", description: "Toasted sourdough with seasonal toppings.", priceMinor: 1250, priceMode: "from", imageSrc: "/assets/break2.webp" },
    ],
  },
 
  {
    id: "cafe-drinks", slug: "drinks", title: "Juices & smoothies", note: "Freshly made when you order.",
    imageAlt: "Fresh café juice", imageSrc: "/assets/juice1.webp",
    items: [
      { id: "cafe-orange-juice", name: "Fresh orange juice", description: "Freshly pressed seasonal oranges.", priceMinor: 850, priceMode: "fixed", imageSrc: "/assets/juice1.webp" },
      { id: "cafe-smoothie", name: "Banana smoothie", description: "Banana blended with organic milk.", priceMinor: 900, priceMode: "fixed", imageSrc: "/assets/cafe-smoothie.webp" },
    ],
  },
];

const defaultCart = (): Cart => ({
  id: "demo-cart",
  version: 1,
  status: "active",
  lines: [],
  itemCount: 0,
  goodsSubtotalMinor: 0,
  currency: "AUD",
});

const emptyState = (): MockState => ({
  cart: defaultCart(),
  user: null,
  users: [],
  addresses: [],
  quotes: [],
  orders: [],
  paymentMethods: [],
  enquiries: [],
});

let serverState = emptyState();

function readState(): MockState {
  if (typeof window === "undefined") return serverState;
  try {
    const saved = localStorage.getItem(storageKey);
    if (!saved) return emptyState();
    const value = JSON.parse(saved) as Partial<MockState>;
    return { ...emptyState(), ...value, cart: value.cart ?? defaultCart() };
  } catch {
    return emptyState();
  }
}

function writeState(state: MockState) {
  serverState = state;
  if (typeof window !== "undefined") {
    try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch { /* Local persistence is optional. */ }
  }
}

function slugify(value: string) {
  return value.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function envelope<T>(data: T) {
  return { data, requestId };
}

function productRecords(): ProductDetail[] {
  return products.map((item) => {
    const categoryId = `category-${slugify(item.category)}`;
    return {
      id: `product-${item.slug}`,
      sku: `DEMO-${item.slug.toUpperCase()}`,
      slug: item.slug,
      name: item.name,
      category: item.category,
      categoryId,
      price: item.price,
      priceMinor: item.price,
      unit: item.unit,
      unitLabel: item.unit,
      summary: item.summary,
      description: item.summary,
      image: item.image,
      sourceAssetPath: item.image,
      imageFit: item.imageFit,
      available: true,
      inStock: true,
      stock: 20,
      status: "active",
    };
  });
}

const allProducts = productRecords();

function refreshCart(cart: Cart): Cart {
  const lines = cart.lines.map((line) => ({ ...line, lineGrossMinor: line.unitPriceMinor * line.quantity }));
  return {
    ...cart,
    lines,
    itemCount: lines.reduce((sum, line) => sum + line.quantity, 0),
    goodsSubtotalMinor: lines.reduce((sum, line) => sum + line.lineGrossMinor, 0),
  };
}

function productCartLine(product: ProductDetail, quantity: number): CartLine {
  return {
    id: makeId("line"),
    productId: product.id,
    sku: product.sku ?? `DEMO-${product.slug.toUpperCase()}`,
    slug: product.slug,
    name: product.name,
    unitLabel: product.unit,
    sellUnit: product.unit,
    baseUnit: product.unit,
    baseQuantity: 1,
    category: { id: product.categoryId ?? slugify(product.category), slug: slugify(product.category), name: product.category },
    unitPriceMinor: product.price,
    lineGrossMinor: product.price * quantity,
    quantity,
    available: true,
    currency: "AUD",
    imageFit: product.imageFit,
    sourceAssetPath: product.sourceAssetPath ?? product.image ?? null,
  };
}

const zones: FulfilmentZone[] = [
  { id: "zone-adelaide-hills", code: "ADL-HILLS", name: "Adelaide Hills", feeMinor: 900, minimumSubtotalMinor: 3000, freeShippingThresholdMinor: 10000, leadMinutes: 120, postcodes: [{ state: "SA", postcode: "5152" }, { state: "SA", postcode: "5153" }, { state: "SA", postcode: "5154" }, { state: "SA", postcode: "5155" }] },
  { id: "zone-adelaide", code: "ADL", name: "Adelaide", feeMinor: 1200, minimumSubtotalMinor: 4000, freeShippingThresholdMinor: 12000, leadMinutes: 180, postcodes: ["5000", "5001", "5005", "5006", "5031", "5061"].map((postcode) => ({ state: "SA", postcode })) },
];

function makeSlots(service: FulfilmentService, zoneId?: string): FulfilmentSlot[] {
  const slots: FulfilmentSlot[] = [];
  const today = new Date();
  for (let day = 0; day < 5; day += 1) {
    const date = new Date(today.getTime() + day * 24 * 60 * 60 * 1000);
    for (const hour of [10, 13, 15]) {
      const starts = new Date(date);
      starts.setHours(hour, 0, 0, 0);
      if (starts.getTime() < Date.now() + 30 * 60 * 1000) continue;
      const ends = new Date(starts.getTime() + 60 * 60 * 1000);
      const slotKey = `${service}:${zoneId ?? "pickup"}:${starts.toISOString()}`;
      const id = slotIds.get(slotKey) ?? globalThis.crypto?.randomUUID?.() ?? makeId("slot");
      slotIds.set(slotKey, id);
      slots.push({
        id, service, zoneId: service === "delivery" ? zoneId ?? null : null,
        startsAt: starts.toISOString(), endsAt: ends.toISOString(),
        cutoffAt: new Date(starts.getTime() - 60 * 60 * 1000).toISOString(),
        timezone: "Australia/Adelaide", capacity: 12, availableSpots: 8,
      });
    }
  }
  return slots;
}

function getUser(state: MockState) {
  if (!state.user) throw Object.assign(new Error("Sign in to continue."), { status: 401, code: "UNAUTHENTICATED" });
  return state.user;
}

function userOrders(state: MockState) {
  return state.orders.filter((order) => !state.user || order.detail.contact.email.toLowerCase() === state.user.email.toLowerCase());
}

function createQuote(state: MockState, input: Record<string, unknown>): CheckoutQuote {
  const contact = asRecord(input.contact);
  const address = (input.address ? asRecord(input.address) : null) as CheckoutAddress | null;
  const fulfilment = input.fulfilment === "delivery" ? "delivery" : "collect";
  const zone = zones.find((item) => address && item.postcodes.some((code) => code.state === address.state && code.postcode === address.postcode));
  const matchingSlots = makeSlots(fulfilment, zone?.id);
  const slot = matchingSlots.find((item) => item.id === input.slotId);
  if (!slot) throw Object.assign(new Error("The selected fulfilment slot is unavailable."), { status: 422, code: "SLOT_UNAVAILABLE" });
  const lines: CheckoutLine[] = state.cart.lines.map((line) => ({
    productId: line.productId, sku: line.sku, name: line.name, unitLabel: line.unitLabel,
    sellUnit: line.sellUnit, baseQuantity: line.baseQuantity, quantity: line.quantity,
    unitPriceMinor: line.unitPriceMinor, lineGrossMinor: line.unitPriceMinor * line.quantity,
    taxRateBps: 1000, lineTaxMinor: Math.round((line.unitPriceMinor * line.quantity) / 11),
    sourceAssetPath: line.sourceAssetPath ?? null,
  }));
  const goodsSubtotalMinor = lines.reduce((sum, line) => sum + line.lineGrossMinor, 0);
  if (fulfilment === "delivery" && !zone) throw Object.assign(new Error("Delivery is unavailable for this postcode."), { status: 422, code: "SLOT_UNAVAILABLE" });
  if (fulfilment === "delivery" && zone && goodsSubtotalMinor < zone.minimumSubtotalMinor) throw Object.assign(new Error("The basket is below the delivery minimum."), { status: 422, code: "DELIVERY_MINIMUM_NOT_MET" });
  const shippingMinor = fulfilment === "delivery" && zone && goodsSubtotalMinor < (zone.freeShippingThresholdMinor ?? Number.MAX_SAFE_INTEGER) ? zone.feeMinor : 0;
  const taxTotalMinor = lines.reduce((sum, line) => sum + line.lineTaxMinor, 0);
  const totals: CheckoutTotals = { currency: "AUD", goodsSubtotalMinor, discountMinor: 0, shippingMinor, taxTotalMinor, grandTotalMinor: goodsSubtotalMinor + shippingMinor };
  const createdAt = Date.now();
  return {
    id: makeId("quote"), cartId: state.cart.id, cartVersion: state.cart.version,
    expiresAt: new Date(createdAt + 10 * 60_000).toISOString(),
    contact: { name: String(contact.name ?? ""), email: String(contact.email ?? ""), phone: String(contact.phone ?? "") },
    address, fulfilment, slot: { id: slot.id, startsAt: slot.startsAt, endsAt: slot.endsAt },
    paymentMethod: input.paymentMethod === "stripe" ? "stripe" : "manual", lines, totals,
    policyVersion: 1, termsVersion: String(input.termsVersion ?? "demo-1"),
  };
}

function buildOrder(quote: CheckoutQuote, idempotencyKey: string): StoredOrder {
  const id = makeId("order");
  const orderNumber = `${new Date().getFullYear()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  const createdAt = nowIso();
  const status: OrderStatus = quote.paymentMethod === "stripe" ? "pending_payment" : "pending_acceptance";
  const paymentStatus = quote.paymentMethod === "stripe" ? "unpaid" : "pending_manual";
  const submitted: SubmittedOrder = {
    orderId: id, id, orderNumber, status, paymentStatus,
    paymentSessionStatus: quote.paymentMethod === "stripe" ? "demo" : "not_required",
    grandTotalMinor: quote.totals.grandTotalMinor, currency: "AUD", version: 1,
  };
  const detail: OrderDetail = {
    id, number: orderNumber, status, paymentStatus, fulfilment: quote.fulfilment, currency: "AUD",
    goodsSubtotalMinor: quote.totals.goodsSubtotalMinor, shippingMinor: quote.totals.shippingMinor,
    taxTotalMinor: quote.totals.taxTotalMinor, grandTotalMinor: quote.totals.grandTotalMinor,
    contact: quote.contact, address: quote.address, slot: quote.slot,
    lines: quote.lines.map((line) => ({ ...line, id: makeId("order-line") })),
    latestPaymentAttempt: quote.paymentMethod === "stripe" ? { id: makeId("payment"), status: "demo", checkoutUrl: null } : null,
    createdAt, events: [{ id: makeId("event"), eventType: "order_created", fromStatus: null, toStatus: status, createdAt }],
  };
  return { submitted, detail, idempotencyKey };
}

export async function mockApiRequest<T>(path: string, options: MockOptions = {}): Promise<T> {
  if (!path.startsWith("/")) throw new Error("Invalid local API path: must start with /");
  if (options.signal?.aborted) throw new DOMException("The request was aborted.", "AbortError");
  const method = options.method ?? "GET";
  const query = Object.fromEntries(Object.entries(options.query ?? {}).map(([key, value]) => [key, value === undefined ? undefined : String(value)]));
  const body = asRecord(options.body);
  const state = readState();
  let result: unknown;

  if (path === "/catalog/products" && method === "GET") {
    const filters = query as ProductFilters;
    let items = [...allProducts];
    if (filters.category) items = items.filter((item) => item.categoryId === filters.category || slugify(item.category) === filters.category);
    if (filters.q) items = items.filter((item) => `${item.name} ${item.category} ${item.summary}`.toLowerCase().includes(filters.q!.toLowerCase()));
    if (filters.sort === "price-low") items.sort((a, b) => a.price - b.price);
    if (filters.sort === "price-high") items.sort((a, b) => b.price - a.price);
    if (filters.sort === "name") items.sort((a, b) => a.name.localeCompare(b.name));
    const page = Math.max(1, Number(filters.page ?? 1));
    const pageSize = Math.max(1, Number(filters.pageSize ?? items.length));
    result = { items: items.slice((page - 1) * pageSize, page * pageSize), total: items.length, page, pageSize, totalPages: Math.ceil(items.length / pageSize) };
  } else if (path.startsWith("/catalog/products/") && method === "GET") {
    const product = allProducts.find((item) => item.slug === decodeURIComponent(path.split("/").at(-1) ?? ""));
    if (!product) throw Object.assign(new Error("Product not found."), { status: 404, code: "PRODUCT_NOT_FOUND" });
    result = product;
  } else if (path === "/catalog/categories" && method === "GET") {
    result = categoryItems;
  } else if (path.startsWith("/catalog/categories/") && method === "GET") {
    result = categoryItems.find((item) => item.slug === decodeURIComponent(path.split("/").at(-1) ?? "")) ?? null;
  } else if (path === "/cafe/sections" && method === "GET") {
    result = { sections: cafeSections };
  } else if (path === "/store" && method === "GET") {
    result = { name: "The Organic Market and Café", currency: "AUD", timezone: "Australia/Adelaide", address: { line1: "5 Druid Avenue", suburb: "Stirling", state: "SA", postcode: "5152", country: "AU" } };
  } else if (path === "/cart" && method === "GET") {
    result = refreshCart(state.cart);
  } else if (path === "/cart/lines" && method === "POST") {
    const product = allProducts.find((item) => item.id === body.productId);
    if (!product) throw Object.assign(new Error("This product is unavailable."), { status: 404, code: "PRODUCT_UNAVAILABLE" });
    const quantity = Number(body.quantity ?? 1);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) throw Object.assign(new Error("Choose a quantity from 1 to 99."), { status: 400, code: "INVALID_QUANTITY" });
    const existing = state.cart.lines.find((line) => line.productId === product.id);
    if (existing) existing.quantity += quantity;
    else state.cart.lines.push(productCartLine(product, quantity));
    state.cart.version += 1;
    state.cart = refreshCart(state.cart);
    result = state.cart;
  } else if (path.startsWith("/cart/lines/") && (method === "PUT" || method === "DELETE")) {
    const id = decodeURIComponent(path.split("/").at(-1) ?? "");
    const line = state.cart.lines.find((item) => item.id === id);
    if (method === "DELETE") state.cart.lines = state.cart.lines.filter((item) => item.id !== id);
    else if (line) {
      const quantity = Number(body.quantity);
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) throw Object.assign(new Error("Choose a quantity from 1 to 99."), { status: 400, code: "INVALID_QUANTITY" });
      line.quantity = quantity;
    }
    state.cart.version += 1;
    state.cart = refreshCart(state.cart);
    result = state.cart;
  } else if (path === "/cart/import" && method === "POST") {
    const items = Array.isArray(body.items) ? body.items : [];
    for (const entry of items) {
      const item = asRecord(entry);
      const product = allProducts.find((candidate) => candidate.id === item.productId);
      if (!product) continue;
      const existing = state.cart.lines.find((line) => line.productId === product.id);
      if (existing) existing.quantity += Number(item.quantity ?? 1);
      else state.cart.lines.push(productCartLine(product, Number(item.quantity ?? 1)));
    }
    state.cart.version += 1;
    state.cart = refreshCart(state.cart);
    result = { message: "Demo basket imported.", cart: state.cart };
  } else if (path === "/session" && method === "GET") {
    result = { authenticated: Boolean(state.user), user: state.user, guestId: "demo-guest" };
  } else if (path === "/auth/login" && method === "POST") {
    const email = String(body.email ?? "demo@organicmarket.com").trim().toLowerCase();
    if (!email || !String(body.password ?? "")) throw Object.assign(new Error("Enter an email and password."), { status: 422, code: "INVALID_CREDENTIALS" });
    let user = state.users.find((item) => item.email.toLowerCase() === email);
    if (!user) {
      user = { id: makeId("user"), email, name: email.split("@")[0].replace(/[._-]+/g, " "), role: "customer", emailVerified: true, status: "active", createdAt: nowIso() };
      state.users.push(user);
    }
    state.user = user;
    result = { user, accessToken: `demo-token-${user.id}`, expiresIn: 3600, tokenType: "Bearer" };
  } else if (path === "/auth/register" && method === "POST") {
    const user: User = { id: makeId("user"), name: String(body.name ?? "New customer"), email: String(body.email ?? "").trim().toLowerCase(), phone: typeof body.phone === "string" ? body.phone : null, role: "customer", emailVerified: false, status: "active", createdAt: nowIso() };
    if (!user.email) throw Object.assign(new Error("Enter an email address."), { status: 422, code: "INVALID_EMAIL" });
    state.users = [...state.users.filter((item) => item.email.toLowerCase() !== user.email), user];
    result = { message: "Demo account created. You can now sign in." };
  } else if (path === "/auth/logout" || path === "/auth/logout-all") {
    state.user = null;
    result = null;
  } else if (["/auth/verify-email", "/auth/resend-verification", "/auth/mfa/challenge-verify", "/auth/forgot-password", "/auth/reset-password", "/me/password"].includes(path)) {
    result = { message: "Demo request completed." };
  } else if (path === "/me" && method === "GET") {
    result = envelope(getUser(state));
  } else if (path === "/me" && method === "PUT") {
    state.user = { ...getUser(state), ...body } as User;
    state.users = state.users.map((item) => item.id === state.user!.id ? state.user! : item);
    result = state.user;
  } else if (path === "/me/addresses" && method === "GET") {
    getUser(state);
    result = state.addresses;
  } else if (path === "/me/addresses" && method === "POST") {
    getUser(state);
    const address: CustomerAddress = { id: makeId("address"), recipientName: String(body.recipientName ?? ""), phone: String(body.phone ?? ""), line1: String(body.line1 ?? ""), line2: typeof body.line2 === "string" ? body.line2 : null, suburb: String(body.suburb ?? ""), state: String(body.state ?? "SA"), postcode: String(body.postcode ?? ""), country: String(body.country ?? "AU"), isDefault: Boolean(body.isDefault) };
    state.addresses = [...state.addresses.map((item) => ({ ...item, isDefault: address.isDefault ? false : item.isDefault })), address];
    result = address;
  } else if (path.startsWith("/me/addresses/") && method === "DELETE") {
    getUser(state);
    const id = decodeURIComponent(path.split("/").at(-1) ?? "");
    state.addresses = state.addresses.filter((item) => item.id !== id);
    result = null;
  } else if (path === "/me/orders" && method === "GET") {
    getUser(state);
    const items = userOrders(state).map((order) => ({ id: order.detail.id, number: order.detail.number, status: order.detail.status, fulfilment: order.detail.fulfilment, grandTotalMinor: order.detail.grandTotalMinor, total: order.detail.grandTotalMinor, currency: "AUD", itemCount: order.detail.lines.reduce((sum, line) => sum + line.quantity, 0), slotStartsAt: order.detail.slot.startsAt, createdAt: order.detail.createdAt, items: order.detail.lines.map((line) => ({ productId: line.productId, name: line.name, price: line.unitPriceMinor, quantity: line.quantity, lineTotal: line.lineGrossMinor })) }));
    const page = Math.max(1, Number(query.page ?? 1));
    const pageSize = Math.max(1, Number(query.pageSize ?? 5));
    result = envelope({ items: items.slice((page - 1) * pageSize, page * pageSize), total: items.length, page, pageSize, totalPages: Math.ceil(items.length / pageSize) });
  } else if (path === "/me/payment-methods" && method === "GET") {
    getUser(state);
    result = envelope(state.paymentMethods);
  } else if (path.startsWith("/me/payment-methods/") && method === "DELETE") {
    getUser(state);
    const id = decodeURIComponent(path.split("/").at(-1) ?? "");
    state.paymentMethods = state.paymentMethods.filter((item) => item.id !== id);
    result = null;
  } else if (path === "/me/payment-methods/setup-intent" && method === "POST") {
    getUser(state);
    result = envelope({ clientSecret: `demo-setup-${makeId("intent")}` });
  } else if (path === "/me/payment-methods/confirm-setup" && method === "POST") {
    const user = getUser(state);
    const [rawMonth, rawYear] = String(body.expiry ?? "12/29").split(/[\s/]+/);
    const year = Number(rawYear);
    const method: SavedPaymentMethod = {
      id: makeId("card"), brand: "Visa", last4: String(body.last4 ?? "4242").slice(-4),
      expMonth: Number(rawMonth) || 12, expYear: year ? (year < 100 ? 2000 + year : year) : new Date().getFullYear() + 3,
      name: String(body.cardholderName ?? user.name),
    };
    state.paymentMethods.push(method);
    result = method;
  } else if (path === "/fulfilment/zones" && method === "GET") {
    result = envelope(zones);
  } else if (path === "/fulfilment/slots" && method === "GET") {
    const service = query.service === "delivery" ? "delivery" : "collect";
    result = envelope(makeSlots(service, query.zoneId));
  } else if (path === "/checkout/quotes" && method === "POST") {
    if (!state.cart.lines.length) throw Object.assign(new Error("Your basket is empty."), { status: 422, code: "CART_EMPTY" });
    const quote = createQuote(state, body);
    state.quotes.push(quote);
    result = envelope(quote);
  } else if (path.startsWith("/checkout/quotes/") && method === "GET") {
    const id = decodeURIComponent(path.split("/").at(-1) ?? "");
    const quote = state.quotes.find((item) => item.id === id);
    if (!quote) throw Object.assign(new Error("Quote not found."), { status: 404, code: "QUOTE_NOT_FOUND" });
    const detail = Object.fromEntries(Object.entries(quote).filter(([key]) => !["slot", "policyVersion", "termsVersion"].includes(key)));
    result = envelope(detail as CheckoutQuoteDetail);
  } else if (path === "/checkout/orders" && method === "POST") {
    const quoteId = String(body.quoteId ?? "");
    const key = options.idempotencyKey ?? "";
    const previous = state.orders.find((order) => order.idempotencyKey === key);
    if (previous) result = envelope(previous.submitted);
    else {
      const quote = state.quotes.find((item) => item.id === quoteId);
      if (!quote) throw Object.assign(new Error("Quote not found."), { status: 422, code: "QUOTE_EXPIRED" });
      if (Date.parse(quote.expiresAt) <= Date.now()) throw Object.assign(new Error("Quote expired."), { status: 422, code: "QUOTE_EXPIRED" });
      const order = buildOrder(quote, key);
      state.orders.unshift(order);
      state.cart = { ...defaultCart(), version: state.cart.version + 1 };
      result = envelope(order.submitted);
    }
  } else if (path.startsWith("/orders/") && method === "GET") {
    const id = decodeURIComponent(path.split("/").at(-1) ?? "");
    const order = state.orders.find((item) => item.detail.id === id);
    if (!order) throw Object.assign(new Error("Order not found."), { status: 404, code: "ORDER_NOT_FOUND" });
    result = envelope(order.detail);
  } else if (path.startsWith("/orders/") && path.endsWith("/cancel") && method === "POST") {
    const id = decodeURIComponent(path.split("/").at(-2) ?? "");
    const order = state.orders.find((item) => item.detail.id === id);
    if (!order) throw Object.assign(new Error("Order not found."), { status: 404, code: "ORDER_NOT_FOUND" });
    order.detail.status = "cancelled";
    order.submitted.status = "cancelled";
    order.detail.events.unshift({ id: makeId("event"), eventType: "order_cancelled", fromStatus: "pending_acceptance", toStatus: "cancelled", createdAt: nowIso() });
    result = order.detail;
  } else if (path.startsWith("/orders/") && path.endsWith("/claim") && method === "POST") {
    const id = decodeURIComponent(path.split("/").at(-2) ?? "");
    const order = state.orders.find((item) => item.detail.id === id);
    if (!order) throw Object.assign(new Error("Order not found."), { status: 404, code: "ORDER_NOT_FOUND" });
    result = order.detail;
  } else if (path === "/enquiries" && method === "POST") {
    state.enquiries.push({ ...body, createdAt: nowIso() });
    result = { id: makeId("enquiry"), referenceNumber: makeId("DEMO"), message: "Your demo enquiry has been recorded in this browser." };
  } else {
    throw Object.assign(new Error(`No local demo response is configured for ${method} ${path}.`), { status: 501, code: "MOCK_ROUTE_NOT_FOUND" });
  }

  writeState(state);
  return result as T;
}
