export type Category = {
  id: string;
  slug: string;
  name: string;
  icon: string;
  description: string;
  is_food: boolean;
  sort_order: number;
};

export type Product = {
  id: string;
  category_id: string;
  name: string;
  price_cents: number;
  unit: string;
};

export type CartLine = {
  productId: string;
  name: string;
  categorySlug: string;
  priceCents: number;
  unit: string;
  quantity: number;
};

export function formatRand(cents: number): string {
  const rands = cents / 100;
  return `R${rands.toLocaleString("en-ZA", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
