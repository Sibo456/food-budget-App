import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/lib/supabase";
import {
  type CartLine,
  type Category,
  type Product,
  formatRand,
} from "@/lib/types";

type Step = "budget" | "categories" | "shop" | "done";

export const Route = createFileRoute("/")({
  component: HomePage,
});

function HomePage() {
  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-4 py-8 sm:py-12">
      <header className="mb-8 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-primary-800 sm:text-4xl">
          🍽️ FoodBudget
        </h1>
        <p className="mt-2 text-base text-neutral-600">
          Plan any shop around your budget — from groceries to pet supplies
        </p>
      </header>
      <Wizard />
    </main>
  );
}

function Wizard() {
  const [step, setStep] = useState<Step>("budget");
  const [budgetCents, setBudgetCents] = useState<number>(0);
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([]);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [listId, setListId] = useState<string | null>(null);

  const totalCents = cart.reduce(
    (sum, line) => sum + line.priceCents * line.quantity,
    0,
  );

  function restart() {
    setStep("budget");
    setBudgetCents(0);
    setSelectedSlugs([]);
    setCart([]);
    setListId(null);
  }

  switch (step) {
    case "budget":
      return (
        <BudgetStep
          onNext={(cents) => {
            setBudgetCents(cents);
            setStep("categories");
          }}
        />
      );
    case "categories":
      return (
        <CategoryStep
          selectedSlugs={selectedSlugs}
          onChange={setSelectedSlugs}
          budgetCents={budgetCents}
          onBack={() => setStep("budget")}
          onNext={() => setStep("shop")}
        />
      );
    case "shop":
      return (
        <ShopStep
          budgetCents={budgetCents}
          selectedSlugs={selectedSlugs}
          cart={cart}
          setCart={setCart}
          totalCents={totalCents}
          onBack={() => setStep("categories")}
          onFinish={async () => {
            const id = await saveList(
              budgetCents,
              selectedSlugs,
              cart,
              totalCents,
            );
            if (id) setListId(id);
            setStep("done");
          }}
        />
      );
    case "done":
      return (
        <SummaryStep
          budgetCents={budgetCents}
          totalCents={totalCents}
          cart={cart}
          listId={listId}
          onRestart={restart}
        />
      );
  }
}

function BudgetStep({ onNext }: { onNext: (cents: number) => void }) {
  const [value, setValue] = useState("");
  const parsed = Number(value);
  const valid = value !== "" && Number.isFinite(parsed) && parsed > 0;

  return (
    <section className="animate-fade-up mx-auto max-w-md rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm sm:p-8">
      <h2 className="text-xl font-semibold text-neutral-900">
        What is your budget?
      </h2>
      <p className="mt-1 text-sm text-neutral-600">
        Enter the amount you want to spend
      </p>
      <label className="mt-6 block">
        <span className="text-sm font-medium text-neutral-800">
          Budget (Rand)
        </span>
        <div className="relative mt-2">
          <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 font-semibold text-primary-600">
            R
          </span>
          <input
            type="number"
            min="1"
            step="0.01"
            inputMode="decimal"
            placeholder="500"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && valid) onNext(Math.round(parsed * 100));
            }}
            className="w-full rounded-xl border-2 border-neutral-200 py-3 pr-4 pl-10 text-lg transition-colors focus:border-primary-500 focus:outline-none"
          />
        </div>
      </label>
      <button
        type="button"
        disabled={!valid}
        onClick={() => onNext(Math.round(parsed * 100))}
        className="mt-6 w-full rounded-xl bg-primary-600 py-3 font-semibold text-white transition-colors hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Continue
      </button>
    </section>
  );
}

function CategoryStep({
  selectedSlugs,
  onChange,
  budgetCents,
  onBack,
  onNext,
}: {
  selectedSlugs: string[];
  onChange: (slugs: string[]) => void;
  budgetCents: number;
  onBack: () => void;
  onNext: () => void;
}) {
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data, error: err } = await supabase
        .from("categories")
        .select("*")
        .order("sort_order");
      if (cancelled) return;
      if (err) {
        setError("Could not load categories. Please try again.");
        return;
      }
      setCategories(data as Category[]);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  function toggle(slug: string) {
    onChange(
      selectedSlugs.includes(slug)
        ? selectedSlugs.filter((s) => s !== slug)
        : [...selectedSlugs, slug],
    );
  }

  return (
    <section className="animate-fade-up rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-xl font-semibold text-neutral-900">
            Which categories are you shopping for?
          </h2>
          <p className="mt-1 text-sm text-neutral-600">
            Pick as many as you like — your budget of{" "}
            <span className="font-semibold text-primary-700">
              {formatRand(budgetCents)}
            </span>{" "}
            covers them all
          </p>
        </div>
        <span className="rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-700">
          {selectedSlugs.length} selected
        </span>
      </div>

      {error && (
        <p className="mt-4 rounded-lg bg-danger-100 px-4 py-3 text-sm text-danger-600">
          {error}
        </p>
      )}

      {!categories && !error && (
        <p className="mt-8 text-center text-sm text-neutral-500">
          Loading categories…
        </p>
      )}

      {categories && (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {categories.map((cat) => {
            const selected = selectedSlugs.includes(cat.slug);
            return (
              <button
                key={cat.slug}
                type="button"
                aria-pressed={selected}
                onClick={() => toggle(cat.slug)}
                className={`card-hover rounded-xl border-2 p-4 text-center ${
                  selected
                    ? "border-primary-600 bg-primary-50"
                    : "border-neutral-200 bg-white"
                }`}
              >
                <span className="block text-3xl" aria-hidden>
                  {cat.icon}
                </span>
                <span
                  className={`mt-2 block text-sm font-semibold ${
                    selected ? "text-primary-800" : "text-neutral-800"
                  }`}
                >
                  {cat.name}
                </span>
                <span className="mt-1 block text-xs text-neutral-500">
                  {cat.description}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <div className="mt-8 flex gap-3">
        <button
          type="button"
          onClick={onBack}
          className="rounded-xl bg-neutral-100 px-5 py-3 font-semibold text-neutral-700 transition-colors hover:bg-neutral-200"
        >
          Back
        </button>
        <button
          type="button"
          disabled={selectedSlugs.length === 0}
          onClick={onNext}
          className="flex-1 rounded-xl bg-primary-600 py-3 font-semibold text-white transition-colors hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Continue
        </button>
      </div>
    </section>
  );
}

function ShopStep({
  budgetCents,
  selectedSlugs,
  cart,
  setCart,
  totalCents,
  onBack,
  onFinish,
}: {
  budgetCents: number;
  selectedSlugs: string[];
  cart: CartLine[];
  setCart: (lines: CartLine[]) => void;
  totalCents: number;
  onBack: () => void;
  onFinish: () => void;
}) {
  const [productsBySlug, setProductsBySlug] = useState<
    Record<string, Product[]> | null
  >(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const remaining = budgetCents - totalCents;
  const percent = Math.min(100, Math.round((totalCents / budgetCents) * 100));

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data, error: err } = await supabase
        .from("products")
        .select("id, category_id, name, price_cents, unit, categories!inner(slug)")
        .in("categories.slug", selectedSlugs)
        .order("name");
      if (cancelled) return;
      if (err) {
        setError("Could not load products. Please try again.");
        return;
      }
      const rows = (data as Array<Product & { categories: { slug: string } }>) ?? [];
      const grouped: Record<string, Product[]> = {};
      for (const row of rows) {
        const product: Product = {
          id: row.id,
          category_id: row.category_id,
          name: row.name,
          price_cents: row.price_cents,
          unit: row.unit,
        };
        (grouped[row.categories.slug] ??= []).push(product);
      }
      setProductsBySlug(grouped);
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedSlugs]);

  function addToCart(product: Product, categorySlug: string) {
    const existing = cart.find(
      (line) => line.productId === product.id,
    );
    if (existing) {
      setCart(
        cart.map((line) =>
          line.productId === product.id
            ? { ...line, quantity: line.quantity + 1 }
            : line,
        ),
      );
    } else {
      setCart([
        ...cart,
        {
          productId: product.id,
          name: product.name,
          categorySlug,
          priceCents: product.price_cents,
          unit: product.unit,
          quantity: 1,
        },
      ]);
    }
  }

  function changeQuantity(productId: string, delta: number) {
    const next = cart
      .map((line) =>
        line.productId === productId
          ? { ...line, quantity: line.quantity + delta }
          : line,
      )
      .filter((line) => line.quantity > 0);
    setCart(next);
  }

  const remainingAfter = useMemo(() => remaining, [remaining]);

  return (
    <section className="animate-fade-up space-y-6">
      <div className="sticky top-0 z-10 rounded-2xl border border-neutral-200 bg-white/95 p-5 shadow-sm backdrop-blur">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold text-neutral-900">
            Your shopping trip
          </h2>
          <span
            className={`text-lg font-bold ${
              remainingAfter < 0 ? "text-danger-600" : "text-primary-700"
            }`}
          >
            {remainingAfter < 0
              ? `${formatRand(Math.abs(remainingAfter))} over budget`
              : `${formatRand(remainingAfter)} left`}
          </span>
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-neutral-100">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              percent >= 100 ? "bg-danger-500" : "bg-primary-500"
            }`}
            style={{ width: `${percent}%` }}
          />
        </div>
        <p className="mt-2 text-xs text-neutral-500">
          {formatRand(totalCents)} of {formatRand(budgetCents)}
        </p>
      </div>

      {error && (
        <p className="rounded-lg bg-danger-100 px-4 py-3 text-sm text-danger-600">
          {error}
        </p>
      )}

      {!productsBySlug && !error && (
        <p className="text-center text-sm text-neutral-500">
          Loading products…
        </p>
      )}

      {productsBySlug &&
        selectedSlugs.map((slug) => {
          const products = productsBySlug[slug] ?? [];
          const category = CATEGORY_LOOKUP[slug];
          return (
            <div
              key={slug}
              className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm"
            >
              <h3 className="mb-4 flex items-center gap-2 font-semibold text-neutral-900">
                <span className="text-xl" aria-hidden>
                  {category?.icon ?? "🛒"}
                </span>
                {category?.name ?? slug}
              </h3>
              <ul className="grid gap-2 sm:grid-cols-2">
                {products.map((product) => {
                  const line = cart.find((l) => l.productId === product.id);
                  return (
                    <li
                      key={product.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-neutral-100 bg-neutral-50 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-neutral-900">
                          {product.name}
                        </p>
                        <p className="text-xs text-neutral-500">{product.unit}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-semibold text-neutral-900">
                          {formatRand(product.price_cents)}
                        </span>
                        {line ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              aria-label={`Remove one ${product.name}`}
                              onClick={() => changeQuantity(product.id, -1)}
                              className="h-8 w-8 rounded-lg bg-neutral-200 font-bold text-neutral-700 transition-colors hover:bg-neutral-300"
                            >
                              −
                            </button>
                            <span className="w-6 text-center text-sm font-semibold">
                              {line.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label={`Add one ${product.name}`}
                              onClick={() => addToCart(product, slug)}
                              className="h-8 w-8 rounded-lg bg-primary-600 font-bold text-white transition-colors hover:bg-primary-700"
                            >
                              +
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => addToCart(product, slug)}
                            className="rounded-lg bg-primary-50 px-3 py-1.5 text-sm font-semibold text-primary-700 transition-colors hover:bg-primary-100"
                          >
                            Add
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}

      {cart.length > 0 && (
        <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
          <h3 className="mb-4 font-semibold text-neutral-900">In your basket</h3>
          <ul className="divide-y divide-neutral-100">
            {cart.map((line) => (
              <li
                key={line.productId}
                className="flex items-center justify-between gap-3 py-2 text-sm"
              >
                <span className="truncate text-neutral-800">
                  {line.name} × {line.quantity}
                </span>
                <span className="font-semibold text-neutral-900">
                  {formatRand(line.priceCents * line.quantity)}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex items-center justify-between border-t border-neutral-200 pt-3 font-bold text-neutral-900">
            <span>Total</span>
            <span>{formatRand(totalCents)}</span>
          </div>
        </div>
      )}

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onBack}
          className="rounded-xl bg-neutral-100 px-5 py-3 font-semibold text-neutral-700 transition-colors hover:bg-neutral-200"
        >
          Back
        </button>
        <button
          type="button"
          disabled={cart.length === 0 || saving}
          onClick={async () => {
            setSaving(true);
            try {
              await onFinish();
            } finally {
              setSaving(false);
            }
          }}
          className="flex-1 rounded-xl bg-primary-600 py-3 font-semibold text-white transition-colors hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {saving ? "Saving…" : "Finish & save list"}
        </button>
      </div>
    </section>
  );
}

function SummaryStep({
  budgetCents,
  totalCents,
  cart,
  listId,
  onRestart,
}: {
  budgetCents: number;
  totalCents: number;
  cart: CartLine[];
  listId: string | null;
  onRestart: () => void;
}) {
  const remaining = budgetCents - totalCents;
  return (
    <section className="animate-fade-up mx-auto max-w-md rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm sm:p-8">
      <h2 className="text-xl font-semibold text-neutral-900">
        Shopping list saved
      </h2>
      <p className="mt-1 text-sm text-neutral-600">
        {listId
          ? "Your list is stored and ready for your next trip."
          : "We could not save this list — but here is your summary."}
      </p>
      <dl className="mt-6 space-y-3 rounded-xl bg-neutral-50 p-4 text-sm">
        <div className="flex justify-between">
          <dt className="text-neutral-600">Budget</dt>
          <dd className="font-semibold">{formatRand(budgetCents)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-neutral-600">Total</dt>
          <dd className="font-semibold">{formatRand(totalCents)}</dd>
        </div>
        <div className="flex justify-between border-t border-neutral-200 pt-3">
          <dt className="text-neutral-600">
            {remaining < 0 ? "Over budget by" : "Left over"}
          </dt>
          <dd
            className={`font-bold ${
              remaining < 0 ? "text-danger-600" : "text-primary-700"
            }`}
          >
            {formatRand(Math.abs(remaining))}
          </dd>
        </div>
      </dl>
      <ul className="mt-4 space-y-1 text-sm text-neutral-700">
        {cart.map((line) => (
          <li key={line.productId} className="flex justify-between gap-3">
            <span>
              {line.name} × {line.quantity}
            </span>
            <span>{formatRand(line.priceCents * line.quantity)}</span>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={onRestart}
        className="mt-6 w-full rounded-xl bg-primary-600 py-3 font-semibold text-white transition-colors hover:bg-primary-700"
      >
        Start over
      </button>
    </section>
  );
}

const CATEGORY_LOOKUP: Record<string, Category> = {};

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
    await supabase.from("shopping_list_items").insert(items);
  }
  return listId;
}
