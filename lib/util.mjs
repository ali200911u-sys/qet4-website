import { createHash } from "node:crypto";
import { localize } from "./i18n.mjs";

export function esc(value = "") {
  return String(value).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[ch]));
}

export function pick(lang, value) {
  if (value == null) return "";
  if (typeof value === "string") return value;
  if (lang === "ar") return value.ar ?? value.en ?? "";
  if (lang === "en") return value.en ?? value.ar ?? "";
  if (typeof value[lang] === "string") return value[lang];
  return localize(lang, value.ar ?? value.en ?? "", value.en ?? value.ar ?? "");
}

export function hashContent(content, length = 10) {
  return createHash("sha256").update(content).digest("hex").slice(0, length);
}

const DATE_LOCALES = {
  ar: "ar",
  en: "en-GB",
  es: "es-ES",
  zh: "zh-CN",
  fr: "fr-FR",
  de: "de-DE",
  tr: "tr-TR",
  ru: "ru-RU",
  fa: "fa-IR-u-ca-gregory",
  ja: "ja-JP",
  ko: "ko-KR",
};

export function formatDate(iso, lang) {
  const date = new Date(`${iso}T00:00:00Z`);
  return new Intl.DateTimeFormat(DATE_LOCALES[lang] || "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function compactText(value) {
  return String(value).replace(/\s+/g, " ").trim();
}

export function scriptHash(scriptContent) {
  return `'sha256-${createHash("sha256").update(scriptContent, "utf8").digest("base64")}'`;
}
