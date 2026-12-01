export const CASH = "cash";
export const kinds = {
  deposit: { title: "Dépôt", icon: "arrow-down", color: "#08775E", bg: "#E8F7F0" },
  withdrawal: { title: "Retrait", icon: "arrow-up", color: "#2359AE", bg: "#EAF1FE" },
  transfer: { title: "Transfert", icon: "swap-horizontal", color: "#6950A0", bg: "#F2EDFC" },
  expense: { title: "Dépense", icon: "receipt-outline", color: "#AD5A27", bg: "#FFF1E5" },
  eCredit: { title: "Transfert entrant", icon: "enter-outline", color: "#08775E", bg: "#E8F7F0" },
  eDebit: { title: "Transfert sortant", icon: "exit-outline", color: "#2359AE", bg: "#EAF1FE" },
  cashIn: { title: "Apport en caisse", icon: "add", color: "#08775E", bg: "#E8F7F0" },
  cashOut: { title: "Sortie de caisse", icon: "remove", color: "#AD5A27", bg: "#FFF1E5" },
  reversal: { title: "Contre-écriture", icon: "return-up-back", color: "#A43F4F", bg: "#FBEFF1" },
} as const;
export type Kind = keyof typeof kinds;
export type Status = "confirmed" | "pending" | "review" | "manual" | "reversed";
export const statuses: Record<Status, [string, string, string]> = {
  confirmed: ["Confirmée", "#08775E", "#E7F6EF"],
  pending: ["En attente", "#8D5814", "#FFF3DD"],
  review: ["À vérifier", "#AC4C28", "#FCEEE7"],
  manual: ["Validée", "#2359AE", "#EAF1FE"],
  reversed: ["Annulée", "#A43F4F", "#FBEFF1"],
};
export const providers = [
  { id: "mvola", name: "MVola", mark: "M", color: "#138653", pale: "#EAF8F0" },
  { id: "orange", name: "Orange Money", mark: "O", color: "#C86409", pale: "#FFF2E6" },
  { id: "airtel", name: "Airtel Money", mark: "A", color: "#CA3855", pale: "#FDECF0" },
  { id: "2toi", name: "2Toi", mark: "2", color: "#6650A6", pale: "#F1EDFA" },
  { id: "speed", name: "Speed", mark: "S", color: "#285DAC", pale: "#EAF1FE" },
];
export type Account = {
  id: string;
  provider: string;
  name: string;
  sim: string;
  subscription?: number;
  active?: boolean;
  mask: string;
  opening: number;
  observed?: number;
  reported?: number;
  threshold: number;
  auto: boolean;
};
export type Entry = {
  id: string;
  kind: Kind;
  account: string;
  target?: string;
  amount: number;
  commission: number;
  fee: number;
  note: string;
  client?: string;
  ref: string;
  date: string;
  status: Status;
  moves: Record<string, number>;
  agent: string;
  linked?: string;
  category?: string;
  receipt?: { file: string; mime: string };
  authorId?: string;
  originalKind?: Kind;
};
export type Message = {
  id: string;
  sender: string;
  originalSender?: string;
  source?: "android";
  subscription?: number;
  account?: string;
  body: string;
  date: string;
  state: "pending" | "linked" | "ignored" | "duplicate";
  reason: string;
  ref?: string;
  amount?: number;
  direction?: "IN" | "OUT";
  rule?: string;
  operatorFee?: number;
  entry?: string;
};
export type Rate = {
  provider: string;
  kind: "deposit" | "withdrawal";
  min: number;
  max: number;
  bps: number;
};
export type Closure = {
  id: string;
  day: string;
  date: string;
  counted: Record<string, number>;
  expected: Record<string, number>;
  note: string;
  reopened?: boolean;
};
export type Audit = { id: string; date: string; label: string; detail: string; agent: string };
export type Ledger = {
  accounts: Account[];
  entries: Entry[];
  messages: Message[];
  closures: Closure[];
  audit: Audit[];
  cashOpening: number;
  rates: Rate[];
  point: string;
  zone: string;
  phone: string;
  cashThreshold: number;
  expenseThreshold: number;
  alerts: boolean;
  smsSources?: { provider: string; sender: string }[];
  capturesSms?: boolean;
  categories?: string[];
  autoSync?: boolean;
  matchMinutes?: number;
  smsAuto?: Record<string, Partial<Record<Rate["kind"], boolean>>>;
};
export const num = (n: number) =>
  new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 })
    .format(n)
    .replace(/[\u00a0\u202f]/g, "\u00a0");
export const ar = (n: number) => `${num(n)} Ar`;
export const dayKey = (s: string) => {
  const d = new Date(s);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
export const DEMO_NOW = "2026-11-30T15:00:00";
export const moment = (demo: boolean) => (demo ? DEMO_NOW : new Date().toISOString());
export const dateLabel = (s: string) =>
  new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" }).format(
    new Date(s),
  );
export const clock = (s: string) =>
  new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" }).format(new Date(s));
export const providerOf = (p: string) => providers.find((x) => x.id === p) ?? providers[0]!;
export const uid = () =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
export const money = (s: string) => {
  const t = s.replace(/\s/g, "");
  return /^\d{1,11}$/.test(t) ? Number(t) : NaN;
};
export const isPosted = (e: Entry) => ["manual", "confirmed", "reversed"].includes(e.status);
export const balance = (l: Ledger, id: string) =>
  l.entries
    .filter(isPosted)
    .reduce(
      (n, e) => n + (e.moves[id] ?? 0),
      id === CASH ? l.cashOpening : (l.accounts.find((a) => a.id === id)?.opening ?? 0),
    );
export const activeClosure = (l: Ledger, date: string) =>
  l.closures.find((c) => c.day === dayKey(date) && !c.reopened);
export const defaultRates: Rate[] = [];
export const empty = (): Ledger => ({
  accounts: [],
  entries: [],
  messages: [],
  closures: [],
  audit: [],
  cashOpening: 0,
  rates: [],
  point: "Mon Cash Point",
  zone: "Madagascar",
  phone: "",
  cashThreshold: 100000,
  expenseThreshold: 50000,
  alerts: true,
});
export const rateFor = (l: Ledger, account: string, kind: Kind, amount: number) =>
  l.rates.find(
    (r) =>
      r.provider === l.accounts.find((a) => a.id === account)?.provider &&
      r.kind === kind &&
      amount >= r.min &&
      amount <= r.max,
  );
export function movesFor(
  kind: Kind,
  account: string,
  target: string,
  n: number,
  commission: number,
  fee: number,
) {
  switch (kind) {
    case "deposit":
      return { [CASH]: n + commission, [account]: -n - fee };
    case "withdrawal":
      return { [CASH]: -n + commission, [account]: n - fee };
    case "transfer":
      return { [account]: -n - fee, [target]: n };
    case "expense":
      return { [account]: -n - fee };
    case "eCredit":
      return { [account]: n - fee };
    case "eDebit":
      return { [account]: -n - fee };
    case "cashIn":
      return { [CASH]: n };
    case "cashOut":
      return { [CASH]: -n };
    default:
      return {};
  }
}
export const audit = (
  l: Ledger,
  label: string,
  detail: string,
  agent: string,
  date: string,
): Ledger => ({ ...l, audit: [{ id: uid(), date, label, detail, agent }, ...l.audit] });
export const accountName = (l: Ledger, id?: string) =>
  id === CASH
    ? "Caisse espèces"
    : (l.accounts.find((a) => a.id === id)?.name ?? "Compte non déterminé");
export const outOfFunds = (l: Ledger, m: Record<string, number>) =>
  Object.entries(m).find(([id, n]) => n < 0 && balance(l, id) + n < 0)?.[0];
export function reverse(l: Ledger, e: Entry, note: string, date: string, agent: string) {
  if (
    !["confirmed", "manual"].includes(e.status) ||
    e.kind === "reversal" ||
    activeClosure(l, date) ||
    note.trim().length < 3
  )
    throw new Error("Contre-écriture indisponible ou motif incomplet.");
  const moves = Object.fromEntries(Object.entries(e.moves).map(([id, n]) => [id, -n]));
  const neg = outOfFunds(l, moves);
  if (neg) throw new Error(`Solde insuffisant : ${accountName(l, neg)}.`);
  const item: Entry = {
    ...e,
    id: uid(),
    kind: "reversal",
    note: note.trim(),
    date,
    agent,
    status: "manual",
    ref: `ANN-${e.ref || e.id.slice(0, 8)}`,
    linked: e.id,
    moves,
    originalKind: e.kind,
    client: undefined,
  };
  return audit(
    {
      ...l,
      entries: [
        item,
        ...l.entries.map((t) => (t.id === e.id ? { ...t, status: "reversed" as const } : t)),
      ],
    },
    "Contre-écriture",
    `${item.ref} · ${note}`,
    agent,
    date,
  );
}
export function summarize(entries: Entry[]) {
  const groups = {
    deposit: 0,
    withdrawal: 0,
    fees: 0,
    commission: 0,
    expense: 0,
    posted: 0,
    depositCount: 0,
    withdrawalCount: 0,
  };
  for (const e of entries.filter(isPosted)) {
    if (e.kind === "deposit") {
      groups.deposit += e.amount;
      groups.depositCount++;
    }
    if (e.kind === "withdrawal") {
      groups.withdrawal += e.amount;
      groups.withdrawalCount++;
    }
    if (e.kind === "expense") groups.expense += e.amount;
    const sign = e.kind === "reversal" ? -1 : 1;
    groups.fees += sign * e.fee;
    groups.commission += sign * e.commission;
    groups.posted++;
  }
  for (const e of entries.filter((x) => x.kind === "reversal")) {
    const kind = e.originalKind ?? entries.find((x) => x.id === e.linked)?.kind;
    if (kind === "deposit") groups.deposit -= e.amount;
    if (kind === "withdrawal") groups.withdrawal -= e.amount;
    if (kind === "expense") groups.expense -= e.amount;
  }
  return groups;
}
export function smsCandidates(l: Ledger, m: Message) {
  if (!m.account || !m.direction || !m.amount) return [];
  return l.entries.filter(
    (e) =>
      e.account === m.account &&
      (e.status === "pending" || e.status === "review") &&
      (m.direction === "IN" ? ["withdrawal", "eCredit"] : ["deposit", "eDebit"]).includes(e.kind) &&
      e.amount === m.amount &&
      (m.operatorFee === undefined || e.fee === m.operatorFee) &&
      (!e.ref || !m.ref || e.ref.toUpperCase() === m.ref) &&
      Math.abs(+new Date(m.date) - +new Date(e.date)) < (l.matchMinutes ?? 120) * 60 * 1000,
  );
}
export function linkMessage(
  l: Ledger,
  m: Message,
  e: Entry,
  agent: string,
  date: string,
  automatic = false,
  justification = "",
) {
  if (
    m.state !== "pending" ||
    !l.messages.some((x) => x.id === m.id && x.state === "pending") ||
    (m.source === "android" && !automatic && justification.trim().length < 3) ||
    !smsCandidates(l, m).some((x) => x.id === e.id) ||
    activeClosure(l, e.date)
  )
    throw new Error("Ce rapprochement n’est pas autorisé.");
  const neg = outOfFunds(l, e.moves);
  if (neg) throw new Error(`Solde insuffisant : ${accountName(l, neg)}.`);
  return audit(
    {
      ...l,
      entries: l.entries.map((x) =>
        x.id === e.id ? { ...x, status: "confirmed", ref: x.ref || m.ref || "", linked: m.id } : x,
      ),
      messages: l.messages.map((x) =>
        x.id === m.id
          ? {
              ...x,
              state: "linked",
              entry: e.id,
              reason: automatic ? "Rapprochement automatique" : "Rapprochement manuel",
            }
          : x,
      ),
    },
    "Rapprochement SMS",
    `${m.ref || m.id}${justification.trim() ? ` · ${justification.trim()}` : ""}`,
    agent,
    date,
  );
}
// Strict fixture grammar only. Never used as an operator format in live mode.
export function demoSms(l: Ledger, sender: string, body: string, date: string, agent: string) {
  const rule = /^DEMO (MVOLA|ORANGE|AIRTEL) (IN|OUT) (\d{1,11}) MGA REF ([A-Z0-9-]{3,32})$/;
  const normalized = body.trim().replace(/\s+/g, " ").toUpperCase();
  const hit = rule.exec(normalized);
  const account = l.accounts.find((a) => a.provider === sender);
  const ok = hit && account && hit[1] === sender.toUpperCase();
  const duplicate = l.messages.some(
    (x) =>
      x.sender === sender &&
      (x.body.trim().replace(/\s+/g, " ").toUpperCase() === normalized || (ok && x.ref === hit[4])),
  );
  const m: Message = {
    id: uid(),
    sender,
    account: account?.id,
    body,
    date,
    state: duplicate ? "duplicate" : "pending",
    reason: duplicate
      ? "Référence ou message déjà reçu"
      : ok
        ? "Confirmation de test détectée"
        : "Format non reconnu",
    ...(ok
      ? {
          direction: hit[2] as "IN" | "OUT",
          amount: Number(hit[3]),
          ref: hit[4],
          rule: "fixture-1",
        }
      : {}),
  };
  const next = audit({ ...l, messages: [m, ...l.messages] }, "Test SMS", m.reason, agent, date);
  const candidates = smsCandidates(next, m);
  const candidate = candidates[0];
  if (
    !duplicate &&
    ok &&
    candidate &&
    candidates.length === 1 &&
    account.auto &&
    m.ref &&
    candidate.ref.toUpperCase() === m.ref &&
    !activeClosure(next, candidate.date) &&
    !outOfFunds(next, candidate.moves)
  )
    return linkMessage(next, m, candidate, agent, date, true);
  return next;
}
export function fixture(): Ledger {
  const l = empty();
  l.point = "Cash Point Analakely";
  l.zone = "Antananarivo";
  l.phone = "034 00 000 00";
  l.cashOpening = 1270400;
  l.accounts = [
    {
      id: "mv-1",
      provider: "mvola",
      name: "MVola",
      sim: "SIM 1",
      mask: "034 •• •• 12",
      opening: 513000,
      reported: 465000,
      observed: 465000,
      threshold: 75000,
      auto: true,
    },
    {
      id: "or-1",
      provider: "orange",
      name: "Orange Money",
      sim: "SIM 2",
      mask: "032 •• •• 48",
      opening: 245000,
      reported: 320000,
      threshold: 75000,
      auto: true,
    },
    {
      id: "ai-1",
      provider: "airtel",
      name: "Airtel Money",
      sim: "Non déterminée",
      mask: "033 •• •• 72",
      opening: 185000,
      threshold: 50000,
      auto: false,
    },
  ];
  l.rates = providers
    .slice(0, 3)
    .flatMap((p) =>
      ["deposit", "withdrawal"].map((kind) => ({
        provider: p.id,
        kind: kind as Rate["kind"],
        min: 0,
        max: 99999999,
        bps: 200,
      })),
    );
  const row = (
    kind: Kind,
    account: string,
    amount: number,
    commission: number,
    t: string,
    ref: string,
    status: Status = "confirmed",
    note = "",
  ): Entry => ({
    id: ref,
    kind,
    account,
    amount,
    commission,
    fee: 0,
    date: `2026-11-30T${t}:00`,
    status,
    ref,
    note,
    agent: "Tiavina Onja",
    moves: movesFor(kind, account, "", amount, commission, 0),
  });
  l.entries = [
    row("deposit", "mv-1", 50000, 1000, "14:32", "MV-68721"),
    row("withdrawal", "or-1", 75000, 1500, "14:18", "OM-38496"),
    row("deposit", "ai-1", 25000, 500, "13:51", "AM-24712", "pending"),
    row("expense", CASH, 2900, 0, "13:12", "DP-102", "manual", "Fournitures"),
    row("deposit", "mv-1", 100000, 2000, "11:48", "MV-68702"),
    row("withdrawal", "mv-1", 102000, 0, "10:20", "MV-68654"),
  ];
  const history = [
    [75, 48],
    [66, 118],
    [55, 42],
    [99, 112],
    [90, 61],
    [145, 103],
  ];
  history.forEach(([d, w], i) => {
    for (const [k, a] of [
      ["deposit", d],
      ["withdrawal", w],
    ] as const) {
      const x = row(k, "mv-1", a! * 1000, a! * 20, "11:00", `MV-H${i}${k}`);
      x.date = `2026-11-${24 + i}T11:00:00`;
      l.entries.push(x);
    }
  });
  l.cashOpening += l.entries
    .filter((e) => dayKey(e.date) < "2026-11-30")
    .reduce((n, e) => n - (e.moves[CASH] ?? 0), 0);
  l.accounts[0]!.opening += l.entries
    .filter((e) => dayKey(e.date) < "2026-11-30")
    .reduce((n, e) => n - (e.moves["mv-1"] ?? 0), 0);
  l.messages = [
    {
      id: "sms-1",
      sender: "airtel",
      account: "ai-1",
      body: "DEMO AIRTEL OUT 25000 MGA REF AM-24712",
      date: "2026-11-30T13:53:00",
      state: "pending",
      reason: "Confirmation à rapprocher",
      ref: "AM-24712",
      amount: 25000,
      direction: "OUT",
      rule: "fixture-1",
    },
    {
      id: "sms-2",
      sender: "mvola",
      body: "Exemple de message incomplet",
      date: "2026-11-30T12:06:00",
      state: "pending",
      reason: "Format non reconnu",
    },
  ];
  l.audit = [
    {
      id: "demo-audit",
      date: "2026-11-30T08:00:00",
      label: "Ouverture de journée",
      detail: "Jeu de données fictif",
      agent: "Tiavina Onja",
    },
  ];
  return l;
}

export function verifyNativeSms(l: Ledger, m: Message, entryId: string, reason: string, agent: string, date: string) {
  const e = l.entries.find((x) => x.id === entryId);
  const account = l.accounts.find((x) => x.id === e?.account);
  if (m.source !== "android" || m.rule || m.state !== "pending" || !l.messages.some((x) => x.id === m.id && x.state === "pending") || !e || !account || account.provider !== m.sender ||
      (m.account && m.account !== e.account) || !["deposit", "withdrawal", "eCredit", "eDebit"].includes(e.kind) ||
      !["pending", "review"].includes(e.status) || activeClosure(l, e.date) ||
      reason.trim().length < 3 || Math.abs(+new Date(e.date) - +new Date(m.date)) >= (l.matchMinutes ?? 120) * 60 * 1000 || outOfFunds(l, e.moves))
    throw new Error("SMS et opération incompatibles, ou solde insuffisant.");
  return audit({ ...l, entries: l.entries.map((x) => x.id === e.id ? {...x, status: "confirmed", linked: m.id} : x),
    messages: l.messages.map((x) => x.id === m.id ? {...x, account: e.account, state: "linked", entry: e.id, reason: "Confirmation vérifiée manuellement"} : x),
  }, "Vérification manuelle du SMS Android", reason.trim(), agent, date);
}
