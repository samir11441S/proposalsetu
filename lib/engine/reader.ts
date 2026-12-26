import type { Analysis, Requirement } from "@/lib/types";
import { findDeadline, formatBangla, toAsciiDigits, toBanglaDigits } from "./dates";

type Type = Requirement["type"];
type Category = Requirement["category"];
const nfc = (s: string) => s.normalize("NFC");
const bn = (...w: string[]) => w.map((x) => nfc(x));

// Trigger words exactly as written in rules EX-01 to EX-03.
const BASE: Record<Type, { re: RegExp; bn: string[] }> = {
  PROHIBITION: { re: /\b(must not|shall not|not eligible)\b/i, bn: bn("যাবে না") },
  MANDATORY: { re: /\b(must|shall|required|mandatory|will be rejected)\b/i, bn: bn("করতে হবে", "আবশ্যক", "বাধ্যতামূলক") },
  DESIRABLE: { re: /\b(should|preferred|encouraged)\b/i, bn: bn("অগ্রাধিকার") },
};
// General variants of the same rules, added after the first evaluation run. None of them names a sample.
const VARIANT: Record<Type, { re: RegExp; bn: string[] }> = {
  PROHIBITION: { re: /\b(may not|cannot|can not|ineligible|not (?:be )?(?:allowed|permitted|allowable)|prohibited|do not)\b/i, bn: bn("পারবে না", "পারবেন না", "নিষিদ্ধ", "যোগ্য নয়") },
  MANDATORY: { re: /\b(ha(?:s|ve) to|needs? to|will not be (?:considered|accepted)|will be disqualified|compulsory|obligatory)\b|^(?:please )?(?:submit|attach|include|provide|enclose|upload)\b/i, bn: bn("তে হবে", "গ্রহণ করা হবে না", "বাতিল হবে", "প্রয়োজন হবে") },
  DESIRABLE: { re: /\b(desirable|advantageous|recommended|an advantage|encourages?)\b/i, bn: bn("উৎসাহিত", "বাঞ্ছনীয়") },
};
const RULE_OF: Record<Type, string> = { PROHIBITION: "EX-03", MANDATORY: "EX-01", DESIRABLE: "EX-02" };
const NEGATED = /\b(?:is|are|be)?\s*not\s+(?:be\s+)?(?:required|mandatory|compulsory)\b|\bno\s+[\w\s-]{1,30}(?:is|are)\s+required\b/gi;

export interface Hit { type: Type; ruleId: string; trigger: string; variant: boolean }
export interface ReadOptions { rulesOff?: string[]; variants?: boolean; corrections?: Record<string, Type>; prefix?: string; callId?: string }

export function classify(raw: string, { rulesOff = [], variants = true }: ReadOptions = {}): Hit | null {
  const text = nfc(raw).replace(/^\s*(?:[-*•–]|\(?[a-z0-9]{1,3}[.)])\s+/i, "");
  const cleaned = text.replace(NEGATED, " ");
  // Order matters: a prohibition is checked before a duty (EX-03).
  for (const [set, variant] of [[BASE, false], [VARIANT, true]] as const) {
    if (variant && !variants) continue;
    for (const type of ["PROHIBITION", "MANDATORY", "DESIRABLE"] as const) {
      if (rulesOff.includes(RULE_OF[type])) continue;
      const s = type === "PROHIBITION" ? text : cleaned;
      const trigger = s.match(set[type].re)?.[0] ?? set[type].bn.find((w) => s.includes(w));
      if (trigger) return { type, ruleId: RULE_OF[type], trigger: trigger.trim(), variant };
    }
  }
  return null;
}

const CATS: [Exclude<Category, "unclear">, RegExp][] = [
  ["eligibility", /eligib|legally registered|registered (?:non|ngo|on the)|years? of experience|valid registration|trade licen[cs]e|debarred|tenderer must have|applicants? must (?:be|have)|যোগ্যতা|নিবন্ধিত|অভিজ্ঞতা|ব্যুরোর নিবন্ধন/gi],
  ["budget", /budget|\bcosts?\b|overhead|\bprices?\b|\btaka\b|\bTk\b|US\$|\bVAT\b|income tax|tender security|\bfunds?\b|purchase|receipts|invoice|\bfee\b|equipment above|বাজেট|ব্যয়|টাকা|খরচ|ভাতা|কোনো ফি/gi],
  ["documents", /certificate|audit|attach|clearance|licen[cs]e|letter|\bCVs?\b|annex|সনদ|নিরীক্ষা|কাগজপত্র|প্রত্যয়ন|সংযুক্ত|নীতিমালা/gi],
  ["submission", /submi(?:t|ssion)|portal|\bpages?\b|\bpdf\b|\bfont\b|written in|proposals? (?:must be emailed|will be)|applications? will|tenders? (?:must|will)|deadline|closing|contact person|tender must stay|জমা|পৃষ্ঠা|আবেদন/gi],
  ["reporting", /report|indicator|baseline|evaluation|attendance|monitoring|feedback|প্রতিবেদন|মূল্যায়ন|সূচক/gi],
  ["safeguarding", /safeguard|children|harassment|consent|data protection|সুরক্ষা|হয়রানি/gi],
  ["staffing", /\bstaff\b|project manager|team|trainers?\b|personnel|officer|coordinator|সমন্বয়কারী|প্রশিক্ষকদের|জনবল|নিয়োগ/gi],
  ["technical", /work plan|activit|training|participants?|venues?|computer|environment|households?|nature-based|curriculum|specification|work area|income|women|partner|প্রশিক্ষণ|বাজারের|উপকারভোগী|নারীদের|প্রকল্পে/gi],
];
const CATS_N = CATS.map(([c, re]) => [c, new RegExp(nfc(re.source), re.flags)] as const);

export function categorise(raw: string, heading = ""): { category: Category; clear: boolean } {
  const text = nfc(raw);
  let best: Category = "unclear", top = 0, second = 0;
  for (const [c, re] of CATS_N) {
    const words = text.match(re)?.length ?? 0;
    const score = words + (words > 0 && nfc(heading).match(re) ? 1.5 : 0);
    if (score > top) { second = top; top = score; best = c; } else if (score > second) second = score;
  }
  return { category: best, clear: top > second };
}
const OWNER: Record<Category, Requirement["owner"]> = { eligibility: "Officer", documents: "Officer", submission: "Officer", unclear: "Officer", budget: "Finance", technical: "Program lead", reporting: "Program lead", safeguarding: "Program lead", staffing: "Program lead" };

const BULLET = /^\s*(?:[-*•–]|\(?(?:[a-z]|\d{1,2}|[ivx]{1,4}|[০-৯]{1,2})[.)])\s+/i;
const VERBS = /\b(must|shall|should|will|is|are|may|can|has|have)\b/i;
export function isHeading(line: string, prevBlank: boolean): boolean {
  const s = line.trim();
  if (!s || /[.;।?!]$/.test(s) || /^[-*•–]/.test(s)) return false;
  const words = s.split(/\s+/).length;
  if (words > 10 || (VERBS.test(s) && !/^who can/i.test(s))) return false;
  if (/:$/.test(s)) return words <= 6 && !classify(s);
  const numbered = /^(?:\d{1,2}|[০-৯]{1,2}|[IVX]+|[A-Z])[.)]\s/.test(s) || /^(section|part|annex|chapter)\b/i.test(s) || s.startsWith("#");
  const upper = /[A-Z]/.test(s) && s === s.toUpperCase();
  return numbered || upper || (prevBlank && words <= 6 && !classify(s));
}
const splitSentences = (s: string) => s.split(/(?<=[.;।?!])\s+(?=[A-Z\u0980-\u09FF(])/).reduce<string[]>((out, part) => {
  const prev = out[out.length - 1];
  if (prev && /(?:\b[a-z]\.[a-z]\.|\b(?:No|Mr|Ms|Dr|approx|etc|e\.g|i\.e|U\.S)\.)$/i.test(prev)) out[out.length - 1] = `${prev} ${part}`;
  else out.push(part);
  return out;
}, []);

export const normalise = (s: string) => toAsciiDigits(nfc(s).toLowerCase()).replace(BULLET, "").replace(/[^\p{L}\p{M}\p{N}%$ ]+/gu, " ").replace(/\s+/g, " ").trim();
interface Norm { text: string; nums: string; words: Set<string> }
const toNorm = (text: string): Norm => ({ text, nums: (text.match(/\d+/g) ?? []).sort().join(), words: new Set(text.split(" ")) });
function similar(a: Norm, b: Norm) {
  if (a.text === b.text) return true;
  if (a.nums !== b.nums) return false;
  const small = Math.min(a.words.size, b.words.size), large = Math.max(a.words.size, b.words.size);
  if (small < 5 || small / large < 0.85) return false;
  let both = 0;
  for (const w of a.words) if (b.words.has(w)) both++;
  return both / (a.words.size + b.words.size - both) >= 0.85;
}

interface Unit { text: string; lines: number[]; heading: string; inherited: Hit | null }
function toUnits(text: string, opts: ReadOptions): Unit[] {
  const units: Unit[] = [];
  let heading = "", listHit: Hit | null = null, open: Unit | null = null, prevBlank = true;
  text.split(/\r?\n/).forEach((raw, i) => {
    const s = raw.trim();
    if (!s) { prevBlank = true; open = null; listHit = null; return; }
    const bullet = BULLET.test(s);
    if (listHit && bullet) { units.push({ text: s, lines: [i + 1], heading, inherited: listHit }); prevBlank = false; return; }
    if (isHeading(s, prevBlank)) { heading = s; listHit = null; open = null; prevBlank = false; return; }
    prevBlank = false;
    if (/:$/.test(s)) { listHit = classify(s, opts); open = null; if (listHit) return; }
    else listHit = null;
    if (open && /^[a-z(]/.test(s) && !bullet) { open.text += ` ${s}`; open.lines.push(i + 1); }
    else { open = { text: s, lines: [i + 1], heading, inherited: null }; units.push(open); }
    if (/[.;।?!:]$/.test(s)) open = null;
  });
  return units;
}

export function readCall(text: string, opts: ReadOptions = {}): Analysis {
  const { rulesOff = [], corrections = {}, prefix = "OWN", callId = "own" } = opts;
  const clean = nfc(text);
  const lines = clean.split(/\r?\n/);
  const reqs: (Requirement & { norm: Norm })[] = [];
  for (const u of toUnits(clean, opts)) {
    for (const sentence of splitSentences(u.text)) {
      const own = classify(sentence, opts);
      const hit = own ?? u.inherited;
      if (!hit) continue;
      const body = sentence.replace(BULLET, "").trim();
      const key = normalise(body);
      if (!key) continue;
      const norm = toNorm(key);
      const type = corrections[key] ?? hit.type;
      const same = reqs.find((r) => r.type === type && similar(r.norm, norm));
      if (same) { same.sourceLines = [...new Set([...same.sourceLines, ...u.lines])]; continue; }
      const { category, clear } = categorise(body, u.heading);
      const knockout = type === "MANDATORY" && category === "eligibility" && !rulesOff.includes("EX-04");
      const low = category === "unclear" && !rulesOff.includes("EX-05");
      reqs.push({
        id: `${prefix}-R${String(reqs.length + 1).padStart(2, "0")}`, callId, text: body, type, category, sourceLines: [...u.lines],
        ruleId: hit.ruleId, ruleIds: [hit.ruleId, ...(knockout ? ["EX-04"] : []), ...(low ? ["EX-05"] : [])],
        trigger: own ? hit.trigger : `list under "${hit.trigger}"`, knockout,
        confidence: low ? "LOW" : own && !hit.variant && clear ? "HIGH" : "MEDIUM",
        status: low ? "Needs human review" : "Open", owner: OWNER[category], remembered: key in corrections, norm,
      });
    }
  }
  const requirements: Requirement[] = reqs.map(({ norm: _norm, ...r }) => r);
  const deadline = findDeadline(clean, rulesOff);
  const ascii = lines.map(toAsciiDigits);
  const pageLine = ascii.map((l) => l.match(/(\d{1,3})\s*(?:-\s*)?(?:pages?\b|পৃষ্ঠা)/i)).find(Boolean);
  const pages = pageLine ? Number(pageLine[1]) : null;
  const capIdx = ascii.findIndex((l) => /overhead|indirect cost|administrative cost/i.test(l) && /(\d{1,2}(?:\.\d+)?)\s*(?:%|percent)/i.test(l));
  const indirectCap = capIdx >= 0 ? { pct: Number(ascii[capIdx].match(/(\d{1,2}(?:\.\d+)?)\s*(?:%|percent)/i)![1]), line: capIdx + 1 } : null;
  const bnChars = (clean.match(/[\u0980-\u09FF]/g) ?? []).length, enChars = (clean.match(/[A-Za-z]/g) ?? []).length;
  const share = bnChars / Math.max(1, bnChars + enChars);
  const language = share > 0.6 ? "Bangla" : share > 0.03 ? "Mixed" : "English";
  const n = (t: Type) => requirements.filter((r) => r.type === t).length;
  const ko = requirements.filter((r) => r.knockout).length;
  const summary = `${requirements.length} requirements found: ${n("MANDATORY")} mandatory, ${n("DESIRABLE")} desirable, ${n("PROHIBITION")} prohibitions. ${ko} can knock the bid out. Deadline: ${deadline.dhaka ? `${deadline.local} (${deadline.dhaka})` : "not found, ask a person"}.`;
  const summaryBn = share > 0.03
    ? `এই আহ্বানে মোট ${toBanglaDigits(String(requirements.length))}টি শর্ত পাওয়া গেছে: ${toBanglaDigits(String(n("MANDATORY")))}টি বাধ্যতামূলক, ${toBanglaDigits(String(n("DESIRABLE")))}টি অগ্রাধিকারমূলক এবং ${toBanglaDigits(String(n("PROHIBITION")))}টি নিষেধ। ${pages ? `প্রস্তাব সর্বোচ্চ ${toBanglaDigits(String(pages))} পৃষ্ঠা। ` : ""}জমা দেওয়ার শেষ সময়: ${deadline.utc ? `${formatBangla(new Date(deadline.utc))} (ঢাকা সময়)` : "পাওয়া যায়নি, একজন মানুষকে দেখতে হবে"}।`
    : null;
  return {
    callId, lineCount: lines.length, language, requirements, deadline, indirectCap, summary, summaryBn,
    pageLimit: { pages, note: pages ? `${pages} pages` : "Page limit not stated. Ask the funder before you write." },
  };
}
