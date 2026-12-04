import { allKanji, getKanji, radicalPlace, resolvePart, validateData } from "../src/lib/db";
import { filterKanji } from "../src/lib/search";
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
  const gon = chars("言", lang);
  if (!gon.includes("警") || !gon.includes("話")) throw new Error(`言 devrait inclure 警 et 話 en ${lang}`);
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
console.log(`ok ${allKanji().length} kanji, dont ${getKanji("話")?.char}`);
