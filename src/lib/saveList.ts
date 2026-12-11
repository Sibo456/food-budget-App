import type { CartLine } from "./types";
import { supabase } from "./supabase";

export async function saveList(
  budgetCents: number,
  categorySlugs: string[],
  cart: CartLine[],
  totalCents: number,
): Promise<string | null> {
  const title = `Trip on ${new Date().toLocaleDateString("en-ZA", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })}`;
  const { data: list, error } = await supabase
    .from("shopping_lists")
    .insert({
      title,
      budget_cents: budgetCents,
      categories: categorySlugs,
      total_cents: totalCents,
    })
    .select("id")
    .maybeSingle();
  if (error || !list) return null;
  const listId = list.id as string;
  const items = cart.map((line) => ({
    list_id: listId,
    name: line.name,
    category_slug: line.categorySlug,
    price_cents: line.priceCents,
    quantity: line.quantity,
  }));
  if (items.length > 0) {
    const { error: itemsError } = await supabase
      .from("shopping_list_items")
      .insert(items);
    if (itemsError) return null;
  }
  return listId;
}
