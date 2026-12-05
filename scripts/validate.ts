import { allKanji, getKanji, radicalPlace, resolvePart, validateData } from "../src/lib/db";
import { componentVocab, kanjiUsingComponent } from "../src/lib/component-uses";
import { filterKanji, searchKanji } from "../src/lib/search";
import { buildFigure } from "../src/lib/kanjivg";
import { readFileSync } from "node:fs";

const errors = validateData();
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}

const kyuu = getKanji("休");
const kei = getKanji("警");
const motomeru = getKanji("求");
const inu = getKanji("乾");
if (!kyuu?.structure || kyuu.structure.layout !== "lr") {
  throw new Error("休 devrait se lire de gauche à droite");
}
const ninben = resolvePart(kyuu.structure.parts[0]);
if (!ninben.radical || ninben.char !== "亻") throw new Error("Le radical de 休 est 亻");
if (!kei?.structure || kei.structure.layout !== "tb") throw new Error("警 est haut-bas");
const gon = resolvePart(kei.structure.parts[1]);
if (!gon.radical || gon.char !== "言") throw new Error("Le radical de 警 est 言, en bas");
if (motomeru?.structure) throw new Error("求 ne se décompose pas");
if (motomeru?.radicalId !== "mizu") throw new Error("Le radical de 求 est 水");
if (!inu?.structure) throw new Error("乾 a une décomposition");
const otsuHost = resolvePart(inu.structure.parts[1]);
if (!otsuHost.containsRadical || otsuHost.char !== "乞") {
  throw new Error("乙 est contenu dans 乞");
}
if (radicalPlace(kyuu) !== "left") throw new Error("休 : radical à gauche");
if (radicalPlace(kei) !== "bottom") throw new Error("警 : radical en bas");
if (radicalPlace(motomeru) !== null) throw new Error("求 : pas de position dessinée");
if (radicalPlace(inu) !== "inside-right") throw new Error("乾 : radical dans 乞");

const chars = (query: string, lang: "fr" | "en" | "ja") =>
  filterKanji(allKanji(), query, lang).map((entry) => entry.char).join("");
if (!chars("repos", "fr").includes("休")) throw new Error("FR repos");
if (filterKanji(allKanji(), "キュウ", "fr").some((entry) => entry.char === "休")) {
  throw new Error("FR ne cherche pas la lecture de 休");
}
if (!chars("rest", "en").includes("休")) throw new Error("EN rest");
if (chars("repos", "en") !== "") throw new Error("EN ignore le sens français");
if (!chars("休む", "ja").includes("休")) throw new Error("JA 休む");
if (!chars("キュウ", "ja").includes("休") || !chars("キュウ", "ja").includes("求")) throw new Error("JA キュウ");
if (!chars("きゅう", "ja").includes("休")) throw new Error("JA hiragana");
if (!chars("やすむ", "ja").includes("休")) throw new Error("JA やすむ");
if (!chars("やす", "ja").includes("休")) throw new Error("JA やす");
for (const lang of ["fr", "en", "ja"] as const) {
  const gon = searchKanji(allKanji(), "言", lang);
  const found = gon.kanji.map((entry) => entry.char).join("");
  if (!gon.radicals.some((sense) => sense.chars.includes("言"))) throw new Error(`言 est un radical en ${lang}`);
  if (!found.includes("警") || !found.includes("話")) throw new Error(`言 devrait inclure 警 et 話 en ${lang}`);
}
const parole = searchKanji(allKanji(), "parole", "fr");
if (!parole.radicals.some((sense) => sense.chars[0] === "言")) throw new Error("parole → 言");
if (!parole.kanji.some((entry) => entry.char === "話")) throw new Error("parole liste 話");
if (searchKanji(allKanji(), "parole", "en").radicals.length) throw new Error("EN ignore parole");
const eau = searchKanji(allKanji(), "eau", "fr");
if (!eau.radicals.some((sense) => sense.chars.includes("氵") && sense.chars.includes("水"))) {
  throw new Error("eau → 氵/水");
}
if (eau.radicals.some((sense) => sense.chars.includes("刂"))) throw new Error("eau ne doit pas prendre couteau");
const water = searchKanji(allKanji(), "water", "en");
if (!water.radicals.some((sense) => sense.chars.includes("氵"))) throw new Error("water → 氵");
if (searchKanji(allKanji(), "water", "fr").radicals.length) throw new Error("FR ignore water");
const person = searchKanji(allKanji(), "personne", "fr");
if (!person.radicals.some((sense) => sense.chars.includes("亻") && sense.chars.includes("人"))) {
  throw new Error("personne → 亻/人");
}
if (!person.kanji.some((entry) => entry.char === "休")) throw new Error("personne liste 休");
if (!searchKanji(allKanji(), "parler", "fr").kanji.some((entry) => entry.char === "話")) {
  throw new Error("parler trouve 話");
}
if (searchKanji(allKanji(), "やすむ", "ja").radicals.length) throw new Error("JA ne cherche pas un sens français");
if (!searchKanji(allKanji(), "亻", "fr").radicals.some((sense) => sense.chars.includes("亻"))) {
  throw new Error("亻 est un radical");
}
if (allKanji().length < 600) throw new Error("la liste N5–N3 est incomplète");

const kyuuSvg = readFileSync("public/kanjivg/04f11.svg", "utf8");
const kyuuFigure = buildFigure(kyuu, kyuuSvg);
if (kyuuFigure.whole || kyuuFigure.defaultId !== "ninben") throw new Error("休 : dessin en deux pièces, radical 亻");
const inuSvg = readFileSync(`public/kanjivg/${inu.char.codePointAt(0)!.toString(16).padStart(5, "0")}.svg`, "utf8");
const inuFigure = buildFigure(inu, inuSvg);
if (inuFigure.whole || !inuFigure.zones.some((zone) => zone.char === "𠦝")) {
  throw new Error("乾 : la pièce gauche est 𠦝");
}
const charsOf = (ref: string, glyph: string) => kanjiUsingComponent(ref, glyph).map((entry) => entry.char);
const gonUsers = charsOf("gonben", "言");
if (!gonUsers.includes("話") || !gonUsers.includes("語") || !gonUsers.includes("読") || !gonUsers.includes("言")) {
  throw new Error("言 devrait rassembler les kanji qui le portent");
}
if (gonUsers.indexOf("話") > gonUsers.indexOf("警")) throw new Error("言 : N5 avant N3");
const ninUsers = charsOf("ninben", "亻");
if (!ninUsers.includes("休") || ninUsers.indexOf("人") > ninUsers.indexOf("休")) {
  throw new Error("亻 : 人 puis 休");
}
const shinUsers = charsOf("shinnyou", "辶");
if (!shinUsers.includes("送") || !shinUsers.includes("迷")) throw new Error("辶 : 送 et 迷");
if (!charsOf("tehen", "扌").includes("持") || !charsOf("tehen", "扌").includes("手")) {
  throw new Error("扌 : 持 et 手");
}
const tera = charsOf("寺", "寺");
if (tera[0] !== "時" || !tera.includes("持")) throw new Error("寺 : 時 puis 持");
const vocab = componentVocab(kanjiUsingComponent("寺", "寺"), [
  {
    時: [
      { w: "時代", k: "じだい", en: "period", fr: "", lv: null },
      { w: "時間", k: "じかん", en: "time", fr: "heure", lv: "N5" },
    ],
    持: [{ w: "持つ", k: "もつ", en: "to hold", fr: "tenir", lv: "N4" }],
  },
]);
if (vocab.map((row) => row.word.w).join(",") !== "時間,持つ") throw new Error("les mots du composant suivent N5 puis N4");
if (!vocab[0].carriers.includes("時") || !vocab[1].carriers.includes("持")) {
  throw new Error("chaque mot montre le kanji qui porte le composant");
}

let tappable = 0;
for (const kanji of allKanji()) {
  const code = kanji.char.codePointAt(0)!.toString(16).padStart(5, "0");
  const svg = readFileSync(`public/kanjivg/${code}.svg`, "utf8");
  const figure = buildFigure(kanji, svg);
  if (!figure.whole) tappable += 1;
  if (kanji.char === "国") {
    if (figure.whole || figure.zones.map((zone) => zone.char).join("") !== "囗玉") {
      throw new Error("国 : 囗 et 玉, le cadre en une seule cible");
    }
    if (figure.zones.find((zone) => zone.id === figure.defaultId)?.char !== "囗") {
      throw new Error("国 : le radical 囗 est sélectionné");
    }
  }
  if (kanji.char === "言" && !figure.whole) throw new Error("言 reste un dessin entier");
  if (kanji.char === "画") {
    if (!figure.whole) throw new Error("画 : le radical n'est pas un groupe");
    const chips = (figure.chips ?? []).map((zone) => zone.char).join("");
    if (chips !== "一由凵") throw new Error(`画 : puces ${chips}`);
  }
  if (kanji.char === "言" && figure.chips?.length) throw new Error("言 n'a pas de pièces séparées");
  if (kanji.char === "休" && figure.chips?.length) throw new Error("休 est cliquable, sans puces");
  if (kanji.char === "術" && !figure.whole) throw new Error("術 : groupe sans élément, repli");
}
if (tappable < 480) throw new Error(`trop peu de kanji tappables (${tappable})`);
console.log(`ok ${allKanji().length} kanji, ${tappable} tappables, dont ${getKanji("話")?.char}`);
