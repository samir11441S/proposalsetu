"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { AuditEvent, EngineConfig, Receipt, Requirement, Role, SignedItem } from "@/lib/types";

const KEY = "proposalsetu.workspace.v1";
const KEEP_MS = 30 * 86400000;
export interface Note { owner?: string; status?: string; comment?: string }
export interface Workspace {
  expiresAt: number; lang: "en" | "bn"; consent: boolean; ownText: string;
  corrections: Record<string, Requirement["type"]>; notes: Record<string, Note>;
  signedConfig: { config: EngineConfig; sig: string } | null;
  pending: SignedItem[]; receipts: Receipt[]; events: AuditEvent[]; tour: number | null; seeded: boolean;
}
const empty = (): Workspace => ({ expiresAt: Date.now() + KEEP_MS, lang: "en", consent: false, ownText: "", corrections: {}, notes: {}, signedConfig: null, pending: [], receipts: [], events: [], tour: null, seeded: false });
function load(): Workspace {
  try {
    const w = JSON.parse(localStorage.getItem(KEY) ?? "null") as Workspace | null;
    if (w && w.expiresAt > Date.now()) return { ...empty(), ...w };
    localStorage.removeItem(KEY);
  } catch { /* storage is blocked or damaged: start fresh */ }
  return empty();
}
export type ApiResult<T> = { ok: true; data: T } | { ok: false; status: number; error: string };
interface Ctx {
  ws: Workspace; ready: boolean; role: Role; saveFailed: boolean;
  update: (f: (w: Workspace) => Partial<Workspace>) => void;
  reset: () => void; setRole: (r: Role) => Promise<boolean>;
  api: <T>(action: string, body?: unknown) => Promise<ApiResult<T>>;
  t: (en: string, bn: string) => string;
}
const C = createContext<Ctx | null>(null);
export const useWorkspace = () => { const c = useContext(C); if (!c) throw new Error("WorkspaceProvider is missing"); return c; };

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [ws, setWs] = useState<Workspace>(() => ({ ...empty(), expiresAt: 0 }));
  const [ready, setReady] = useState(false);
  const [role, setRoleState] = useState<Role>("Officer");
  const [saveFailed, setSaveFailed] = useState(false);

  useEffect(() => {
    setWs(load());
    setReady(true);
    fetch("/api/session").then((r) => (r.ok ? r.json() : null)).then((s) => s && setRoleState(s.role)).catch(() => {});
  }, []);
  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(KEY, JSON.stringify(ws)); setSaveFailed(false); } catch { setSaveFailed(true); }
    document.documentElement.lang = ws.lang;
  }, [ws, ready]);

  const update = useCallback<Ctx["update"]>((f) => setWs((w) => ({ ...w, ...f(w), expiresAt: Date.now() + KEEP_MS })), []);
  const reset = useCallback(() => { try { localStorage.removeItem(KEY); } catch { /* nothing to remove */ } setWs(empty()); }, []);
  const api = useCallback(async function <T>(action: string, body?: unknown): Promise<ApiResult<T>> {
    try {
      const r = await fetch(`/api/${action}`, body === undefined ? undefined : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const data = await r.json();
      if (Array.isArray(data.events) && data.events.length) update((w) => ({ events: [...data.events, ...w.events].slice(0, 300) }));
      return r.ok ? { ok: true, data } : { ok: false, status: r.status, error: data.error ?? "Something went wrong." };
    } catch { return { ok: false, status: 0, error: "No connection to the server. Check your internet and try again." }; }
  }, [update]);
  const setRole = useCallback(async (r: Role) => { const res = await api("role", { role: r }); if (res.ok) setRoleState(r); return res.ok; }, [api]);
  const t = useCallback((en: string, bn: string) => (ws.lang === "bn" ? bn : en), [ws.lang]);
  const value = useMemo(() => ({ ws, ready, role, saveFailed, update, reset, setRole, api, t }), [ws, ready, role, saveFailed, update, reset, setRole, api, t]);
  return <C.Provider value={value}>{children}</C.Provider>;
}
export function T({ en, bn }: { en: string; bn: string }) { const { t } = useWorkspace(); return <>{t(en, bn)}</>; }
/** The parts of the workspace that change what the engine does. */
export const engineBody = (ws: Workspace, callId: string) => ({ callId, ...(callId === "own" ? { text: ws.ownText } : {}), signedConfig: ws.signedConfig, corrections: ws.corrections, receipts: ws.receipts.slice(0, 50) });
export function download(name: string, content: string | Blob, type = "text/plain;charset=utf-8") {
  const url = URL.createObjectURL(content instanceof Blob ? content : new Blob([content], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
