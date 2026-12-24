import es from "../content/locales/es.mjs";
import zh from "../content/locales/zh.mjs";
import fr from "../content/locales/fr.mjs";
import de from "../content/locales/de.mjs";
import tr from "../content/locales/tr.mjs";
import ru from "../content/locales/ru.mjs";
import fa from "../content/locales/fa.mjs";
import ja from "../content/locales/ja.mjs";
import ko from "../content/locales/ko.mjs";

export const TRANSLATIONS = { es, zh, fr, de, tr, ru, fa, ja, ko };

const COLLECT = typeof process !== "undefined" && process.env.QET4_I18N_COLLECT === "1";
const collected = new Set();
const missing = new Map();

export function translate(lang, en) {
  if (typeof en !== "string" || en === "") return en ?? "";
  if (lang === "en" || lang === "ar") return en;
  if (COLLECT) {
    collected.add(en);
    return en;
  }
  const dict = TRANSLATIONS[lang];
  if (dict && Object.prototype.hasOwnProperty.call(dict, en)) {
    const value = dict[en];
    if (typeof value === "string" && value !== "") return value;
  }
  missing.set(`${lang}\u0000${en}`, { lang, en });
  return en;
}

export function localize(lang, ar, en) {
  if (lang === "ar") return ar ?? en ?? "";
  if (lang === "en") return en ?? ar ?? "";
  if (ar === en) return en ?? ar ?? "";
  return translate(lang, en ?? ar ?? "");
}

export function collectedKeys() {
  return [...collected].sort();
}

export function missingKeys() {
  return [...missing.values()];
}
