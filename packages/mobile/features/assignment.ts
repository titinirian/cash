import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";
import { client } from "../lib/api";
import { getMeta, setMeta } from "./storage";

export type Assignment = NonNullable<Awaited<ReturnType<typeof client.supervision.current>>>;
export function useAssignment(userId: string, enabled: boolean, online: boolean) {
  const key = `assignment:${userId}`;
  const [current, setCurrent] = useState<Assignment | null | undefined>(undefined);
  const [remote, setRemote] = useState<Assignment | null | undefined>(undefined);
  const [issue, setIssue] = useState("");
  const [retry, setRetry] = useState(0);
  const choose = useCallback(async (value: Assignment | null) => {
    try { await setMeta(key, value); setCurrent(value); setIssue(""); }
    catch { setIssue("Impossible d’enregistrer l’affectation sur cet appareil."); }
  }, [key]);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    void getMeta<Assignment | null>(key).then((value) => { if (live) setCurrent(value ?? null); })
      .catch(() => { if (live) setIssue("Affectation locale illisible. Réessayez ou reconnectez-vous."); });
    return () => { live = false; };
  }, [key, enabled]);
  useEffect(() => {
    if (!enabled || !online) return;
    let live = true;
    let busy = false;
    const fetchCurrent = async () => {
      if (busy) return;
      busy = true;
      try { const value = await client.supervision.current(); if (live) setRemote(value); }
      catch { if (live && current === null) setIssue("Affectation indisponible. Vérifiez le réseau et votre session."); }
      finally { busy = false; }
    };
    void fetchCurrent();
    const timer = setInterval(() => void fetchCurrent(), 20000);
    const resume = AppState.addEventListener("change", (state) => { if (state === "active") void fetchCurrent(); });
    return () => { live = false; clearInterval(timer); resume.remove(); };
  }, [enabled, online, current, retry, userId]);
  useEffect(() => {
    if (current === null && remote) void choose(remote);
  }, [current, remote, choose]);
  return { current, remote, issue, choose, retry: () => setRetry((x) => x + 1) };
}
