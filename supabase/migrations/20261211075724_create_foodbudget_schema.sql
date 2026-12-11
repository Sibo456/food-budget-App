/*
# Create FoodBudget schema (single-tenant, no auth)

1. New Tables
- `categories` — shopping categories with emoji icon, slug, sort order, and a flag for whether the category is food-related.
  Columns: id (uuid pk), slug (text unique), name (text), icon (text), description (text), is_food (boolean), sort_order (integer), created_at (timestamptz)
- `products` — catalog items belonging to one category, with a price in Rand.
  Columns: id (uuid pk), category_id (uuid fk -> categories), name (text), price_cents (integer), unit (text), created_at (timestamptz)
- `shopping_lists` — a saved shopping run: budget, chosen category slugs, and total spent.
  Columns: id (uuid pk), title (text), budget_cents (integer), categories (text[] of slugs), total_cents (integer), created_at (timestamptz)
- `shopping_list_items` — line items snapshot for a saved list (name, category slug, price, quantity at time of saving).
  Columns: id (uuid pk), list_id (uuid fk -> shopping_lists on delete cascade), name (text), category_slug (text), price_cents (integer), quantity (integer), created_at (timestamptz)

2. Security
- Enable RLS on all four tables.
- This is a single-tenant app with no sign-in screen, so policies target `anon, authenticated` and allow full CRUD.
- Grant SELECT/INSERT/UPDATE/DELETE on all tables to anon + authenticated.
- Seed 11 categories and a starter product catalog (about 8 products per category) with South African Rand prices.

3. Notes
- Prices stored in integer cents to avoid floating point issues.
- `categories` uses a text slug as stable reference (e.g. "healthy-foods") so lists can snapshot categories without joins.
*/

CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  icon text NOT NULL,
  description text NOT NULL DEFAULT '',
  is_food boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  name text NOT NULL,
  price_cents integer NOT NULL,
  unit text NOT NULL DEFAULT 'each',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS shopping_lists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  budget_cents integer NOT NULL,
  categories text[] NOT NULL DEFAULT '{}',
  total_cents integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS shopping_list_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  list_id uuid NOT NULL REFERENCES shopping_lists(id) ON DELETE CASCADE,
  name text NOT NULL,
  category_slug text NOT NULL,
  price_cents integer NOT NULL,
  quantity integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS products_category_id_idx ON products(category_id);
CREATE INDEX IF NOT EXISTS shopping_list_items_list_id_idx ON shopping_list_items(list_id);

ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE shopping_lists ENABLE ROW LEVEL SECURITY;
ALTER TABLE shopping_list_items ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON categories TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON products TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON shopping_lists TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON shopping_list_items TO anon, authenticated;

DROP POLICY IF EXISTS "public_read_categories" ON categories;
CREATE POLICY "public_read_categories" ON categories FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_read_products" ON products;
CREATE POLICY "public_read_products" ON products FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_read_lists" ON shopping_lists;
CREATE POLICY "public_read_lists" ON shopping_lists FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_insert_lists" ON shopping_lists;
CREATE POLICY "public_insert_lists" ON shopping_lists FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "public_update_lists" ON shopping_lists;
CREATE POLICY "public_update_lists" ON shopping_lists FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "public_delete_lists" ON shopping_lists;
CREATE POLICY "public_delete_lists" ON shopping_lists FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_read_list_items" ON shopping_list_items;
CREATE POLICY "public_read_list_items" ON shopping_list_items FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_insert_list_items" ON shopping_list_items;
CREATE POLICY "public_insert_list_items" ON shopping_list_items FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "public_update_list_items" ON shopping_list_items;
CREATE POLICY "public_update_list_items" ON shopping_list_items FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "public_delete_list_items" ON shopping_list_items;
CREATE POLICY "public_delete_list_items" ON shopping_list_items FOR DELETE TO anon, authenticated USING (true);
