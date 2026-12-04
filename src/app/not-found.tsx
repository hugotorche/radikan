import Link from "next/link";
import { Tr } from "@/components/tr";
import { Button } from "@/components/ui/button";
import { ui } from "@/lib/i18n";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-start justify-center px-6">
      <p className="text-[11px] font-semibold tracking-[0.18em] text-seal">RADIKAN</p>
      <h1 className="mt-2 font-display text-3xl text-ink">
        <Tr {...ui.notFoundTitle} />
      </h1>
      <p className="mt-2 text-sm text-muted">
        <Tr {...ui.notFoundBody} />
      </p>
      <Button className="mt-6" asChild>
        <Link href="/">
          <Tr {...ui.back} />
        </Link>
      </Button>
    </main>
  );
}
