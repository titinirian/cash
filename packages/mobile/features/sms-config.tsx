import React, { useState } from "react";
import { Switch } from "react-native";
import { Card, Chips, Field, T, Btn, AlertLine, Row, C } from "./ui";
import { audit, providers, type Ledger } from "./ledger";
import type { Save } from "./operations";
import { nativeSms, enableSms } from "./sms-native";
import { certifiedRules } from "./operator-rules";
export function SmsConfig({ l, save, now, agent }: { l: Ledger; save: Save; now: string; agent: string }) {
  const [provider, setProvider] = useState("mvola");
  const [sender, setSender] = useState("");
  const [error, setError] = useState("");
  const [minutes, setMinutes] = useState(String(l.matchMinutes ?? 120));
  const [busy, setBusy] = useState(false);
  const sources = l.smsSources ?? [];
  const configured = sources.find((x) => x.provider === provider);
  const update = (disable = false) => {
    setError("");
    const next = sender.trim().toUpperCase();
    if (!disable && !/^[A-Z0-9+ ._-]{2,30}$/.test(next)) return setError("Saisissez l’expéditeur exact, pas un fragment du message.");
    if (!disable && sources.some((x) => x.provider !== provider && x.sender === next)) return setError("Cet expéditeur est déjà associé à un opérateur.");
    save(audit({ ...l, smsSources: [...sources.filter((x) => x.provider !== provider), ...(disable ? [] : [{ sender: next, provider }])] }, "Source SMS configurée", provider, agent, now), "Configuration enregistrée.");
    setSender("");
  };
  return <Card style={{ gap: 12, padding: 14 }}>
    <T weight={4}>Réception SMS Android</T>
    <T size={12}>Seuls les expéditeurs configurés sont conservés, sur cet appareil. Un format non validé n’entraîne jamais de mouvement automatique.</T>
    <Chips items={providers.map((x) => ({ id: x.id, label: x.name }))} value={provider} onChange={(x) => { setProvider(x); setSender(""); }} />
    <Field label="Expéditeur exact" placeholder={configured?.sender || "Aucun expéditeur associé"} value={sender} onChangeText={setSender} autoCapitalize="characters" maxLength={30} />
    <Btn title="Associer l’expéditeur" variant="secondary" disabled={!sender.trim()} onPress={() => update()} />
    {configured && <Btn title={`Retirer ${configured.sender}`} variant="quiet" onPress={() => update(true)} />}
    <Btn title={l.capturesSms ? "Désactiver la réception" : "Autoriser la réception sur Android"} disabled={!nativeSms || busy || (!l.capturesSms && !sources.length)} onPress={async () => {
      setBusy(true); setError("");
      try {
        if (l.capturesSms) await nativeSms?.configure("", []);
        else await enableSms();
        save(audit({ ...l, capturesSms: !l.capturesSms }, "Autorisation SMS", l.capturesSms ? "Désactivée" : "Activée", agent, now), "Préférence enregistrée.");
      } catch (e) { setError((e as Error).message); }
      finally { setBusy(false); }
    }} />
    {!nativeSms && <T size={11} color="#7B5425">La réception est indisponible dans l’aperçu et Expo Go.</T>}
    <T weight={4}>Validation automatique pour cet opérateur</T>
    {([["deposit", "OUT", "Dépôts"], ["withdrawal", "IN", "Retraits"]] as const).map(([kind, direction, label]) => {
      const available = certifiedRules.some((r) => r.provider === provider && r.classification === direction && r.sender === configured?.sender);
      return <Row key={kind} style={{ justifyContent: "space-between", gap: 8 }}>
        <T size={12} color={available ? C.ink : C.muted}>{label}{available ? "" : " · aucun format validé"}</T>
        <Switch accessibilityLabel={`Validation automatique : ${label}`} disabled={!available} value={available && l.smsAuto?.[provider]?.[kind] === true} onValueChange={(active) => {
          if (!available) return;
          save(audit({ ...l, smsAuto: { ...l.smsAuto, [provider]: { ...l.smsAuto?.[provider], [kind]: active } } }, "Validation SMS configurée", `${provider} · ${label} · ${active ? "Activée" : "Désactivée"}`, agent, now), "Préférence enregistrée.");
        }} />
      </Row>;
    })}
    <Field label="Fenêtre de rapprochement (minutes)" value={minutes} onChangeText={setMinutes} keyboardType="number-pad" maxLength={3} />
    <Btn title="Enregistrer la fenêtre" variant="secondary" onPress={() => {
      const n = Number(minutes);
      if (!Number.isInteger(n) || n < 5 || n > 360) return setError("Choisissez de 5 à 360 minutes.");
      save(audit({...l, matchMinutes:n}, "Fenêtre de rapprochement", `${n} min`, agent, now), "Fenêtre enregistrée."); setError("");
    }} />
    {!!error && <AlertLine message={error} />}
  </Card>;
}
