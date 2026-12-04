import { useEffect, useState, useRef } from "react";
import type { Ledger } from "./ledger";
import type { Save } from "./operations";
import { client } from "../lib/api";
import { getMeta, setMeta } from "./storage";

type Payload = Parameters<typeof client.ledgerSync.push>[0]["content"];
export const syncContent = (l: Ledger): Payload => ({
  point: l.point, zone: l.zone, accounts: l.accounts.map(({ id, provider, name, opening, observed, reported, threshold, active }) => ({ id, provider: provider as Payload["accounts"][number]["provider"], name, opening, observed, reported, threshold, active })),
  entries: l.entries.map(({ id, kind, account, target, amount, commission, fee, date, status, moves, agent, authorId, linked, category, originalKind }) => ({ id, kind, account, target, amount, commission, fee, date, status, moves, agent, authorId, linked: kind === "reversal" ? linked : undefined, category, originalKind })),
  closures: l.closures.map(({ id, day, date, counted, expected, reopened }) => ({ id, day, date, counted, expected, reopened })),
  rates: l.rates as Payload["rates"], audit: l.audit.map(({ id, label, date, agent }) => ({ id, label, date, agent })),
  cashOpening: l.cashOpening, cashThreshold: l.cashThreshold, expenseThreshold: l.expenseThreshold, alerts: l.alerts, categories: l.categories,
});
type SyncLog = { date: number; result: string; count: number };
type Meta = { version: number; content?: Payload; pending?: Payload; log: SyncLog[] };
const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const isEmpty = (l: Ledger) => !l.entries.length && !l.accounts.length && !l.closures.length && !l.audit.length && !l.messages.length;
export function useLedgerSync(scope: string, l: Ledger, save: Save, ready: boolean, online: boolean, allowed: boolean, assignmentId?: string) {
  const [meta, set] = useState<Meta>();
  const [event, setEvent] = useState("");
  const [busy, setBusy] = useState(false);
  const live = useRef({ scope, l, save });
  live.current = { scope, l, save };
  const sending = useRef(false);
  const key = `sync-${scope}`;
  const restore = async () => {
    if (!allowed || assignmentId || !online || sending.current || !isEmpty(l) || !ready) return;
    sending.current = true; setBusy(true);
    try {
      const remote = await client.ledgerSync.pull();
      if (!remote) return setEvent("Aucune révision distante disponible.");
      if (live.current.scope !== scope || !isEmpty(live.current.l)) return;
      const x = remote.content;
      const value: Ledger = { ...l, ...x, accounts: x.accounts.map((a) => ({...a, sim: "Non déterminée", mask: "", auto: false})), entries: x.entries.map((e) => ({...e, ref: "", note: ""})), closures: x.closures.map((c) => ({...c, note: ""})), audit: x.audit.map((a) => ({...a, detail: ""})) };
      live.current.save(value, "Registre financier restauré.");
      const m: Meta = { version: remote.version, content: syncContent(value), log: [{date: Date.now(), count: value.entries.length, result: "Restauration"}] };
      await setMeta(key, m);
      if (live.current.scope === scope) { set(m); setEvent("Registre financier restauré. Les données privées restent exclues."); }
    } catch { if (live.current.scope === scope) setEvent("Restauration indisponible."); }
    finally { sending.current = false; setBusy(false); }
  };
  const push = async () => {
    if (!allowed || !online || sending.current || !ready || !meta || isEmpty(l)) return;
    sending.current = true; setBusy(true);
    let m = meta;
    const snapshot = m.pending ?? syncContent(l);
    try {
      if (!m.pending && equal(m.content, snapshot)) { setEvent("Le registre est à jour."); return; }
      if (!m.pending) {
        m = { ...m, pending: snapshot }; await setMeta(key, m);
        if (live.current.scope !== scope) return;
        set(m);
      }
      const r = assignmentId
        ? await client.supervision.push({ assignmentId, base: m.version, content: snapshot })
        : await client.ledgerSync.push({ base: m.version, content: snapshot });
      m = { version: r.version, content: snapshot, log: [{date: Date.now(), count: snapshot.entries.length, result: `Révision ${r.version} envoyée`}, ...m.log].slice(0, 30) };
      await setMeta(key, m);
      if (live.current.scope === scope) { set(m); setEvent("Révision enregistrée sur le serveur."); }
    } catch (e) {
      const code = (e as { code?: string })?.code;
      const result = code === "CONFLICT" ? "Conflit : registre local préservé. Contactez le responsable technique." : code === "PAYLOAD_TOO_LARGE" ? "Archive trop volumineuse. Le registre local est préservé." : "Envoi interrompu : les écritures restent sur cet appareil.";
      m = { ...m, log: [{date: Date.now(), count: snapshot.entries.length, result}, ...m.log].slice(0, 30) };
      if (live.current.scope === scope) { set(m); setEvent(result); }
      await setMeta(key, m).catch(() => {});
    } finally { sending.current = false; setBusy(false); }
  };
  useEffect(() => {
    let open = true;
    set(undefined); setEvent("");
    if (allowed) getMeta<Meta>(key).then((v) => { if (open) set(v ?? { version: 0, log: [] }); }).catch(() => { if (open) setEvent("État de synchronisation illisible."); });
    return () => { open = false; };
  }, [key, allowed]);
  const send = useRef(push);
  send.current = push;
  const pending = !!meta && !isEmpty(l) && (!!meta.pending || !equal(meta.content, syncContent(l)));
  useEffect(() => {
    if (!allowed || (!assignmentId && !l.autoSync) || !pending || !online || !ready || busy) return;
    if (meta?.log[0]?.result.startsWith("Conflit") || meta?.log[0]?.result.startsWith("Archive trop")) return;
    const timer = setTimeout(() => void send.current(), meta?.log[0]?.result.startsWith("Envoi interrompu") ? 60000 : 3000);
    return () => clearTimeout(timer);
  }, [l, meta, allowed, pending, online, ready, busy, assignmentId]);
  return { online, busy, hydrated: !!meta, event, pending, log: meta?.log ?? [], version: meta?.version ?? 0, canRestore: isEmpty(l), restore, push };
}
export type SyncState = ReturnType<typeof useLedgerSync>;
