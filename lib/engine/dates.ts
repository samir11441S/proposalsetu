import type { Deadline, Plan } from "@/lib/types";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const BN_MONTHS = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"].map((m) => m.normalize("NFC"));
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const DHAKA = "Asia/Dhaka";
export const DAY = 86400000;

export const toAsciiDigits = (s: string) => s.replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6));
export const toBanglaDigits = (s: string) => s.replace(/\d/g, (d) => String.fromCharCode(0x09e6 + Number(d)));

export function partsIn(date: Date, zone: string) {
  const f = new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" });
  const p: Record<string, number> = {};
  for (const x of f.formatToParts(date)) if (x.type !== "literal") p[x.type] = Number(x.value);
  return { year: p.year, month: p.month, day: p.day, hour: p.hour, minute: p.minute, second: p.second };
}
function offsetMs(t: number, zone: string) {
  const p = partsIn(new Date(t), zone);
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - t;
}
/** Wall-clock time in a zone to a UTC instant. Two passes handle daylight saving. */
export function zonedToUtc(y: number, m: number, d: number, h: number, min: number, zone: string): Date {
  const wall = Date.UTC(y, m - 1, d, h, min);
  let t = wall - offsetMs(wall, zone);
  t = wall - offsetMs(t, zone);
  return new Date(t);
}
export function formatIn(date: Date, zone: string) {
  const p = partsIn(date, zone);
  const h12 = p.hour % 12 || 12;
  return `${p.day} ${MONTHS[p.month - 1].slice(0, 3)} ${p.year} ${h12}:${String(p.minute).padStart(2, "0")} ${p.hour < 12 ? "AM" : "PM"}`;
}
export function formatBangla(date: Date) {
  const p = partsIn(date, DHAKA);
  const part = p.hour < 5 ? "রাত" : p.hour < 12 ? "সকাল" : p.hour < 15 ? "দুপুর" : p.hour < 18 ? "বিকাল" : "রাত";
  return toBanglaDigits(`${p.day} ${BN_MONTHS[p.month - 1]} ${p.year}, ${part} ${p.hour % 12 || 12}:${String(p.minute).padStart(2, "0")}`);
}
export const zoneCity = (zone: string) => ({ "America/New_York": "New York", "Asia/Dhaka": "Dhaka", "Europe/London": "London", "Europe/Zurich": "Geneva", UTC: "UTC", "America/Los_Angeles": "Los Angeles", "Asia/Kolkata": "India", "Africa/Nairobi": "Nairobi" })[zone] ?? zone;

const ZONES: [RegExp, string][] = [
  [/new york|washington|eastern (standard |daylight )?time|\bE[SD]?T\b/i, "America/New_York"],
  [/dhaka|bangladesh (standard )?time|ঢাকা|বাংলাদেশ সময়/i, DHAKA],
  [/geneva|zurich|central european|\bCES?T\b/i, "Europe/Zurich"],
  [/london|\bUK time/i, "Europe/London"],
  [/pacific time|los angeles|\bP[SD]?T\b/i, "America/Los_Angeles"],
  [/india(n)? (standard )?time|new delhi/i, "Asia/Kolkata"],
  [/nairobi|east africa time/i, "Africa/Nairobi"],
  [/\bUTC\b|\bGMT\b/, "UTC"],
];
const EN_M = MONTHS.map((m) => `${m}|${m.slice(0, 3)}`).join("|");
const BN_M = BN_MONTHS.join("|");

export function findDate(raw: string): { y: number; m: number; d: number } | "ambiguous" | null {
  const s = toAsciiDigits(raw.normalize("NFC"));
  const month = (x: string) => { const b = BN_MONTHS.indexOf(x); return (b >= 0 ? b : MONTHS.findIndex((m) => m.slice(0, 3).toLowerCase() === x.slice(0, 3).toLowerCase())) + 1; };
  const valid = (y: number, m: number, d: number) => { const t = new Date(Date.UTC(y, m - 1, d)); return t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? { y, m, d } : null; };
  let r = s.match(new RegExp(`(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(${EN_M}|${BN_M})\\.?,?\\s+(\\d{4})`, "i"));
  if (r) return valid(+r[3], month(r[2]), +r[1]);
  r = s.match(new RegExp(`(${EN_M})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})`, "i"));
  if (r) return valid(+r[3], month(r[1]), +r[2]);
  r = s.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (r) return valid(+r[1], +r[2], +r[3]);
  r = s.match(/\b(\d{1,2})[/.](\d{1,2})[/.](\d{4})\b/);
  if (r) {
    const [a, b, y] = [+r[1], +r[2], +r[3]];
    if (a > 12 || a === b) return valid(y, b, a);
    if (b > 12) return valid(y, a, b);
    return "ambiguous";
  }
  return null;
}
export function findTime(raw: string): { h: number; min: number } | null {
  const s = toAsciiDigits(raw.normalize("NFC"));
  let r = s.match(/(\d{1,2})(?:[:.](\d{2}))?\s*(a\.?m\b|p\.?m\b)/i);
  if (r && +r[1] <= 12) return { h: (+r[1] % 12) + (/^p/i.test(r[3]) ? 12 : 0), min: +(r[2] ?? 0) };
  r = s.match(/(সকাল|দুপুর|বিকাল|বিকেল|সন্ধ্যা|রাত)\s*(\d{1,2})(?:[:.](\d{2}))?/);
  if (r) { const h = +r[2]; return { h: r[1] === "সকাল" ? h : h === 12 ? (r[1] === "রাত" ? 0 : 12) : h + 12, min: +(r[3] ?? 0) }; }
  r = s.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  return r ? { h: +r[1], min: +r[2] } : null;
}

const DEADLINE_WORDS = /deadline|\bdue\b|no later than|closing|closes|submit|submission|received by|last date|apply by|emailed|শেষ|জমা|মধ্যে/i;
const OTHER_DATES = /question|clarification|pre-?(bid|tender|proposal)|inquir|enquir|interview|award|result|meeting|webinar|প্রশ্ন|ফলাফল|সভা/i;

export function findDeadline(text: string, rulesOff: string[] = []): Deadline {
  const lines = text.normalize("NFC").split(/\r?\n/);
  const found: { t: number; zone: string; line: number; notes: string[] }[] = [];
  const notes: string[] = [];
  lines.forEach((line, i) => {
    const context = `${i > 0 && /deadline|closing date|শেষ (তারিখ|সময়)/i.test(lines[i - 1]) ? lines[i - 1] : ""} ${line}`;
    if (!DEADLINE_WORDS.test(context) || OTHER_DATES.test(line)) return;
    const d = findDate(line);
    if (!d) return;
    if (d === "ambiguous") { notes.push(`Line ${i + 1} has a date that can be read two ways. Ask the funder which is the day and which is the month.`); return; }
    const time = findTime(line);
    const zoneHit = ZONES.find(([re]) => re.test(line)) ?? ZONES.find(([re]) => re.test(text.match(/[^\n]*(all times|time zone)[^\n]*/i)?.[0] ?? ""));
    const own: string[] = [];
    if (!time) own.push("No time is stated. Planned as the start of that day, the safest reading. Confirm with the funder.");
    if (!zoneHit) own.push("No time zone is stated. Read as Dhaka time. Confirm with the funder.");
    const zone = zoneHit?.[1] ?? DHAKA;
    found.push({ t: zonedToUtc(d.y, d.m, d.d, time?.h ?? 0, time?.min ?? 0, zone).getTime(), zone, line: i + 1, notes: own });
  });
  if (!found.length) return { utc: null, zone: null, local: null, dhaka: null, sourceLines: [], conflict: false, others: [], notes: [...notes, "No deadline found. Ask a person to read the call. The app never guesses a deadline."], ruleIds: ["DL-01"] };
  const sorted = [...found].sort((a, b) => a.t - b.t);
  const first = sorted[0];
  const others = sorted.filter((f) => f.t !== first.t);
  const conflict = others.length > 0 && !rulesOff.includes("DL-03");
  if (conflict) notes.push("This call states more than one deadline. The earlier one is used until an approver confirms it.");
  const view = (f: (typeof found)[number]) => ({ local: `${formatIn(new Date(f.t), f.zone)} ${zoneCity(f.zone)}`, dhaka: `${formatIn(new Date(f.t), DHAKA)} Dhaka` });
  return {
    utc: new Date(first.t).toISOString(), zone: first.zone, ...view(first),
    sourceLines: found.filter((f) => f.t === first.t).map((f) => f.line), conflict,
    others: others.map((f) => ({ ...view(f), line: f.line })), notes: [...notes, ...first.notes],
    ruleIds: conflict ? ["DL-01", "DL-03"] : ["DL-01"],
  };
}

const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
export const weekday = (isoDay: string) => DAYS[new Date(`${isoDay}T00:00:00Z`).getUTCDay()];
/** DL-02: Friday and Saturday move back to Thursday. */
export function toWorkingDay(isoDay: string): string {
  let t = Date.parse(`${isoDay}T00:00:00Z`);
  while ([5, 6].includes(new Date(t).getUTCDay())) t -= DAY;
  return iso(t);
}
export function planMilestones(deadlineUtc: string | null, asOf: string, rulesOff: string[] = []): Plan["milestones"] {
  if (!deadlineUtc) return [];
  const p = partsIn(new Date(deadlineUtc), DHAKA);
  const base = Date.UTC(p.year, p.month - 1, p.day);
  const list = [
    { key: "documents", name: "All documents collected", days: 21, owner: "Officer" as const },
    { key: "budget", name: "Budget checked by finance", days: 14, owner: "Finance" as const },
    { key: "review", name: "Internal review of the draft", days: 7, owner: "Program lead" as const },
    { key: "signoff", name: "Sign-off and upload on the funder's portal", days: 2, owner: "Officer" as const },
  ];
  return list.map(({ key, name, days, owner }) => {
    const planned = iso(base - days * DAY);
    const date = rulesOff.includes("DL-02") ? planned : toWorkingDay(planned);
    return { key, name, owner, date, weekday: weekday(date), movedFrom: date === planned ? null : `${weekday(planned)} ${planned}`, past: date < asOf.slice(0, 10) };
  });
}
export function buildIcs(title: string, deadlineUtc: string, milestones: Plan["milestones"]): string {
  const stamp = (d: string) => new Date(d).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const esc = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");
  const now = stamp(new Date().toISOString());
  const ev = (uid: string, start: string, sum: string) => ["BEGIN:VEVENT", `UID:${uid}@proposalsetu`, `DTSTAMP:${now}`, start, `SUMMARY:${esc(sum)}`, "END:VEVENT"];
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ProposalSetu//EN", "CALSCALE:GREGORIAN",
    ...milestones.flatMap((m) => ev(`${m.key}-${m.date}`, `DTSTART;VALUE=DATE:${m.date.replace(/-/g, "")}`, `${m.name}: ${title}`)),
    ...ev(`deadline-${stamp(deadlineUtc)}`, `DTSTART:${stamp(deadlineUtc)}`, `Submission deadline: ${title}`),
    "END:VCALENDAR", ""].join("\r\n");
}
