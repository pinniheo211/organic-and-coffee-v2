export interface CafeMenuItem {
  name: string;
  description?: string;
  /** Price in AUD, formatted as a decimal string. */
  price?: string;
  imageSrc?: string;
  dietary?: string[];
}

export interface CafeMenuSection {
  id: string;
  title: string;
  note?: string;
  imageSrc?: string;
  imageAlt?: string;
  items: CafeMenuItem[];
}