import React, { useState } from "react";
import { View, Pressable, Switch } from "react-native";
import {
  C,
  T,
  Row,
  Card,
  Btn,
  Section,
  PageTitle,
  Field,
  Chips,
  Empty,
  AlertLine,
  IconBox,
  I,
  Tag,
  TextLink,
} from "./ui";
import {
  CASH,
  ar,
  money,
  uid,
  accountName,
  balance,
  activeClosure,
  audit,
  clock,
  dateLabel,
  dayKey,
  providers,
  providerOf,
  demoSms,
  smsCandidates,
  linkMessage,
  verifyNativeSms,
  type Ledger,
  type Account,
} from "./ledger";
import { nativeSms, detectSims } from "./sms-native";
import { SmsConfig } from "./sms-config";
import type { Save } from "./operations";
import type { Open, Page } from "./dashboard";
export function Accounts({
  l,
  open,
  go,
  manager,
}: {
  l: Ledger;
  open: Open;
  go: (p: Page) => void;
  manager: boolean;
}) {
  return (
    <View style={{ gap: 16 }}>
      <PageTitle
        eyebrow="TRÉSORERIE"
        title="Soldes & comptes"
        subtitle="Caisse, comptes Mobile Money et cartes SIM."
        action={
          manager ? (
            <Btn
              title="Ajouter un compte"
              icon="add"
              onPress={() => open({ type: "account", id: "new" })}
            />
          ) : undefined
        }
      />
      <Card style={{ padding: 17, backgroundColor: "#EAF1FC" }}>
        <Row style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
          <Row>
            <IconBox name="wallet-outline" bg="#D8E6FA" />
            <View>
              <T weight={4}>Caisse espèces</T>
              <T size={20} weight={4}>
                {ar(balance(l, CASH))}
              </T>
            </View>
          </Row>
          <TextLink title="Comptage & clôture" onPress={() => go("closure")} />
        </Row>
      </Card>
      <Section title="Comptes opérateurs" />
      {!l.accounts.length && (
        <Card>
          <Empty title="Aucun compte" body="Configurez vos comptes pour en suivre les soldes." />
        </Card>
      )}
      {l.accounts.map((a) => {
        const p = providerOf(a.provider);
        const n = balance(l, a.id);
        return (
          <Card key={a.id} style={{ padding: 15, gap: 12 }}>
            <Row style={{ justifyContent: "space-between" }}>
              <Row>
                <IconBox name="phone-portrait-outline" bg={p.pale} color={p.color} />
                <View>
                  <T weight={4}>{a.name}</T>
                  <T size={11} color={C.muted}>
                    {a.mask || "Numéro non renseigné"} ·{" "}
                    {a.sim === "Non déterminée" ? "SIM non déterminée" : a.sim}
                  </T>
                </View>
              </Row>
              <TextLink title="Détails" onPress={() => open({ type: "account", id: a.id })} />
            </Row>
            <Row style={{ flexWrap: "wrap", justifyContent: "space-between" }}>
              {[
                ["Théorique", n],
                ["Communiqué par SMS", a.reported],
                ["Vérifié", a.observed],
              ].map(([s, v]) => (
                <View key={s} style={{ minWidth: 85 }}>
                  <T size={10} color={C.muted}>
                    {s}
                  </T>
                  <T size={15} weight={4}>
                    {typeof v === "number" ? ar(v) : "—"}
                  </T>
                </View>
              ))}
            </Row>
            {n < a.threshold && (
              <Tag label="Sous le seuil d’alerte" color="#8D5814" bg="#FFF3DD" dot />
            )}
          </Card>
        );
      })}
      <Card style={{ padding: 14, gap: 5 }}>
        <T size={12} weight={4}>
          Formats opérateurs
        </T>
        <T size={12} color={C.muted}>
          Les règles réelles restent désactivées jusqu’à la validation de SMS anonymisés. Les
          comptes 2Toi et Speed peuvent être suivis manuellement.
        </T>
      </Card>
    </View>
  );
}
export function AccountEditor({
  initial,
  l,
  save,
  close,
  manager,
  agent,
  now,
  demo,
}: {
  initial?: Account;
  l: Ledger;
  save: Save;
  close: () => void;
  manager: boolean;
  agent: string;
  now: string;
  demo: boolean;
}) {
  const [provider, setProvider] = useState(initial?.provider || "mvola");
  const [name, setName] = useState(initial?.name || "");
  const [sim, setSim] = useState(initial?.sim || "Non déterminée");
  const [sims, setSims] = useState<{ id: number; slot: number }[]>([]);
  const [subscription, setSubscription] = useState(initial?.subscription);
  const [active, setActive] = useState(initial?.active !== false);
  const [mask, setMask] = useState(initial?.mask || "");
  const [opening, setOpening] = useState(String(initial?.opening || 0));
  const [observed, setObserved] = useState(initial?.observed?.toString() || "");
  const [threshold, setThreshold] = useState(String(initial?.threshold ?? 50000));
  const [auto, setAuto] = useState(initial?.auto || false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const p = providerOf(provider);
  const canAuto = demo && ["mvola", "orange", "airtel"].includes(provider);
  const n = initial ? balance(l, initial.id) : money(opening);
  const commit = () => {
    if (!manager) return;
    const o = money(opening),
      v = observed ? money(observed) : undefined,
      t = money(threshold);
    if (!Number.isFinite(o) || !Number.isFinite(t) || (observed && !Number.isFinite(v)))
      return setError("Saisissez des montants valides.");
    if (initial && initial.observed !== v && reason.trim().length < 3)
      return setError("Indiquez un motif pour la vérification du solde.");
    const masked =
      mask.trim() === initial?.mask
        ? initial.mask
        : mask.trim()
          ? `•• •• ${mask.replace(/\D/g, "").slice(-2)}`
          : "";
    const a: Account = {
      id: initial?.id || uid(),
      provider,
      name: name.trim() || p.name,
      sim,
      subscription,
      active,
      mask: masked,
      opening: initial?.opening ?? o,
      observed: v,
      reported: initial?.reported,
      threshold: t,
      auto: canAuto && auto,
    };
    save(
      audit(
        {
          ...l,
          accounts: initial
            ? l.accounts.map((x) => (x.id === initial.id ? a : x))
            : [...l.accounts, a],
        },
        initial ? "Mise à jour de compte" : "Compte créé",
        `${a.name}${reason ? " · " + reason : ""}`,
        agent,
        now,
      ),
      "Compte enregistré.",
    );
    close();
  };
  return (
    <View style={{ gap: 12 }}>
      {initial && (
        <Card style={{ padding: 12, backgroundColor: "#F6F9FE", gap: 8 }}>
          <T weight={4}>
            {initial.name} · {initial.sim}
          </T>
          <T size={23} weight={4}>
            {ar(n)}
          </T>
          <T size={12} color={C.muted}>
            SMS : {initial.reported === undefined ? "—" : ar(initial.reported)} · Vérifié :{" "}
            {initial.observed === undefined ? "—" : ar(initial.observed)}
          </T>
        </Card>
      )}
      {manager && (
        <>
          {!initial && (
            <>
              <T weight={4} size={12}>
                Opérateur
              </T>
              <Chips
                value={provider}
                onChange={setProvider}
                items={providers.map((x) => ({ id: x.id, label: x.name }))}
              />
            </>
          )}
          <Field
            label="Nom du compte"
            placeholder={p.name}
            value={name}
            onChangeText={setName}
            maxLength={30}
          />
          <Field
            label="Identifiant masqué (seuls les 2 derniers chiffres sont conservés)"
            value={mask}
            onChangeText={setMask}
            maxLength={20}
          />
          {nativeSms && !demo && <>
            <Btn title="Rechercher les SIM Android" variant="secondary" onPress={async () => { try { const result = await detectSims(); setSims(result); setError(result.length ? "" : "SIM non déterminée ou permission refusée."); } catch { setError("Android n’a pas pu identifier les SIM."); } }} />
            <Chips items={[{ id: "none", label: "Non déterminée" }, ...sims.map((x) => ({ id: String(x.id), label: `SIM ${x.slot + 1} · ${x.id}` }))]} value={subscription === undefined ? "none" : String(subscription)} onChange={(x) => { const found = sims.find((v) => String(v.id) === x); setSubscription(found?.id); setSim(found ? `SIM ${found.slot + 1}` : "Non déterminée"); }} />
          </>}
          <Row style={{justifyContent:"space-between"}}><T size={12} weight={4}>Compte actif pour les nouvelles opérations</T><Switch value={active} onValueChange={setActive} /></Row>
          <T weight={4} size={12}>
            Association SIM (déclarée)
          </T>
          <Chips
            value={sim}
            onChange={(x) => { setSim(x); setSubscription(undefined); }}
            items={["Non déterminée", "SIM 1", "SIM 2"].map((x) => ({ id: x, label: x }))}
          />
          {!initial && (
            <Field
              label="Solde d’ouverture (Ar)"
              value={opening}
              onChangeText={setOpening}
              keyboardType="number-pad"
            />
          )}
          <Field
            label="Seuil d’alerte (Ar)"
            value={threshold}
            onChangeText={setThreshold}
            keyboardType="number-pad"
          />
          <Field
            label="Solde vérifié (Ar, facultatif)"
            value={observed}
            onChangeText={setObserved}
            keyboardType="number-pad"
          />
          {initial && (
            <Field
              label="Motif du contrôle"
              value={reason}
              onChangeText={setReason}
              maxLength={160}
            />
          )}
          {canAuto && (
            <Row style={{ justifyContent: "space-between" }}>
              <T size={12} weight={4}>
                Rapprochement automatique de test
              </T>
              <Switch value={auto} onValueChange={setAuto} />
            </Row>
          )}
          {!!error && <AlertLine message={error} />}
          <Btn title="Enregistrer le compte" onPress={commit} />
        </>
      )}
    </View>
  );
}
export function Sms({
  l,
  save,
  demo,
  agent,
  now,
  manager,
}: {
  l: Ledger;
  save: Save;
  demo: boolean;
  agent: string;
  now: string;
  manager: boolean;
}) {
  const [filter, setFilter] = useState("pending");
  const [tester, setTester] = useState(false);
  const [sender, setSender] = useState("mvola");
  const [body, setBody] = useState("DEMO MVOLA OUT 50000 MGA REF TEST-001");
  const [show, setShow] = useState("");
  const [error, setError] = useState("");
  const [reason, setReason] = useState("");
  const [manual, setManual] = useState("");
  const tab = [
    ["pending", "À vérifier"],
    ["linked", "Rapprochés"],
    ["duplicate", "Doublons"],
    ["ignored", "Écartés"],
    ["all", "Tous"],
  ].map(([id, label]) => ({ id: id!, label: label! }));
  const list = l.messages.filter((m) => filter === "all" || m.state === filter);
  return (
    <View style={{ gap: 15 }}>
      <PageTitle
        eyebrow="CONTRÔLE"
        title="Rapprochement SMS"
        subtitle="Vérifiez les confirmations avant qu’elles n’affectent les soldes."
        action={
          demo ? (
            <Btn
              title="Tester un SMS"
              icon="flask-outline"
              variant="secondary"
              onPress={() => setTester(!tester)}
            />
          ) : undefined
        }
      />
      <AlertLine
        tone={demo ? "ok" : "warn"}
        message={
          demo
            ? "Mode démo : messages fictifs, classés par règles déterministes, sans IA."
            : "Sur Android, seuls les expéditeurs configurés sont lus. Vérifiez le succès, le montant, le sens, le compte et la référence avant de confirmer."
        }
      />
      {!demo && manager && <SmsConfig {...{ l, save, now, agent }} />}
      {tester && demo && (
        <Card style={{ padding: 14, gap: 10 }}>
          <Chips
            items={providers.map((p) => ({ id: p.id, label: p.name }))}
            value={sender}
            onChange={setSender}
          />
          <Field
            label="Message de test"
            value={body}
            onChangeText={setBody}
            maxLength={250}
            multiline
          />
          <Btn
            title="Analyser localement"
            disabled={!body.trim()}
            onPress={() => {
              save(demoSms(l, sender, body, now, agent), "Message de test analysé.");
              setFilter("all");
              setTester(false);
            }}
          />
        </Card>
      )}
      <Chips items={tab} value={filter} onChange={setFilter} />
      {!list.length && (
        <Card>
          <Empty
            title="Aucun SMS ici"
            body="Les messages de ce statut apparaîtront ici."
            icon="chatbox-ellipses-outline"
          />
        </Card>
      )}
      {list.map((m) => {
        const p = providerOf(m.sender);
        const matches = smsCandidates(l, m);
        const verifiedChoices = m.source !== "android" || !!m.rule ? [] : l.entries.filter((x) =>
          ["pending", "review"].includes(x.status) && ["deposit", "withdrawal", "eCredit", "eDebit"].includes(x.kind) &&
          l.accounts.some((a) => a.id === x.account && a.provider === m.sender) && (!m.account || x.account === m.account) &&
          Math.abs(+new Date(m.date) - +new Date(x.date)) < (l.matchMinutes ?? 120) * 60 * 1000);

        return (
          <Card key={m.id} style={{ padding: 14, gap: 10 }}>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setShow(show === m.id ? "" : m.id);
                setReason("");
                setManual("");
                setError("");
              }}
            >
              <Row>
                <IconBox name="chatbox-ellipses-outline" bg={p.pale} color={p.color} />
                <View style={{ flex: 1 }}>
                  <T weight={4}>{p.name}</T>
                  <T size={11} color={C.muted}>
                    {m.reason} · {clock(m.date)}
                  </T>
                </View>
                <Tag
                  label={tab.find((x) => x.id === m.state)?.label || ""}
                  color={m.state === "pending" ? "#8D5814" : C.muted}
                  bg={m.state === "pending" ? "#FFF3DD" : "#EEF2F8"}
                />
                <I name={show === m.id ? "chevron-up" : "chevron-down"} size={15} />
              </Row>
            </Pressable>
            {show === m.id && (
              <View style={{ gap: 9 }}>
                {manager && <T size={12}>{m.body}</T>}
                {m.source === "android" && <T size={11} color={C.muted}>{m.originalSender} · {m.subscription === undefined ? "SIM non déterminée" : `Souscription Android ${m.subscription}`}</T>}
                {m.rule && <T size={11} color={C.muted}>Règle appliquée : {m.rule}</T>}
                <T size={11} color={C.muted}>
                  {m.amount
                    ? `${ar(m.amount)} · ${m.direction === "IN" ? "Entrant" : "Sortant"} · ${m.ref}`
                    : "Aucun impact sur les soldes"}
                </T>
                {m.state === "pending" && manager && (
                  <>
                    {matches.map((x) => (
                      <Btn
                        key={x.id}
                        title={`Rapprocher · ${x.ref || ar(x.amount)}`}
                        icon="link-outline"
                        disabled={m.source === "android" && reason.trim().length < 3}
                        onPress={() => {
                          try {
                            save(linkMessage(l, m, x, agent, now, false, reason), "Rapprochement validé.");
                            setShow("");
                          } catch (e) {
                            setError((e as Error).message);
                          }
                        }}
                      />
                    ))}
                    {verifiedChoices.length > 0 && <>
                      <AlertLine message="Cette action confirme une opération. Comparez le SMS avec la transaction dans le service officiel en cas de doute." />
                      <Chips value={manual} onChange={setManual} items={verifiedChoices.map((x) => ({ id: x.id, label: `${x.ref || "Sans référence"} · ${ar(x.amount)} · ${clock(x.date)}` }))} />
                    </>}
                    <Field
                      label={manual || matches.length ? "Motif de la décision" : "Motif pour écarter le SMS"}
                      value={reason}
                      onChangeText={setReason}
                      maxLength={160}
                    />
                    {!!manual && <Btn title="Confirmer et comptabiliser" disabled={reason.trim().length < 3} onPress={() => {
                      try { save(verifyNativeSms(l, m, manual, reason, agent, now), "Opération confirmée par le responsable."); setShow(""); }
                      catch (e) { setError((e as Error).message); }
                    }} />}
                    <Btn
                      title="Écarter sans mouvement"
                      variant="secondary"
                      disabled={reason.trim().length < 3}
                      onPress={() => {
                        save(
                          audit(
                            {
                              ...l,
                              messages: l.messages.map((x) =>
                                x.id === m.id
                                  ? { ...x, state: "ignored", reason: reason.trim() }
                                  : x,
                              ),
                            },
                            "SMS écarté",
                            reason.trim(),
                            agent,
                            now,
                          ),
                          "SMS écarté.",
                        );
                        setShow("");
                      }}
                    />
                  </>
                )}
                {!!error && <AlertLine message={error} />}
              </View>
            )}
          </Card>
        );
      })}
    </View>
  );
}
export function ClosurePage({
  l,
  now,
  save,
  agent,
  manager,
  open,
}: {
  l: Ledger;
  now: string;
  save: Save;
  agent: string;
  manager: boolean;
  open: Open;
}) {
  const [fields, setFields] = useState<Record<string, string>>({});
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const closed = activeClosure(l, now);
  const items = [CASH, ...l.accounts.map((a) => a.id)];
  const pending = l.entries.filter(
    (e) => dayKey(e.date) === dayKey(now) && ["pending", "review"].includes(e.status),
  ).length;
  const close = () => {
    if (closed || !manager) return;
    const counted = Object.fromEntries(items.map((id) => [id, money(fields[id] || "")]));
    const expected = Object.fromEntries(items.map((id) => [id, balance(l, id)]));
    if (items.some((id) => !Number.isFinite(counted[id])))
      return setErr("Renseignez le comptage de chaque compte.");
    if ((pending || items.some((id) => counted[id] !== expected[id])) && note.trim().length < 3)
      return setErr("Ajoutez un motif pour tout écart ou opération en attente.");
    save(
      audit(
        {
          ...l,
          closures: [
            { id: uid(), day: dayKey(now), date: now, counted, expected, note: note.trim() },
            ...l.closures,
          ],
        },
        "Clôture validée",
        note.trim() || dayKey(now),
        agent,
        now,
      ),
      "Journée clôturée.",
    );
    setNote("");
    setErr("");
  };
  return (
    <View style={{ gap: 16 }}>
      <PageTitle
        eyebrow="TRÉSORERIE"
        title="Clôture journalière"
        subtitle={`Comptage et écarts · ${dateLabel(now)}`}
      />
      <Card style={{ padding: 15, gap: 12 }}>
        <Row style={{ justifyContent: "space-between" }}>
          <T weight={4}>État de la journée</T>
          <Tag
            label={closed ? "Clôturée" : "Ouverte"}
            color={closed ? "#315A96" : C.green}
            bg={closed ? "#EAF1FC" : "#E7F6EF"}
            dot
          />
        </Row>
        {pending > 0 && (
          <AlertLine
            message={`${pending} opération(s) en attente ou à vérifier ne sont pas incluses dans les soldes.`}
          />
        )}
        {items.map((id) => {
          const expected = closed?.expected[id] ?? balance(l, id);
          const v = closed?.counted[id] ?? money(fields[id] || "");
          return (
            <View
              key={id}
              style={{ gap: 6, paddingTop: 8, borderTopWidth: 1, borderColor: C.border }}
            >
              <Row style={{ justifyContent: "space-between" }}>
                <T size={13} weight={4}>
                  {accountName(l, id)}
                </T>
                <T size={12} color={C.muted}>
                  Théorique : {ar(expected)}
                </T>
              </Row>
              {closed ? (
                <T size={12}>Compté : {v === undefined ? "—" : ar(v)}</T>
              ) : (
                manager && (
                  <Field
                    label={`Montant réel · ${accountName(l, id)}`}
                    value={fields[id] || ""}
                    keyboardType="number-pad"
                    onChangeText={(x) => setFields({ ...fields, [id]: x })}
                  />
                )
              )}
              {Number.isFinite(v) && (
                <T size={12} weight={4} color={v === expected ? C.green : "#A43F4F"}>
                  Écart : {ar(v - expected)}
                </T>
              )}
            </View>
          );
        })}
        {closed?.note && (
          <T size={12} color={C.muted}>
            Note de clôture : {closed.note}
          </T>
        )}
        {manager && (
          <>
            <Field
              label={closed ? "Motif de réouverture" : "Note ou justification"}
              placeholder="Expliquez les écarts éventuels"
              value={note}
              onChangeText={setNote}
              maxLength={160}
            />
            {!!err && <AlertLine message={err} />}
            <Btn
              title={closed ? "Réouvrir la journée" : "Valider la clôture"}
              icon={closed ? "lock-open-outline" : "lock-closed-outline"}
              onPress={
                closed
                  ? () => {
                      if (note.trim().length < 3)
                        return setErr("Indiquez un motif de réouverture.");
                      save(
                        audit(
                          {
                            ...l,
                            closures: l.closures.map((c) =>
                              c.id === closed.id ? { ...c, reopened: true } : c,
                            ),
                          },
                          "Journée réouverte",
                          note.trim(),
                          agent,
                          now,
                        ),
                        "Journée réouverte.",
                      );
                      setNote("");
                      setErr("");
                    }
                  : close
              }
            />
          </>
        )}
      </Card>
      {!closed && manager && (
        <Row style={{ flexWrap: "wrap" }}>
          <Btn
            title="Apport en caisse"
            icon="add"
            variant="secondary"
            onPress={() => open({ type: "new", kind: "cashIn" })}
          />
          <Btn
            title="Sortie de caisse"
            icon="remove"
            variant="secondary"
            onPress={() => open({ type: "new", kind: "cashOut" })}
          />
        </Row>
      )}
      {l.closures.length > 0 && (
        <Card style={{ padding: 15, gap: 8 }}>
          <T weight={4}>Historique des clôtures</T>
          {l.closures.map((c) => (
            <Row key={c.id} style={{ justifyContent: "space-between" }}>
              <T size={12}>
                {dateLabel(c.date)} · {clock(c.date)}
              </T>
              <Tag label={c.reopened ? "Réouverte" : "Clôturée"} />
            </Row>
          ))}
        </Card>
      )}
    </View>
  );
}
