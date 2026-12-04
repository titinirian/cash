import { useEffect, useState } from "react";
import { View } from "react-native";
import { client } from "../lib/api";
import { ar, clock, dateLabel, kinds, statuses } from "./ledger";
import { AlertLine, Btn, C, Card, Chips, Field, IconBox, PageTitle, Row, Section, T, Tag, TextLink } from "./ui";

type Points = Awaited<ReturnType<typeof client.supervision.points>>;
type Members = Awaited<ReturnType<typeof client.team.list>>;
type Item = Awaited<ReturnType<typeof client.supervision.list>>["rows"][number];
type Totals = Awaited<ReturnType<typeof client.supervision.totals>>;
type Revision = Awaited<ReturnType<typeof client.supervision.detail>>;
const date = (n: number) => new Date(n).toISOString();
const stamp = (n: number) => `${dateLabel(date(n))} · ${clock(date(n))}`;

export function Supervision({ onTeam }: { onTeam: () => void }) {
  const [points, setPoints] = useState<Points>([]), [members, setMembers] = useState<Members>([]);
  const [point, setPoint] = useState("all"), [agent, setAgent] = useState("all");
  const [archived, setArchived] = useState(false), [offset, setOffset] = useState(0);
  const [rows, setRows] = useState<Item[]>([]), [more, setMore] = useState(false), [totals, setTotals] = useState<Totals>();
  const [tab, setTab] = useState("activity"), [reload, setReload] = useState(0), [selected, setSelected] = useState<Item>();
  const [name, setName] = useState(""), [zone, setZone] = useState("");
  const [assignAgent, setAssignAgent] = useState(""), [assignPoint, setAssignPoint] = useState("");
  const [confirm, setConfirm] = useState(false), [action, setAction] = useState(false);
  const [loading, setLoading] = useState(true), [issue, setIssue] = useState(""), [message, setMessage] = useState("");
  const refresh = () => setReload((n) => n + 1);
  useEffect(() => {
    let live = true;
    void Promise.all([client.supervision.points(), client.team.list()]).then(([sites, staff]) => {
      if (live) { setPoints(sites); setMembers(staff); }
    }).catch(() => { if (live) setIssue("Impossible de charger les points et les comptes agents."); });
    return () => { live = false; };
  }, [reload]);
  useEffect(() => {
    let live = true;
    const filters = { pointId: point === "all" ? undefined : point, agentId: agent === "all" ? undefined : agent };
    setLoading(true); setRows([]); setTotals(undefined); setMore(false); setIssue("");
    void Promise.all([client.supervision.list({ ...filters, archived, offset }), client.supervision.totals(filters)]).then(([result, summary]) => {
      if (live) { setRows(result.rows); setMore(result.more); setTotals(summary); }
    }).catch(() => { if (live) setIssue("Activité indisponible. Vérifiez votre connexion puis actualisez."); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [point, agent, archived, offset, reload]);
  const change = (f: () => void) => { setOffset(0); setSelected(undefined); f(); };
  const mutate = async (fn: () => Promise<unknown>, success: string) => {
    setAction(true); setIssue(""); setMessage("");
    try { await fn(); setMessage(success); refresh(); }
    catch { setIssue("Modification non enregistrée. Vérifiez les informations et le réseau."); }
    finally { setAction(false); setConfirm(false); }
  };
  return <View style={{ gap: 14 }}>
    <PageTitle eyebrow="ESPACE RESPONSABLE" title="Supervision des Cash Points" subtitle="Suivez les registres individuels. Les opérations des agents sont en lecture seule." />
    <Row style={{ flexWrap: "wrap" }}>
      <Btn title="Actualiser" icon="refresh-outline" variant="secondary" onPress={refresh} />
      <Btn title="Comptes agents" variant="quiet" onPress={onTeam} />
    </Row>
    <Chips value={tab} items={[{ id: "activity", label: "Activité" }, { id: "manage", label: "Points et affectations" }]} onChange={setTab} />
    {!!issue && <AlertLine message={issue} />}
    {tab === "manage" ? <>
      {!!message && <T color={C.green} weight={4}>{message}</T>}
      <Card style={{ padding: 16, gap: 12 }}>
        <Section title="Créer un Cash Point" />
        <Field label="Nom du Cash Point" value={name} onChangeText={setName} maxLength={80} />
        <Field label="Zone du Cash Point" value={zone} onChangeText={setZone} maxLength={80} />
        <Btn title="Créer le point" icon="add" disabled={action || name.trim().length < 2 || zone.trim().length < 2} onPress={() => void mutate(async () => { await client.supervision.createPoint({ name, zone }); setName(""); setZone(""); }, "Cash Point créé.")} />
        {points.map((p) => <T key={p.id} size={13}>{p.name} · {p.zone}</T>)}
      </Card>
      <Card style={{ padding: 16, gap: 12 }}>
        <Section title="Affecter ou réaffecter un agent" />
        <T size={12} color={C.muted}>Un point à la fois. En cas de changement, l’ancien registre reste à son point et aucun solde n’est transféré.</T>
        {!members.length && <TextLink title="Créer d’abord un compte agent" onPress={onTeam} />}
        <T weight={4} size={12}>Agent</T>
        <Chips value={assignAgent} items={members.map((m) => ({ id: m.id, label: `${m.name}${m.role === "disabled" ? " (suspendu)" : ""}` }))} onChange={(v) => { setAssignAgent(v); setConfirm(false); }} />
        <T weight={4} size={12}>Point de destination</T>
        <Chips value={assignPoint} items={points.map((p) => ({ id: p.id, label: `${p.name} · ${p.zone}` }))} onChange={(v) => { setAssignPoint(v); setConfirm(false); }} />
        {confirm && <AlertLine message="Le nouveau registre sera distinct. L’agent devra synchroniser les écritures restantes avant de reprendre ses saisies au nouveau point." />}
        <Btn title={confirm ? "Confirmer l’affectation" : "Enregistrer l’affectation"} disabled={action || !assignPoint || !assignAgent} onPress={() => {
          if (!confirm) { setConfirm(true); return; }
          void mutate(() => client.supervision.assign({ pointId: assignPoint, agentId: assignAgent }), "Affectation enregistrée.");
        }} />
      </Card>
    </> : <>
      <Card style={{ padding: 15, gap: 8 }}>
        <T weight={4} size={12}>Cash Point</T>
        <Chips value={point} items={[{ id: "all", label: "Tous les points" }, ...points.map((p) => ({ id: p.id, label: `${p.name} · ${p.zone}` }))]} onChange={(v) => change(() => setPoint(v))} />
        <T weight={4} size={12}>Agent</T>
        <Chips value={agent} items={[{ id: "all", label: "Tous les agents" }, ...members.map((m) => ({ id: m.id, label: m.name }))]} onChange={(v) => change(() => setAgent(v))} />
      </Card>
      {totals && <Card style={{ backgroundColor: C.navy, padding: 16, gap: 10 }}>
        <T size={11} color="#FFCF74" weight={4}>REGISTRES DES AFFECTATIONS EN COURS</T>
        <Row style={{ flexWrap: "wrap", alignItems: "flex-start" }} gap={16}>
          <Metric label="Caisses" value={totals.synced ? ar(totals.cash) : "—"} />
          <Metric label="Avoirs opérateurs" value={totals.synced ? ar(totals.electronic) : "—"} />
          <Metric label="Commissions nettes d’annulations" value={totals.synced ? ar(totals.commissions) : "—"} />
          <Metric label="Opérations à contrôler" value={totals.synced ? String(totals.checks) : "—"} />
        </Row>
        <T size={12} color="#C4D4ED">{totals.synced} / {totals.total} registres reçus · chiffres de la dernière synchronisation, pas en temps réel.</T>
      </Card>}
      <Chips value={archived ? "all" : "active"} items={[{ id: "active", label: "Affectations en cours" }, { id: "all", label: "Inclure l’historique" }]} onChange={(v) => change(() => setArchived(v === "all"))} />
      {loading && <T color={C.muted}>Chargement des registres…</T>}
      {!loading && !issue && !rows.length && <T color={C.muted}>Aucune affectation ne correspond à ces filtres.</T>}
      {rows.map((r) => <Card key={r.id} style={{ padding: 14, gap: 9 }}>
        <Row><IconBox name="person-outline" /><View style={{ flex: 1 }}>
          <T weight={4}>{r.agent} · {r.point}</T>
          <T size={12} color={C.muted}>{r.zone} · {r.syncedAt ? `Reçu le ${stamp(r.syncedAt)}` : "Jamais synchronisé"}</T>
          <T size={11} color={C.muted}>Depuis le {dateLabel(date(r.startedAt))}{r.endedAt ? ` · terminée le ${dateLabel(date(r.endedAt))}` : ""}</T>
        </View><Tag label={r.endedAt ? "Historique" : r.role === "disabled" ? "Suspendu" : "En cours"} /></Row>
        <TextLink title={selected?.id === r.id ? "Fermer le registre" : `Voir le registre : ${r.agent}`} onPress={() => setSelected(selected?.id === r.id ? undefined : r)} />
        {selected?.id === r.id && <Detail key={`${r.id}:${reload}`} id={r.id} />}
      </Card>)}
      <Row>{offset > 0 && <Btn title="Précédent" variant="secondary" onPress={() => { setSelected(undefined); setOffset(offset - 30); }} />}{more && <Btn title="Suivant" variant="secondary" onPress={() => { setSelected(undefined); setOffset(offset + 30); }} />}</Row>
    </>}
  </View>;
}
function Metric({ label, value }: { label: string; value: string }) {
  return <View style={{ flexGrow: 1, minWidth: 125, gap: 3 }}><T size={12} color="#C4D4ED">{label}</T><T size={21} color="white" weight={4}>{value}</T></View>;
}
function Detail({ id }: { id: string }) {
  const [data, setData] = useState<Revision | undefined>(), [error, setError] = useState(false);
  const [filter, setFilter] = useState("all"), [limit, setLimit] = useState(20);
  useEffect(() => {
    let live = true;
    void client.supervision.detail({ assignmentId: id }).then((r) => { if (live) setData(r); }).catch(() => { if (live) setError(true); });
    return () => { live = false; };
  }, [id]);
  if (error) return <AlertLine message="Registre indisponible. Actualisez pour réessayer." />;
  if (!data) return <T color={C.muted} size={12}>{data === null ? "Aucune révision reçue." : "Chargement de la révision…"}</T>;
  const l = data.content;
  const posted = l.entries.filter((e) => e.status !== "pending" && e.status !== "review");
  const calc = (key: string, opening: number) => posted.reduce((bal, e) => bal + (Object.hasOwn(e.moves, key) ? e.moves[key]! : 0), opening);
  const cash = calc("cash", l.cashOpening);
  const commissions = posted.reduce((sum, e) => sum + (e.kind === "reversal" ? -e.commission : e.commission), 0);
  const checks = l.entries.filter((e) => e.status === "pending" || e.status === "review").length;
  const entries = l.entries.filter((e) => filter === "all" || e.status === "pending" || e.status === "review").sort((x, y) => y.date.localeCompare(x.date));
  return <View style={{ gap: 9, borderTopWidth: 1, borderColor: C.border, paddingTop: 12 }}>
    <T size={12} color={C.muted}>Révision {data.version} · {stamp(data.at)}</T>
    <T weight={4}>Caisse {ar(cash)} · Commissions {ar(commissions)}</T>
    {cash < l.cashThreshold && <AlertLine message="La caisse est sous son seuil." />}
    {checks > 0 && <AlertLine message={`${checks} opération(s) en attente ou à vérifier.`} />}
    {l.accounts.map((a) => {
      const bal = calc(a.id, a.opening);
      return <T size={12} key={a.id} color={a.active !== false && bal < a.threshold ? "#8D5814" : C.muted}>{a.name} : {ar(bal)}{a.active !== false && bal < a.threshold ? " · sous le seuil" : ""}</T>;
    })}
    <Section title="Opérations reçues" />
    <Chips value={filter} items={[{ id: "all", label: "Toutes" }, { id: "review", label: "À contrôler" }]} onChange={(v) => { setFilter(v); setLimit(20); }} />
    {!entries.length && <T size={12} color={C.muted}>Aucune opération pour ce filtre.</T>}
    {entries.slice(0, limit).map((e) => <Row key={e.id} style={{ justifyContent: "space-between", borderBottomWidth: 1, borderColor: C.border, paddingVertical: 5 }}>
      <View style={{ flex: 1 }}><T size={13} weight={4}>{kinds[e.kind].title}</T><T size={11} color={C.muted}>{dateLabel(e.date)} · {clock(e.date)} · {statuses[e.status][0]}</T></View>
      <T size={13} weight={4}>{ar(e.amount)}</T>
    </Row>)}
    {entries.length > limit && <TextLink title="Afficher plus d’opérations" onPress={() => setLimit(limit + 20)} />}
  </View>;
}
