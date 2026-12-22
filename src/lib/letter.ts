import { countWords, noAccents } from "./text";

export interface LetterCheck { ok: boolean; en: string; fr: string }

const LINKS = ["tout d'abord", "d'abord", "ensuite", "enfin", "de plus", "en outre", "par ailleurs", "d'une part", "d'autre part", "cependant", "toutefois", "neanmoins", "en revanche", "pourtant", "par consequent", "c'est pourquoi", "ainsi", "donc", "en effet", "car", "puisque", "parce que", "grace a", "a cause de", "par exemple", "notamment", "bien que", "meme si", "certes", "en conclusion", "pour conclure", "en somme", "afin de", "afin que", "pour que", "en premier lieu", "premierement", "deuxiemement", "mais", "or", "malgre"];
const CASUAL = ["ca", "super", "truc", "bosser", "boulot", "sympa", "cool", "mec", "t'es", "y'a", "ouais", "bref", "gars", "fric"];

const has = (text: string, w: string) => new RegExp(`(^|[^\\p{L}'])${w}(?=$|[^\\p{L}])`, "u").test(text);

/** What a page can check on its own: length, frame, paragraphs, connectors, register. The rest needs a reader. */
export function checkLetter(text: string, formal = true): LetterCheck[] {
  const t = noAccents(text.replace(/\n/g, " \n "));
  const words = countWords(text);
  const paras = text.split(/\n+/).filter((p) => countWords(p) > 12).length;
  const links = LINKS.filter((l) => has(t, l));
  const casual = CASUAL.filter((l) => has(t, l));
  const out: LetterCheck[] = [
    { ok: words >= 250, en: `${words} words. The minimum is 250.`, fr: `${words} mots. Le minimum est de 250.` },
    { ok: paras >= 3, en: `${paras} real paragraph${paras === 1 ? "" : "s"}. Aim for an introduction, two or three parts and a conclusion.`, fr: `${paras} paragraphe${paras > 1 ? "s" : ""}. Il faut une introduction, deux ou trois parties et une conclusion.` },
    { ok: links.length >= 6, en: `${links.length} different connectors${links.length ? "" : " yet"}. Six or more keeps the reader on track.`, fr: `${links.length} articulateur${links.length > 1 ? "s" : ""} différent${links.length > 1 ? "s" : ""}. Visez-en au moins six.` },
  ];
  if (formal) {
    out.push({ ok: /^\s*(chers?|cheres?|madame|monsieur|mesdames|messieurs|mademoiselle|bonjour)/.test(noAccents(text.slice(0, 400)).trim()) || /\b(madame|monsieur|mesdames|messieurs)\b/.test(t.slice(0, 400)), en: "Opens with a greeting (Madame, Monsieur…).", fr: "Commence par une formule d’appel (Madame, Monsieur…)." });
    out.push({ ok: /(salutations|cordialement|sentiments|consideration|remercie|respectueu)/.test(t.slice(-420)), en: "Closes with a polite formula.", fr: "Se termine par une formule de politesse." });
  }
  out.push({ ok: casual.length === 0, en: casual.length ? `Too casual for a formal text: ${casual.join(", ")}.` : "No casual words spotted.", fr: casual.length ? `Trop familier : ${casual.join(", ")}.` : "Pas de mot familier repéré." });
  return out;
}
