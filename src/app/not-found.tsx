import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-start justify-center px-6">
      <p className="text-[11px] font-semibold tracking-[0.18em] text-seal">RADIKAN</p>
      <h1 className="mt-2 font-display text-3xl text-ink">Ce kanji n&apos;est pas dans la liste.</h1>
      <p className="mt-2 text-sm text-muted">Les dix-sept fiches de cette version sont sur l&apos;accueil.</p>
      <Button className="mt-6" asChild>
        <Link href="/">Retour à la liste</Link>
      </Button>
    </main>
  );
}
