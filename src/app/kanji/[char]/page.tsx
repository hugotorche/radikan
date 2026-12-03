import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { KanjiDetail } from "@/components/kanji-detail";
import { allKanji, getKanji } from "@/lib/db";

type Params = { char: string };

export function generateStaticParams(): Params[] {
  return allKanji().map((kanji) => ({ char: kanji.char }));
}

export const dynamicParams = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { char } = await params;
  const kanji = getKanji(decodeURIComponent(char));
  if (!kanji) return { title: "Introuvable" };
  return { title: `${kanji.char} · ${kanji.meaningsFr[0]}` };
}

export default async function KanjiPage({ params }: { params: Promise<Params> }) {
  const { char } = await params;
  const kanji = getKanji(decodeURIComponent(char));
  if (!kanji) notFound();
  return (
    <main>
      <KanjiDetail kanji={kanji} />
    </main>
  );
}
