import { ThemeToggle } from "@/components/theme-toggle";

export default function Home() {
  return (
    <main className="mx-auto flex max-w-2xl items-center justify-between px-6 py-24">
      <h1 className="text-xl font-medium">Sanket Muchhala</h1>
      <ThemeToggle />
    </main>
  );
}
