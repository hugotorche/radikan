import { getKanji, radicalPosition, resolvePart, validateData } from "../src/lib/db";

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
if (radicalPosition(kyuu) !== "à gauche") throw new Error("休 : radical à gauche");
if (radicalPosition(kei) !== "en bas") throw new Error("警 : radical en bas");
if (radicalPosition(motomeru) !== null) throw new Error("求 : pas de position dessinée");
if (radicalPosition(inu) !== "dans la pièce à droite") throw new Error("乾 : radical dans 乞");

console.log(`ok ${getKanji("話")?.char} et 16 autres`);
