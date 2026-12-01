import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { client } from "../lib/api";
import { AlertLine, Btn, Card, Field, Row, Section, T, C } from "./ui";
import { audit, type Ledger } from "./ledger";
import type { Save } from "./operations";

type Member = Awaited<ReturnType<typeof client.team.list>>[number];
export function Team({ l, save, agent, now }: { l: Ledger; save: Save; agent: string; now: string }) {
  const [members, setMembers] = useState<Member[]>([]);
  const [active, setActive] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [issue, setIssue] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState("");
  const load = async () => { try { setMembers(await client.team.list()); } catch { setIssue("Impossible de charger les agents. Vérifiez le réseau et votre session."); } };
  useEffect(() => { void load(); }, []);
  return <Card style={{gap:12,padding:15}}>
    <Section title="Équipe du Cash Point" action={<Btn title={active ? "Fermer" : "Ajouter un agent"} variant="secondary" onPress={() => { setActive(!active); setPassword(""); }} />} />
    <T size={12} color={C.muted}>Les agents se connectent sur le même appareil que le responsable. Ils utilisent le même registre local, mais ne consultent que l’historique de leurs propres saisies.</T>
    {members.map((x) => <Row key={x.id} style={{justifyContent:"space-between", flexWrap:"wrap"}}>
      <View><T weight={4} size={13}>{x.name}</T><T size={11} color={C.muted}>{x.email} · {x.role === "disabled" ? "Suspendu" : "Actif"}</T></View>
      <Btn title={confirm === x.id ? "Confirmer" : x.role === "disabled" ? "Réactiver" : "Suspendre"} variant="quiet" disabled={busy} onPress={async () => {
        if (confirm !== x.id) return setConfirm(x.id);
        setBusy(true); setIssue("");
        try { await client.team.setActive({ id:x.id, active: x.role === "disabled" }); save(audit(l, "Accès agent modifié", x.id, agent, now), "Accès mis à jour."); await load(); }
        catch { setIssue("La modification n’a pas pu être appliquée."); }
        finally { setBusy(false); setConfirm(""); }
      }} />
    </Row>)}
    {active && <View style={{gap:9}}>
      <Field label="Nom de l’agent" value={name} onChangeText={setName} maxLength={80} />
      <Field label="Adresse e-mail" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" maxLength={120} />
      <Field label="Mot de passe initial (12 caractères minimum)" value={password} onChangeText={setPassword} secureTextEntry maxLength={128} />
      <Btn title={busy ? "Création…" : "Créer le compte agent"} disabled={busy || name.trim().length < 2 || !email.includes("@") || password.length < 12} onPress={async () => {
        setBusy(true); setIssue("");
        try {
          const result = await client.team.create({ name, email:email.trim(), password });
          save(audit(l, "Agent créé", result.id, agent, now), "Compte agent créé."); setActive(false); setName(""); setEmail(""); await load();
        } catch (e) { setIssue((e as { code?: string }).code === "CONFLICT" ? "Cette adresse e-mail est déjà utilisée." : "Impossible de créer l’agent."); }
        finally { setPassword(""); setBusy(false); }
      }} />
    </View>}
    {!!issue && <AlertLine message={issue} />}
  </Card>;
}
