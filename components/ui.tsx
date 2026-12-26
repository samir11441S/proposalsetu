import type { ReactNode } from "react";

export const SampleBadge = () => <span className="tag !bg-warm-soft !text-warm !border-[#efc9a3]">Sample data</span>;
export const ModeBadge = () => <span className="tag !bg-mint !text-deep">Rule-based mode</span>;
export function PageHead({ title, children, sample }: { title: ReactNode; children?: ReactNode; sample?: boolean }) {
  return (
    <header className="mb-6">
      <h1>{title}</h1>
      {children && <p className="prose-w mt-2 text-soft">{children}</p>}
      {sample && <p className="mt-3 flex flex-wrap gap-2"><SampleBadge /><ModeBadge /></p>}
    </header>
  );
}
export function Section({ title, children, id }: { title: ReactNode; children: ReactNode; id?: string }) {
  return <section id={id} className="mt-10"><h2 className="mb-3">{title}</h2>{children}</section>;
}
export function Table({ head, rows, label }: { head: ReactNode[]; rows: ReactNode[][]; label: string }) {
  return (
    <div className="tbl-wrap" tabIndex={0} role="region" aria-label={label}>
      <table className="tbl"><thead><tr>{head.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table>
    </div>
  );
}
const TONES = { good: "!bg-mint !text-deep", bad: "!bg-red-soft !text-red !border-[#e5b5b0]", warn: "!bg-warm-soft !text-warm !border-[#efc9a3]", plain: "" };
export const Tag = ({ tone = "plain", children }: { tone?: keyof typeof TONES; children: ReactNode }) => <span className={`tag ${TONES[tone]}`}>{children}</span>;
export function Notice({ tone = "plain", children }: { tone?: keyof typeof TONES; children: ReactNode }) {
  const c = { good: "bg-mint border-[#b5d3c3]", bad: "bg-red-soft border-[#e5b5b0] text-red", warn: "bg-warm-soft border-[#efc9a3]", plain: "bg-white border-line" }[tone];
  return <div role={tone === "bad" ? "alert" : undefined} className={`rounded-lg border px-4 py-3 ${c}`}>{children}</div>;
}
export const pct = (x: number) => `${Math.round(x * 1000) / 10}%`;
