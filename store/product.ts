"use client";

import {
  queryOptions,
  useInfiniteQuery,
  useQuery,
} from "@tanstack/react-query";
import { apiRequest } from "./index";
import type {
  CafeSection,
  CategoryItem,
  PaginatedProducts,
  ProductDetail,
  ProductFilters,
} from "./types/product";

type ApiRecord = Record<string, unknown>;

function isApiRecord(value: unknown): value is ApiRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function findArray<T>(value: unknown, keys: string[], depth = 0): T[] | undefined {
  if (Array.isArray(value)) return value as T[];
  if (!isApiRecord(value) || depth > 4) return undefined;

  for (const key of keys) {
    const result = findArray<T>(value[key], keys, depth + 1);
    if (result) return result;
  }
  return undefined;
}

function findNumber(records: ApiRecord[], keys: string[]): number | undefined {
  for (const record of records) {
    for (const key of keys) {
      const value = record[key];
      if (typeof value === "number" && Number.isFinite(value)) return value;
    }
  }
  return undefined;
}

function normalizeProductDetail(response: unknown): ProductDetail {
  if (!isApiRecord(response)) throw new Error("The products API did not return product details.");
  const envelope = isApiRecord(response.data) ? response.data : response;
  const product = isApiRecord(envelope.product) ? envelope.product : envelope;
  const categoryRecord = isApiRecord(product.category) ? product.category : undefined;
  const category = typeof product.category === "string"
    ? product.category
    : typeof categoryRecord?.name === "string"
      ? categoryRecord.name
      : typeof categoryRecord?.slug === "string"
        ? categoryRecord.slug
        : "";
  const price = typeof product.price === "number"
    ? product.price
    : typeof product.priceMinor === "number"
      ? product.priceMinor
      : undefined;

  if (price === undefined) throw new Error("The products API returned no price for this product.");
  return {
    ...product,
    id: typeof product.id === "string" ? product.id : "",
    slug: typeof product.slug === "string" ? product.slug : "",
    name: typeof product.name === "string" ? product.name : "",
    category,
    categoryId: typeof product.categoryId === "string"
      ? product.categoryId
      : typeof categoryRecord?.id === "string"
        ? categoryRecord.id
        : undefined,
    price,
    unit: typeof product.unit === "string" ? product.unit : typeof product.unitLabel === "string" ? product.unitLabel : "",
    summary: typeof product.summary === "string" ? product.summary : typeof product.description === "string" ? product.description : "",
    image: typeof product.image === "string"
      ? product.image
      : typeof product.imageUrl === "string"
        ? product.imageUrl
        : typeof product.sourceAssetPath === "string"
          ? product.sourceAssetPath
          : undefined,
    available: typeof product.available === "boolean" ? product.available : undefined,
    imageFit: product.imageFit === "cover" || product.imageFit === "contain" ? product.imageFit : undefined,
  } as ProductDetail;
}

function normalizePaginatedProducts(
  response: unknown,
  requestedPage: number,
  requestedPageSize: number,
): PaginatedProducts {
  const items = findArray<ProductDetail>(response, ["items", "products", "data"]);
  if (!items) throw new Error("The products API did not return a product list.");

  const outer = isApiRecord(response) ? response : {};
  const data = isApiRecord(outer.data) ? outer.data : {};
  const meta = isApiRecord(outer.meta) ? outer.meta : {};
  const pagination = isApiRecord(outer.pagination) ? outer.pagination : {};
  const itemsRecord = isApiRecord(outer.items) ? outer.items : {};
  const dataItemsRecord = isApiRecord(data.items) ? data.items : {};
  const dataMeta = isApiRecord(data.meta) ? data.meta : {};
  const records = [outer, data, itemsRecord, dataItemsRecord, meta, pagination, dataMeta];
  const page = findNumber(records, ["page", "currentPage", "current_page"]) ?? requestedPage;
  const pageSize = findNumber(records, ["pageSize", "page_size", "perPage", "per_page"]) ?? requestedPageSize;
  const total = findNumber(records, ["total"]);
  const totalPages = findNumber(records, ["totalPages", "total_pages", "lastPage", "last_page"])
    ?? (total !== undefined ? Math.ceil(total / pageSize) : items.length < pageSize ? page : page + 1);

  return {
    items: items.map((item) => {
      const price = item.price ?? item.priceMinor;
      if (price === undefined) {
        throw new Error(`The products API returned no price for ${item.slug || item.name || "a product"}.`);
      }
      const categoryRecord = isApiRecord(item.category) ? item.category : undefined;
      const category = typeof item.category === "string"
        ? item.category
        : typeof categoryRecord?.name === "string"
          ? categoryRecord.name
          : typeof categoryRecord?.slug === "string"
            ? categoryRecord.slug
            : "";
      return {
        ...item,
        category,
        categoryId: item.categoryId ?? (typeof categoryRecord?.id === "string" ? categoryRecord.id : undefined),
        price,
        unit: item.unit || item.unitLabel || "",
        summary: item.summary || item.description || "",
        image: item.image || item.sourceAssetPath || undefined,
        inStock: item.inStock ?? item.available,
      };
    }),
    total: total ?? Math.max(items.length, page * pageSize),
    page,
    pageSize,
    totalPages,
  };
}

export const productKeys = {
  all: ["catalog"] as const,
  products: (filters?: ProductFilters) =>
    [...productKeys.all, "products", filters ?? {}] as const,
  infiniteProducts: (filters?: Omit<ProductFilters, "page">) =>
    [...productKeys.all, "products", "infinite", filters ?? {}] as const,
  productDetail: (slug: string) =>
    [...productKeys.all, "product", slug] as const,
  categories: () => [...productKeys.all, "categories", "normalized-v2"] as const,
  categoryDetail: (slug: string) =>
    [...productKeys.all, "category", slug] as const,
  cafeSections: () => ["cafe", "sections", "normalized-v2"] as const,
  storeProfile: () => ["store", "profile"] as const,
};

/**
 * Query options for searching and paginating catalog products.
 */
export const productsQueryOptions = (filters: ProductFilters = {}) =>
  queryOptions({
    queryKey: productKeys.products(filters),
    queryFn: ({ signal }) =>
      apiRequest<PaginatedProducts>("/catalog/products", {
        signal,
        query: filters as Record<string, string | number | boolean | undefined>,
      }),
    staleTime: 60 * 1000,
  });

export function useProductsQuery(filters: ProductFilters = {}) {
  return useQuery(productsQueryOptions(filters));
}

export function useInfiniteProductsQuery(filters: Omit<ProductFilters, "page"> = {}) {
  return useInfiniteQuery({
    queryKey: productKeys.infiniteProducts(filters),
    queryFn: async ({ signal, pageParam }) => {
      const pageSize = filters.pageSize ?? 24;
      const response = await apiRequest<unknown>("/catalog/products", {
        signal,
        query: { ...filters, page: pageParam, pageSize },
      });
      return normalizePaginatedProducts(response, pageParam, pageSize);
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.page < lastPage.totalPages ? lastPage.page + 1 : undefined,
    staleTime: 60 * 1000,
  });
}

/**
 * Query options for single product details by slug.
 */
export const productDetailQueryOptions = (slug: string) =>
  queryOptions({
    queryKey: productKeys.productDetail(slug),
    queryFn: async ({ signal }) =>
      normalizeProductDetail(await apiRequest<unknown>(`/catalog/products/${encodeURIComponent(slug)}`, {
        signal,
      })),
    enabled: Boolean(slug),
    staleTime: 60 * 1000,
  });

export function useProductDetailQuery(slug: string) {
  return useQuery(productDetailQueryOptions(slug));
}

/**
 * Query options for listing active catalog categories.
 */
export const categoriesQueryOptions = () =>
  queryOptions({
    queryKey: productKeys.categories(),
    queryFn: async ({ signal }) => {
      const response = await apiRequest<unknown>("/catalog/categories", { signal });
      const categories = findArray<CategoryItem>(response, ["categories", "items", "data"]);
      if (!categories) throw new Error("The categories API did not return a category list.");
      return categories;
    },
    staleTime: 5 * 60 * 1000,
  });

export function useCategoriesQuery() {
  return useQuery(categoriesQueryOptions());
}

/**
 * Query options for category details by slug.
 */
export const categoryDetailQueryOptions = (slug: string) =>
  queryOptions({
    queryKey: productKeys.categoryDetail(slug),
    queryFn: ({ signal }) =>
      apiRequest<CategoryItem>(`/catalog/categories/${encodeURIComponent(slug)}`, {
        signal,
      }),
    enabled: Boolean(slug),
    staleTime: 5 * 60 * 1000,
  });

export function useCategoryDetailQuery(slug: string) {
  return useQuery(categoryDetailQueryOptions(slug));
}

/**
 * Query options for public display cafe menu hierarchy.
 */
export const cafeSectionsQueryOptions = () =>
  queryOptions({
    queryKey: productKeys.cafeSections(),
    queryFn: async ({ signal }) => {
      const response = await apiRequest<unknown>("/cafe/sections", { signal });
      const sections = findArray<CafeSection>(response, ["sections", "items", "data"]);
      if (!sections) throw new Error("The café menu API did not return a section list.");
      return sections.map((section) => ({
        ...section,
        items: findArray<CafeSection["items"][number]>(section.items, ["items", "data"]) ?? [],
      }));
    },
    staleTime: 5 * 60 * 1000,
  });

export function useCafeSectionsQuery() {
  return useQuery(cafeSectionsQueryOptions());
}

/**
 * Query options for store profile, hours, and delivery info.
 */
export const storeProfileQueryOptions = () =>
  queryOptions({
    queryKey: productKeys.storeProfile(),
    queryFn: ({ signal }) => apiRequest<unknown>("/store", { signal }),
    staleTime: 5 * 60 * 1000,
  });

export function useStoreProfileQuery() {
  return useQuery(storeProfileQueryOptions());
}
