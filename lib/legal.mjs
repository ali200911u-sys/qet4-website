import fs from "node:fs";
import { esc } from "./util.mjs";

const raw = fs.readFileSync(new URL("../content/legal/qet4-license.txt", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const allLines = raw.split("\n");
const splitAt = allLines.findIndex((line) => line.startsWith("# [PART TWO"));
const arLines = allLines.slice(0, splitAt);
const enLines = allLines.slice(splitAt + 1);

function inline(text) {
  return esc(text)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/`([^`]+)`/g, "<code>$1</code>");
}

function renderLines(lines, lang) {
  const html = [];
  const toc = [];
  let para = [];
  let list = [];
  let quote = [];
  let articleIndex = 0;

  const flushPara = () => {
    if (para.length) {
      html.push(`<p>${para.map(inline).join(" ")}</p>`);
      para = [];
    }
  };
  const flushList = () => {
    if (list.length) {
      html.push(`<ul class="legal-list">${list.map((item) => `<li>${inline(item)}</li>`).join("")}</ul>`);
      list = [];
    }
  };
  const flushQuote = () => {
    if (quote.length) {
      html.push(`<blockquote>${quote.map(inline).join(" ")}</blockquote>`);
      quote = [];
    }
  };
  const flushAll = () => {
    flushPara();
    flushList();
    flushQuote();
  };

  for (const rawLine of lines) {
    const line = rawLine.replace(/\s+$/, "");
    const trimmed = line.trim();
    if (!trimmed) {
      flushAll();
      continue;
    }
    if (/^# \[(الجزء الأول|PART TWO)/.test(trimmed)) continue;
    if (/^# /.test(trimmed)) {
      flushAll();
      html.push(`<h2>${inline(trimmed.slice(2))}</h2>`);
      continue;
    }
    if (/^### /.test(trimmed)) {
      flushAll();
      articleIndex += 1;
      const id = lang === "ar" ? `article-${articleIndex}` : `article-${articleIndex}`;
      const text = trimmed.slice(4);
      toc.push({ id, text });
      html.push(`<h3 id="${id}">${inline(text)}</h3>`);
      continue;
    }
    if (/^#### /.test(trimmed)) {
      flushAll();
      html.push(`<h4>${inline(trimmed.slice(5))}</h4>`);
      continue;
    }
    if (trimmed === "---") {
      flushAll();
      html.push("<hr>");
      continue;
    }
    if (trimmed.startsWith("> ")) {
      flushPara();
      flushList();
      quote.push(trimmed.slice(2));
      continue;
    }
    if (trimmed.startsWith("* ")) {
      flushPara();
      flushQuote();
      list.push(trimmed.slice(2));
      continue;
    }
    if (list.length) {
      list[list.length - 1] += ` ${trimmed}`;
      continue;
    }
    if (quote.length) {
      quote[quote.length - 1] += ` ${trimmed}`;
      continue;
    }
    para.push(trimmed);
  }
  flushAll();
  return { html: html.join("\n"), toc };
}

export const LEGAL = {
  ar: renderLines(arLines, "ar"),
  en: renderLines(enLines, "en"),
};
