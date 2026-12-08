export type ProductSort = "featured" | "price-low" | "price-high" | "name";

export interface Product {
  id: string;
  sku?: string;
  slug: string;
  name: string;
  category: string;
  categoryId?: string;
  price: number; // in cents
  priceMinor?: number;
  unit: string;
  unitLabel?: string;
  summary: string;
  description?: string;
  image?: string;
  sourceAssetPath?: string | null;
  imageFit?: "cover" | "contain";
  available?: boolean;
  inStock?: boolean;
  stock?: number;
  status?: "draft" | "active" | "archived";
}

export interface ProductDetail extends Product {
  relatedProducts?: Product[];
}

export interface ProductFilters {
  q?: string;
  category?: string;
  sort?: ProductSort;
  page?: number;
  pageSize?: number;
}

export interface PaginatedProducts {
  items: Product[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface CategoryItem {
  id?: string;
  name: string;
  slug: string;
  description?: string;
  sortOrder?: number;
  status?: "draft" | "active" | "archived";
}

export interface CafeItem {
  id?: string;
  slug?: string;
  name: string;
  description?: string;
  price?: number;
  priceMinor?: number;
  priceMode?: "fixed" | "from";
  dietaryJson?: string[];
  badge?: string;
  imageSrc?: string;
}

export interface CafeSection {
  id?: string;
  slug?: string;
  title: string;
  note?: string;
  description?: string;
  imageAlt?: string;
  imageSrc?: string;
  items: CafeItem[];
}
