import React, { useState } from "react";
import { View, Platform } from "react-native";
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
  EntryRow,
  Empty,
  AlertLine,
  StatusTag,
  IconBox,
} from "./ui";
import {
  CASH,
  ar,
  money,
  kinds,
  statuses,
  uid,
  accountName,
  movesFor,
  rateFor,
  activeClosure,
  outOfFunds,
  audit,
  reverse,
  clock,
  dateLabel,
  smsCandidates,
  linkMessage,
  type Ledger,
  type Entry,
  type Status,
  type Kind,
} from "./ledger";
import { chooseReceipt, keepReceipt, viewReceipt } from "./receipts";
import { periods, byPeriod, type Open } from "./dashboard";
import { quoteWithdrawalFee } from "./client-tariffs";
export type Save = (l: Ledger, message: string) => void;
const choices = Object.entries(kinds)
  .filter(([key]) => key !== "reversal")
  .map(([id, x]) => ({ id, label: x.title }));
export const cashChoice = { id: CASH, label: "Caisse espèces" };
export const categories = ["Fournitures", "Transport", "Loyer", "Télécommunication", "Autre"];
export function Operations({
  l,
  open,
  now,
  mobile,
  visibleEntries,
}: {
  l: Ledger;
  open: Open;
  now: string;
  mobile: boolean;
  visibleEntries: Entry[];
}) {
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState("all");
  const [status, setStatus] = useState("all");
  const [account, setAccount] = useState("all");
  const [period, setPeriod] = useState("all");
  const [filter, setFilter] = useState(false);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const source = period === "all" ? visibleEntries : byPeriod(visibleEntries, period, now, from, to);
  const q = search.toLocaleLowerCase().trim();
  const filtered = source.filter(
    (e) =>
      (kind === "all" || e.kind === kind) &&
      (status === "all" || e.status === status) &&
      (account === "all" || e.account === account || e.target === account) &&
      (!q ||
        [e.ref, e.agent, e.amount, e.note, e.client, accountName(l, e.account), kinds[e.kind].title]
          .join(" ")
          .toLocaleLowerCase()
          .includes(q)),
  );
  return (
    <View style={{ gap: 17 }}>
      <PageTitle
        eyebrow="REGISTRE"
        title="Opérations"
        subtitle="Consultez et recherchez les mouvements du point."
        action={
          <Row style={{ flexWrap: "wrap" }}>
            <Btn title="Nouvelle opération" icon="add" onPress={() => open({ type: "new" })} />
            <Btn title="Guide tarifaire" icon="calculator-outline" variant="secondary" onPress={() => open({ type: "tariffs" })} />
          </Row>
        }
      />
      <Card style={{ padding: 14, gap: 11 }}>
        <Row style={{ alignItems: "flex-end" }}>
          <View style={{ flex: 1 }}>
            <Field
              label="Rechercher"
              placeholder="Référence, montant, agent…"
              value={search}
              onChangeText={setSearch}
            />
          </View>
          <Btn
            title="Filtres"
            icon="options-outline"
            variant="secondary"
            onPress={() => setFilter(!filter)}
          />
        </Row>
        <Chips
          value={kind}
          onChange={setKind}
          items={[
            { id: "all", label: "Toutes" },
            ...choices,
            { id: "reversal", label: "Contre-écritures" },
          ]}
        />
        {filter && (
          <View style={{ gap: 9 }}>
            <T size={11} weight={4}>
              STATUT
            </T>
            <Chips
              value={status}
              onChange={setStatus}
              items={[
                { id: "all", label: "Tous" },
                ...Object.entries(statuses).map(([id, x]) => ({ id, label: x[0] })),
              ]}
            />
            <T size={11} weight={4}>
              COMPTE
            </T>
            <Chips
              value={account}
              onChange={setAccount}
              items={[
                { id: "all", label: "Tous" },
                cashChoice,
                ...l.accounts.filter((a) => a.active !== false).map((a) => ({ id: a.id, label: a.name })),
              ]}
            />
            <T size={11} weight={4}>
              PÉRIODE
            </T>
            <Chips
              value={period}
              onChange={setPeriod}
              items={[{ id: "all", label: "Tout l’historique" }, ...periods]}
            />
            {period === "custom" && (
              <Row style={{ flexWrap: "wrap" }}>
                <Field label="Du (AAAA-MM-JJ)" value={from} onChangeText={setFrom} />
                <Field label="Au (AAAA-MM-JJ)" value={to} onChangeText={setTo} />
              </Row>
            )}
          </View>
        )}
      </Card>
      <View>
        <Section
          title={`${filtered.length} ${filtered.length === 1 ? "opération" : "opérations"}`}
        />
        <Card>
          {filtered.length ? (
            filtered.map((e, i) => (
              <EntryRow
                key={e.id}
                item={e}
                l={l}
                mobile={mobile}
                last={i === filtered.length - 1}
                onPress={() => open({ type: "entry", entry: e })}
              />
            ))
          ) : (
            <Empty
              title="Aucun résultat"
              body="Essayez une autre recherche ou modifiez les filtres."
            />
          )}
        </Card>
      </View>
    </View>
  );
}
export function NewOperation({
  initial,
  l,
  save,
  close,
  now,
  agent,
  manager,
  userId,
}: {
  initial?: Kind;
  l: Ledger;
  save: Save;
  close: () => void;
  now: string;
  agent: string;
  manager: boolean;
  userId: string;
}) {
  const [kind, setKind] = useState<Kind>(initial || "deposit");
  const [account, setAccount] = useState(l.accounts[0]?.id || "");
  const [target, setTarget] = useState(l.accounts[1]?.id || CASH);
  const [amount, setAmount] = useState("");
  const [fee, setFee] = useState("");
  const [client, setClient] = useState("");
  const [ref, setRef] = useState("");
  const [note, setNote] = useState("");
  const choicesCategory = l.categories?.length ? l.categories : categories;
  const [category, setCategory] = useState(choicesCategory[0]!);
  const [receipt, setReceipt] = useState<Awaited<ReturnType<typeof chooseReceipt>>>();
  const [error, setError] = useState("");
  const phone = !["expense", "transfer", "cashIn", "cashOut"].includes(kind);
  const cashOnly = kind === "cashIn" || kind === "cashOut";
  const canCash = !phone && !cashOnly;
  const list = [
    ...(canCash ? [cashChoice] : []),
    ...l.accounts.filter((a) => a.active !== false).map((a) => ({ id: a.id, label: a.name })),
  ];
  const source = cashOnly ? CASH : list.some((o) => o.id === account) ? account : list[0]?.id || "";
  const n = money(amount);
  const provider = kind === "withdrawal" ? l.accounts.find((a) => a.id === source)?.provider : undefined;
  const clientFee = provider ? quoteWithdrawalFee(provider, n) : undefined;
  const extra = cashOnly ? 0 : fee ? money(fee) : 0;
  const rate = rateFor(l, source, kind, n);
  const commission =
    kind === "deposit" || kind === "withdrawal"
      ? Math.round(((Number.isFinite(n) ? n : 0) * (rate?.bps || 0)) / 10000)
      : 0;
  const requiresSms = phone;
  const approval = kind === "expense" && n >= l.expenseThreshold && !manager;
  const status: Status = requiresSms ? "pending" : approval ? "review" : "manual";
  const moves =
    Number.isFinite(n) &&
    Number.isFinite(extra) &&
    source &&
    !(kind === "transfer" && source === target)
      ? movesFor(kind, source, target, n, commission, extra)
      : {};
  const post = () => {
    setError("");
    if (activeClosure(l, now))
      return setError("Réouvrez la journée avant d’enregistrer une opération.");
    if (!Number.isFinite(n) || n <= 0 || !Number.isFinite(extra))
      return setError("Saisissez des montants entiers valides en ariary.");
    if (!source) return setError("Sélectionnez un compte valide.");
    if (
      kind === "transfer" &&
      (!target || target === source || ![CASH, ...l.accounts.filter((a) => a.active !== false).map((a) => a.id)].includes(target))
    )
      return setError("La destination doit être différente de la source.");
    if (kind === "withdrawal" && commission > n)
      return setError("La commission ne peut pas dépasser le montant.");
    const reference = ref.trim().toUpperCase();
    if (
      reference &&
      l.entries.some((x) => x.account === source && x.ref.toUpperCase() === reference)
    )
      return setError("Cette référence existe déjà pour ce compte.");
    const negative = outOfFunds(l, moves);
    if (negative && status === "manual")
      return setError(`Solde insuffisant : ${accountName(l, negative)}.`);
    let proof: Entry["receipt"];
    if (kind === "expense" && receipt) { try { proof = keepReceipt(receipt); } catch { return setError("Impossible de conserver le justificatif localement."); } }
    const e: Entry = {
      id: uid(),
      kind,
      account: source,
      target: kind === "transfer" ? target : undefined,
      amount: n,
      fee: extra,
      commission,
      moves,
      client: client.trim() ? `•• •• ${client.replace(/\D/g, "").slice(-2)}` : undefined,
      ref: reference,
      note: note.trim(),
      date: now,
      status,
      agent,
      authorId: userId,
      category: kind === "expense" ? category : undefined,
      receipt: proof,
    };
    let next = audit(
      { ...l, entries: [e, ...l.entries] },
      "Saisie d’opération",
      `${kinds[kind].title} · ${ar(n)}`,
      agent,
      now,
    );
    const available = next.messages.filter(
      (m) =>
        m.state === "pending" &&
        m.ref &&
        reference === m.ref &&
        smsCandidates(next, m).length === 1 &&
        smsCandidates(next, m)[0]?.id === e.id,
    );
    if (
      requiresSms &&
      available.length === 1 &&
      l.accounts.find((a) => a.id === source)?.auto &&
      !negative
    ) {
      try {
        next = linkMessage(next, available[0]!, e, agent, now, true);
      } catch {
        /* pending for review */
      }
    }
    save(
      next,
      next.entries[0]?.status === "pending"
        ? "Opération enregistrée, en attente de confirmation."
        : "Opération enregistrée.",
    );
    close();
  };
  return (
    <View style={{ gap: 13 }}>
      <Chips
        value={kind}
        items={choices}
        onChange={(x) => {
          setKind(x as Kind);
          setError("");
          if (x === "expense") setAccount(CASH);
        }}
      />
      {!cashOnly && (
        <View style={{ gap: 6 }}>
          <T size={12} weight={4}>
            {kind === "transfer"
              ? "Compte source"
              : kind === "expense"
                ? "Moyen de paiement"
                : "Compte opérateur"}
          </T>
          {list.length ? (
            <Chips items={list} value={source} onChange={setAccount} />
          ) : (
            <AlertLine message="Ajoutez un compte dans la rubrique Soldes." />
          )}
        </View>
      )}
      {kind === "transfer" && (
        <View style={{ gap: 6 }}>
          <T size={12} weight={4}>
            Compte destination
          </T>
          <Chips items={list} value={target} onChange={setTarget} />
        </View>
      )}
      {kind === "expense" && (
        <View style={{ gap: 6 }}>
          <T size={12} weight={4}>
            Catégorie
          </T>
          <Chips
            items={choicesCategory.map((a) => ({ id: a, label: a }))}
            value={category}
            onChange={setCategory}
          />
          {Platform.OS !== "web" && <Btn title={receipt ? "Remplacer le justificatif" : "Joindre un justificatif"} variant="secondary" icon="attach-outline" onPress={async () => { try { const r = await chooseReceipt(); if (r) setReceipt(r); } catch (e) { setError((e as Error).message); } }} />}
          {!!receipt && <Btn title="Retirer le justificatif avant enregistrement" variant="quiet" onPress={() => setReceipt(undefined)} />}
        </View>
      )}
      <Row style={{ alignItems: "flex-start" }}>
        <View style={{ flex: 1 }}>
          <Field
            label="Montant principal (Ar)"
            placeholder="0"
            keyboardType="number-pad"
            value={amount}
            onChangeText={setAmount}
            maxLength={15}
          />
        </View>
        {!cashOnly && (
          <View style={{ flex: 1 }}>
            <Field
              label="Frais opérateur (Ar)"
              placeholder="0"
              keyboardType="number-pad"
              value={fee}
              onChangeText={setFee}
              maxLength={15}
            />
          </View>
        )}
      </Row>
      {clientFee && clientFee.status !== "invalid" && (
        <Card style={{ padding: 12, gap: 4, backgroundColor: "#FFF8E8", borderColor: "#F1DEAC" }}>
          <Row style={{ justifyContent: "space-between", flexWrap: "wrap" }} gap={4}>
            <T size={12} weight={4}>Frais de retrait client (MAKA)</T>
            <T size={13} weight={4} color={clientFee.status === "quoted" ? C.ink : "#8D5814"}>
              {clientFee.status === "quoted" ? ar(clientFee.amount) :
                clientFee.status === "unsupported" ? "Barème non fourni" : "Barème à confirmer"}
            </T>
          </Row>
          <T size={11} color={C.muted}>
            À titre indicatif, d’après les guides fournis. Hors commission et sans effet sur le registre.
          </T>
        </Card>
      )}
      {phone && (
        <Field
          label="Numéro client (facultatif, masqué)"
          placeholder="03…"
          keyboardType="phone-pad"
          value={client}
          maxLength={18}
          onChangeText={setClient}
        />
      )}
      <Field
        label="Référence (facultatif)"
        placeholder="Ex. MV-68721"
        value={ref}
        onChangeText={setRef}
        maxLength={40}
      />
      <Field
        label="Note (facultatif)"
        placeholder="Précisions sur l’opération"
        value={note}
        onChangeText={setNote}
        maxLength={160}
      />
      <Card style={{ padding: 13, backgroundColor: "#F5F8FD", gap: 7 }}>
        <T weight={4} size={13}>
          Impact à la validation
        </T>
        {Object.entries(moves).map(([id, v]) => (
          <Row key={id} style={{ justifyContent: "space-between" }}>
            <T size={12} color={C.muted}>
              {accountName(l, id)}
            </T>
            <T size={12} weight={4} color={v < 0 ? "#A43F4F" : C.green}>
              {v > 0 ? "+" : ""}
              {ar(v)}
            </T>
          </Row>
        ))}
        <Row style={{ justifyContent: "space-between" }}>
          <T size={12} color={C.muted}>
            Commission Cash Point{rate ? ` (${rate.bps / 100} %)` : ""}
          </T>
          <T size={12} weight={4}>
            {ar(commission)}
          </T>
        </Row>
      </Card>
      {(requiresSms || approval) && (
        <AlertLine
          message={
            approval
              ? "Cette dépense nécessite l’approbation du responsable."
              : "Les soldes ne changeront qu’après validation. Cette app ne réalise pas le transfert chez l’opérateur."
          }
        />
      )}{" "}
      {!!error && <AlertLine message={error} />}
      <Btn title="Enregistrer l’opération" icon="checkmark" onPress={post} />
    </View>
  );
}
export function EntryDetails({
  initial,
  l,
  save,
  close,
  now,
  agent,
  manager,
}: {
  initial: Entry;
  l: Ledger;
  save: Save;
  close: () => void;
  now: string;
  agent: string;
  manager: boolean;
}) {
  const e = l.entries.find((x) => x.id === initial.id) || initial;
  const [action, setAction] = useState<"reverse" | "approve" | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const k = kinds[e.kind];
  const commit = () => {
    setError("");
    try {
      if (!manager) throw new Error("Action réservée au responsable.");
      if (action === "reverse")
        save(reverse(l, e, note, now, agent), "Contre-écriture enregistrée.");
      else {
        if (note.trim().length < 3) throw new Error("Indiquez le motif de la validation.");
        if (activeClosure(l, e.date)) throw new Error("Cette journée est clôturée.");
        const negative = outOfFunds(l, e.moves);
        if (negative) throw new Error(`Solde insuffisant : ${accountName(l, negative)}.`);
        save(
          audit(
            {
              ...l,
              entries: l.entries.map((x) => (x.id === e.id ? { ...x, status: "manual" } : x)),
            },
            "Validation manuelle",
            `${e.ref || e.id} · ${note}`,
            agent,
            now,
          ),
          "Opération validée.",
        );
      }
      close();
    } catch (err) {
      setError((err as Error).message);
    }
  };
  return (
    <View style={{ gap: 13 }}>
      <Card style={{ padding: 15, backgroundColor: "#F8FAFE", gap: 8 }}>
        <Row>
          <IconBox name={k.icon} color={k.color} bg={k.bg} />
          <View style={{ flex: 1 }}>
            <T weight={4}>{k.title}</T>
            <T size={11} color={C.muted}>
              {e.ref || "Sans référence"}
            </T>
          </View>
          <StatusTag status={e.status} />
        </Row>
        <T size={28} weight={4}>
          {ar(e.amount)}
        </T>
        <T size={12} color={C.muted}>
          {dateLabel(e.date)} · {clock(e.date)}
        </T>
      </Card>
      {[
        ["Compte", accountName(l, e.account)],
        ...(e.target ? [["Destination", accountName(l, e.target)]] : []),
        ["Agent", e.agent],
        ["Commission", ar(e.commission)],
        ["Frais opérateur", ar(e.fee)],
        ...(e.client ? [["Client", e.client]] : []),
        ...(e.category ? [["Catégorie", e.category]] : []),
        ...(e.note ? [["Note", e.note]] : []),
      ].map(([label, val]) => (
        <Row
          key={label}
          style={{
            justifyContent: "space-between",
            borderBottomWidth: 1,
            borderColor: C.border,
            paddingBottom: 7,
          }}
        >
          <T size={12} color={C.muted}>
            {label}
          </T>
          <T size={12} weight={4} style={{ flexShrink: 1, textAlign: "right" }}>
            {val}
          </T>
        </Row>
      ))}
      {e.receipt && <Btn title="Ouvrir ou partager le justificatif" icon="document-outline" variant="secondary" onPress={() => { if (e.receipt) void viewReceipt(e.receipt).catch((err: Error) => setError(err.message)); }} />}
      {!!error && !action && <AlertLine message={error} />}
      {e.linked && (
        <T size={11} color={C.muted}>
          Source liée : {e.linked}
        </T>
      )}
      {manager && !action && (
        <>
          {(e.status === "pending" || e.status === "review") && (
            <Btn
              title="Valider manuellement"
              icon="checkmark-circle-outline"
              onPress={() => setAction("approve")}
            />
          )}
          {(e.status === "confirmed" || e.status === "manual") && e.kind !== "reversal" && (
            <Btn
              title="Créer une contre-écriture"
              icon="return-up-back"
              variant="danger"
              onPress={() => setAction("reverse")}
            />
          )}
        </>
      )}
      {action && (
        <>
          <AlertLine
            message={
              action === "reverse"
                ? "Le mouvement opposé sera ajouté au registre. L’original sera conservé."
                : "Vérifiez le mouvement auprès de l’opérateur avant de valider."
            }
          />
          <Field label="Motif obligatoire" value={note} onChangeText={setNote} maxLength={160} />
          {!!error && <AlertLine message={error} />}
          <Btn
            title={
              action === "reverse" ? "Confirmer la contre-écriture" : "Confirmer la validation"
            }
            onPress={commit}
          />
          <Btn title="Annuler" variant="quiet" onPress={() => setAction(null)} />
        </>
      )}
    </View>
  );
}
