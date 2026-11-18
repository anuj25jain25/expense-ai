import { AppGate } from "../components/AppGate";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pb-10 pt-6">
      <p className="font-display text-lg font-semibold text-accent">
        Expense AI
      </p>

      <h1 className="mt-10 font-display text-[2.5rem] font-bold leading-[1.05] tracking-tight text-ink">
        Snap a receipt. See where the money went.
      </h1>
      <p className="mt-4 text-mist">
        Add a photo or PDF of a receipt and Expense AI reads the store, the
        items, and the total for you.
      </p>

      <div className="mt-8">
        <AppGate />
      </div>
    </main>
  );
}
