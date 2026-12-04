import React, { useEffect, useState } from "react";
import { View, Switch } from "react-native";
import { client } from "../lib/api";
import {
  C,
  T,
  Card,
  Row,
  Btn,
  PageTitle,
  Chips,
  Section,
  IconBox,
  Empty,
  Field,
  AlertLine,
  TextLink,
} from "./ui";
import {
  CASH,
  ar,
  balance,
  dayKey,
  money,
  clock,
  dateLabel,
  audit,
  providers,
  type Ledger,
  type Rate,
} from "./ledger";
import type { Open, Page } from "./dashboard";
import { categories } from "./operations";
import type { Save } from "./operations";
import { Team } from "./team";
import type { SyncState } from "./ledger-sync";
export function Settings({
  l,
  save,
  manager,
  now,
  agent,
  demo,
  open,
  logout,
  go,
  assigned,
  supervise,
}: {
  l: Ledger;
  save: Save;
  manager: boolean;
  now: string;
  agent: string;
  demo: boolean;
  open: Open;
  logout: () => void;
  assigned: boolean;
  supervise: boolean;
  go: (p: Page) => void;
}) {
  const [point, setPoint] = useState(l.point);
  const [zone, setZone] = useState(l.zone);
  const [phone, setPhone] = useState(l.phone);
  const [opening, setOpening] = useState(String(l.cashOpening));
  const [cash, setCash] = useState(String(l.cashThreshold));
  const [expense, setExpense] = useState(String(l.expenseThreshold));
  const [expenseCats, setExpenseCats] = useState((l.categories ?? categories).join(", "));
  const [alerts, setAlerts] = useState(l.alerts);
  const [error, setError] = useState("");
  const [rate, setRate] = useState(false);
  const [op, setOp] = useState("mvola");
  const [kind, setKind] = useState<Rate["kind"]>("deposit");
  const [min, setMin] = useState("0");
  const [max, setMax] = useState("99999999");
  const [bps, setBps] = useState("2");
  const [rateError, setRateError] = useState("");
  const update = () => {
    setError("");
    const a = money(cash),
      b = money(expense),
      c = money(opening);
    if (!point.trim() || !zone.trim() || ![a, b, c].every(Number.isFinite))
      return setError("Vérifiez le nom, la zone et les montants.");
    const cats = [...new Set(expenseCats.split(",").map((x) => x.trim()).filter(Boolean))];
    if (!cats.length || cats.length > 30 || cats.some((x) => x.length > 40)) return setError("Renseignez de 1 à 30 catégories de dépenses, séparées par une virgule.");
    save(
      audit(
        {
          ...l,
          point: point.trim(),
          zone: zone.trim(),
          phone: phone.trim(),
          cashOpening: l.entries.length || l.closures.length ? l.cashOpening : c,
          cashThreshold: a,
          expenseThreshold: b,
          alerts,
          categories: cats,
        },
        "Paramètres modifiés",
        "Configuration du Cash Point",
        agent,
        now,
      ),
      "Paramètres enregistrés.",
    );
  };
  const updateRate = () => {
    setRateError("");
    const a = money(min),
      b = money(max),
      p = Number(bps.replace(",", "."));
    if (
      !bps.trim() ||
      ![a, b, p].every(Number.isFinite) ||
      a > b ||
      p < 0 ||
      p > 100 ||
      !/^\d{1,3}([.,]\d{1,2})?$/.test(bps.trim())
    )
      return setRateError("Vérifiez la tranche et indiquez un pourcentage de 0 à 100.");
    const other = l.rates.filter(
      (x) => !(x.provider === op && x.kind === kind && x.min === a && x.max === b),
    );
    if (other.some((x) => x.provider === op && x.kind === kind && x.min <= b && x.max >= a))
      return setRateError("Cette tranche chevauche un barème existant.");
    save(
      audit(
        {
          ...l,
          rates: [...other, { provider: op, kind, min: a, max: b, bps: Math.round(p * 100) }],
        },
        "Barème modifié",
        `${op} · ${kind} · ${p}%`,
        agent,
        now,
      ),
      "Barème enregistré.",
    );
    setRate(false);
  };
  return (
    <View style={{ gap: 16 }}>
      <PageTitle
        eyebrow="ADMINISTRATION"
        title="Paramètres"
        subtitle="Profil, préférences et configuration du point de service."
      />
      <Card style={{ padding: 15, gap: 12 }}>
        <Row>
          <IconBox name="person-outline" size={45} />
          <View style={{ flex: 1 }}>
            <T weight={4}>{agent}</T>
            <T size={12} color={C.muted}>
              {manager && !assigned ? "Responsable" : "Agent"} · {demo ? "Session de démonstration" : l.point}
            </T>
          </View>
          {demo ? (
            <Btn title="Se connecter" variant="secondary" onPress={() => open({ type: "login" })} />
          ) : (
            <Btn title="Se déconnecter" variant="secondary" onPress={logout} />
          )}
        </Row>
      </Card>
      {manager && (
        <>
          <Card style={{ padding: 15, gap: 11 }}>
            <Section title="Point de service" />
            {assigned ? <T color={C.muted}>{l.point} · {l.zone} (affectation définie par le responsable)</T> : <>
              <Field label="Nom commercial" value={point} onChangeText={setPoint} maxLength={45} />
              <Field label="Zone" value={zone} onChangeText={setZone} maxLength={45} />
            </>}
            <Field
              label="Téléphone principal"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              maxLength={20}
            />
            {!l.entries.length && !l.closures.length && (
              <Field
                label="Solde d’ouverture de la caisse (Ar)"
                value={opening}
                onChangeText={setOpening}
                keyboardType="number-pad"
              />
            )}
            <Field
              label="Seuil caisse (Ar)"
              value={cash}
              onChangeText={setCash}
              keyboardType="number-pad"
            />
            <Field
              label="Approbation des dépenses à partir de (Ar)"
              value={expense}
              onChangeText={setExpense}
              keyboardType="number-pad"
            />
            <Row style={{ justifyContent: "space-between" }}>
              <T size={13} weight={4}>
                Afficher les alertes de seuil
              </T>
              <Switch value={alerts} onValueChange={setAlerts} />
            </Row>
            {!!error && <AlertLine message={error} />}
            <Field label="Catégories de dépenses (séparées par des virgules)" value={expenseCats} onChangeText={setExpenseCats} maxLength={400} />
          <Btn title="Enregistrer les paramètres" icon="checkmark" onPress={update} />
          </Card>
          <Card style={{ padding: 15, gap: 10 }}>
            <Section
              title="Barèmes de commission"
              action={
                <TextLink
                  title={rate ? "Fermer" : "Ajouter une tranche"}
                  icon={rate ? "close" : "add"}
                  onPress={() => setRate(!rate)}
                />
              }
            />
            {rate && (
              <>
                <Chips
                  items={providers.map((p) => ({ id: p.id, label: p.name }))}
                  value={op}
                  onChange={setOp}
                />
                <Chips
                  items={[
                    { id: "deposit", label: "Dépôt" },
                    { id: "withdrawal", label: "Retrait" },
                  ]}
                  value={kind}
                  onChange={(x) => setKind(x as Rate["kind"])}
                />
                <Row style={{ flexWrap: "wrap" }}>
                  <Field
                    label="De (Ar)"
                    value={min}
                    onChangeText={setMin}
                    keyboardType="number-pad"
                  />
                  <Field
                    label="À (Ar)"
                    value={max}
                    onChangeText={setMax}
                    keyboardType="number-pad"
                  />
                  <Field
                    label="Taux (%)"
                    value={bps}
                    onChangeText={setBps}
                    keyboardType="decimal-pad"
                  />
                </Row>
                {!!rateError && <AlertLine message={rateError} />}
                <Btn title="Enregistrer le barème" onPress={updateRate} />
              </>
            )}
            {l.rates.map((x) => (
              <Row
                key={`${x.provider}-${x.kind}-${x.min}`}
                style={{
                  justifyContent: "space-between",
                  paddingVertical: 5,
                  borderBottomWidth: 1,
                  borderColor: C.border,
                }}
              >
                <View style={{ flex: 1 }}>
                  <T size={12} weight={4}>
                    {providers.find((p) => p.id === x.provider)?.name} ·{" "}
                    {x.kind === "deposit" ? "Dépôt" : "Retrait"}
                  </T>
                  <T size={11} color={C.muted}>
                    {ar(x.min)} – {ar(x.max)}
                  </T>
                </View>
                <T size={12} weight={4}>
                  {x.bps / 100} %
                </T>
                <Btn
                  title="Modifier"
                  variant="quiet"
                  onPress={() => {
                    setOp(x.provider);
                    setKind(x.kind);
                    setMin(String(x.min));
                    setMax(String(x.max));
                    setBps(String(x.bps / 100));
                    setRate(true);
                  }}
                />
              </Row>
            ))}
          </Card>
        </>
      )}
      {supervise && <Team {...{ l, save, agent, now }} />}
      <Card style={{ padding: 15, gap: 8 }}>
        {supervise && <TextLink title="Supervision des Cash Points" onPress={() => go("supervision")} />}
        <TextLink title="Journal d’audit" onPress={() => go("audit")} />
        <TextLink title="Stockage et synchronisation" onPress={() => go("network")} />
      </Card>
    </View>
  );
}
type SessionEvent = Awaited<ReturnType<typeof client.authAudit.list>>[number];
function SessionAudit({ userId }: { userId: string }) {
  const [events, setEvents] = useState<SessionEvent[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let current = true;
    void client.authAudit.list().then((rows) => {
      if (current) { setEvents(rows); setStatus("ready"); }
    }, () => { if (current) setStatus("error"); });
    return () => { current = false; };
  }, [attempt]);
  return <Card style={{ padding: 15, gap: 10 }}>
    <Section title="Journal des connexions" />
    {status === "loading" && <T size={12}>Chargement…</T>}
    {status === "error" && <><AlertLine message="Journal serveur indisponible. Vérifiez la connexion et la session." /><Btn title="Réessayer" variant="secondary" onPress={() => { setStatus("loading"); retry((x) => x + 1); }} /></>}
    {status === "ready" && !events.length && <T size={12}>Aucun événement pour ce Cash Point.</T>}
    {status === "ready" && events.map((x) => {
      const date = new Date(x.date).toISOString();
      return <Row key={x.id} style={{ justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
        <T size={13} weight={4}>{x.action} · {x.actor === userId ? "Vous" : "Agent"}</T>
        <T size={11} color={C.muted}>{dateLabel(date)} · {clock(date)}</T>
      </Row>;
    })}
  </Card>;
}
export function AuditPage({ l, manager, agent, demo, userId }: { l: Ledger; manager: boolean; agent: string; demo: boolean; userId: string }) {
  const items = l.audit.filter((x) => manager || x.agent === agent);
  return (
    <View style={{ gap: 15 }}>
      <PageTitle
        eyebrow="CONTRÔLE"
        title="Journal d’audit"
        subtitle="Actions, auteurs et motifs. Aucun mouvement n’est supprimé du registre."
      />
      <Card>
        {items.length ? (
          items.map((x) => (
            <Row
              key={x.id}
              style={{
                padding: 14,
                borderBottomWidth: 1,
                borderColor: C.border,
                alignItems: "flex-start",
              }}
            >
              <IconBox name="shield-checkmark-outline" size={34} />
              <View style={{ flex: 1 }}>
                <T size={13} weight={4}>
                  {x.label}
                </T>
                <T size={12}>{x.detail}</T>
                <T size={11} color={C.muted}>
                  {x.agent} · {dateLabel(x.date)} · {clock(x.date)}
                </T>
              </View>
            </Row>
          ))
        ) : (
          <Empty
            title="Aucune trace"
            body="Les décisions et modifications seront enregistrées ici."
          />
        )}
      </Card>
      {!demo && manager && <SessionAudit key={userId} userId={userId} />}
    </View>
  );
}
export function AlertsPage({ l, now, go }: { l: Ledger; now: string; go: (p: Page) => void }) {
  const x = l.messages.filter((m) => m.state === "pending").length;
  const duplicate = l.messages.filter((m) => m.state === "duplicate").length;
  const low = l.alerts
    ? [
        ...(balance(l, CASH) < l.cashThreshold ? ["Caisse espèces"] : []),
        ...l.accounts.filter((x) => balance(l, x.id) < x.threshold).map((x) => x.name),
      ]
    : [];
  const items = [
    ...(x
      ? [
          {
            title: `${x} SMS à vérifier`,
            body: "Contrôlez le rapprochement avant validation.",
            page: "sms" as const,
          },
        ]
      : []),
    ...(duplicate
      ? [
          {
            title: `${duplicate} SMS en double`,
            body: "Aucun mouvement supplémentaire enregistré.",
            page: "sms" as const,
          },
        ]
      : []),
    ...low.map((s) => ({
      title: `Solde sous le seuil · ${s}`,
      body: "Consultez la trésorerie du point.",
      page: "accounts" as const,
    })),
    ...(!l.closures.some((c) => c.day === dayKey(now) && !c.reopened)
      ? [
          {
            title: "Clôture en attente",
            body: "Renseignez le comptage de la journée.",
            page: "closure" as const,
          },
        ]
      : []),
  ];
  return (
    <View style={{ gap: 15 }}>
      <PageTitle
        eyebrow="CONTRÔLE"
        title="Notifications"
        subtitle="Les événements qui nécessitent votre attention."
      />
      {items.length ? (
        items.map((x) => (
          <Card key={x.title} style={{ padding: 14 }}>
            <Row>
              <IconBox name="notifications-outline" />
              <View style={{ flex: 1 }}>
                <T weight={4}>{x.title}</T>
                <T color={C.muted} size={12}>
                  {x.body}
                </T>
              </View>
              <TextLink title="Voir" onPress={() => go(x.page)} />
            </Row>
          </Card>
        ))
      ) : (
        <Card>
          <Empty title="Tout est à jour" body="Aucune alerte active." />
        </Card>
      )}
    </View>
  );
}
export function Network({ l, demo, manager, assigned, go, sync, save, agent, now }: {
  l: Ledger; demo: boolean; manager: boolean; assigned: boolean; go: (p: Page) => void; sync: SyncState; save: Save; agent: string; now: string;
}) {
  const [confirm, setConfirm] = useState(false);
  return <View style={{ gap: 15 }}>
    <PageTitle eyebrow="APPAREIL" title="Stockage et synchronisation" subtitle="Registre financier local et révisions côté serveur." />
    <Card style={{ padding: 16, gap: 12 }}>
      <Row><IconBox name="server-outline" /><View style={{ flex: 1 }}><T weight={4}>{demo ? "Espace de démonstration" : !sync.online ? "Hors ligne" : sync.pending ? "1 révision en attente" : "Disponible"}</T>
      <T size={12} color={C.muted}>{demo ? "Aucune donnée fictive n’est transmise." : "Les SMS, références, notes, numéros et justificatifs restent sur cet appareil."}</T></View></Row>
      {demo && <TextLink title="Ouvrir les paramètres" onPress={() => go("settings")} />}
      {assigned && <T size={12} color={C.muted}>Les opérations du registre sont envoyées automatiquement lorsque l’application est ouverte et connectée.</T>}
      {!demo && (manager || assigned) && <>
        {manager && <Row style={{justifyContent:"space-between"}}><T size={13}>Synchroniser automatiquement au retour du réseau</T><Switch value={!!l.autoSync} onValueChange={(v) => save(audit({...l, autoSync:v}, "Préférences de synchronisation", v ? "Automatique" : "Manuelle", agent, now), "Préférence enregistrée.")} /></Row>}
        <Btn title={sync.busy ? "Synchronisation…" : "Envoyer une révision"} icon="cloud-upload-outline" disabled={!sync.online || sync.busy || !sync.pending} onPress={() => void sync.push()} />
        {manager && sync.canRestore && <Btn title={confirm ? "Confirmer la restauration du registre" : "Restaurer la dernière révision"} variant="secondary" disabled={!sync.online || sync.busy} onPress={() => { if (confirm) void sync.restore(); else setConfirm(true); }} />}
        {confirm && sync.canRestore && <AlertLine message="Disponible uniquement si le registre local est vide. Les SMS, notes et justificatifs ne font pas partie de l’archive." />}
      </>}
      {!!sync.event && <AlertLine message={sync.event} />}
    </Card>
    {!demo && (manager || assigned) && <Card style={{padding:15,gap:9}}><T weight={4}>Journal · version distante {sync.version}</T>
      {sync.log.length === 0 && <T color={C.muted} size={12}>Aucune tentative de synchronisation.</T>}
      {sync.log.map((x,i) => <View key={`${x.date}-${i}`} style={{gap:3}}><T size={12}>{x.result} · {x.count} opération(s)</T><T size={11} color={C.muted}>{dateLabel(new Date(x.date).toISOString())} · {clock(new Date(x.date).toISOString())}</T></View>)}
    </Card>}
  </View>;
}
