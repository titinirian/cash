import React, { useState } from "react";
import { View, Pressable } from "react-native";
import {
  C,
  T,
  Row,
  Card,
  IconBox,
  I,
  TextLink,
  Section,
  PageTitle,
  Topography,
  Spark,
  EntryRow,
  Empty,
  Chips,
  Field,
  Btn,
  type IconName,
} from "./ui";
import {
  CASH,
  ar,
  num,
  providerOf,
  kinds,
  balance,
  summarize,
  dayKey,
  dateLabel,
  activeClosure,
  type Ledger,
  type Kind,
  type Entry,
} from "./ledger";
export type Page =
  | "home"
  | "operations"
  | "accounts"
  | "sms"
  | "reports"
  | "supervision"
  | "settings"
  | "closure"
  | "audit"
  | "network"
  | "alerts";
export type Open = (
  s:
    | { type: "new"; kind?: Kind }
    | { type: "entry"; entry: Entry }
    | { type: "account"; id: string }
    | { type: "tariffs" }
    | { type: "login" },
) => void;
export const periods = [
  { id: "today", label: "Aujourd’hui" },
  { id: "yesterday", label: "Hier" },
  { id: "week", label: "7 derniers jours" },
  { id: "month", label: "Ce mois" },
  { id: "custom", label: "Période personnalisée" },
];
const subtract = (s: string, n: number) => {
  const d = new Date(s);
  d.setDate(d.getDate() - n);
  return dayKey(d.toISOString());
};
const timeBounds = (id: string, now: string, from?: string, to?: string): [string, string] => {
  const current = dayKey(now);
  switch (id) {
    case "yesterday":
      return [subtract(now, 1), subtract(now, 1)];
    case "week":
      return [subtract(now, 6), current];
    case "month":
      return [current.slice(0, 7) + "-01", current];
    case "custom":
      return [from || current, to || current];
    default:
      return [current, current];
  }
};
export const byPeriod = (entries: Entry[], id: string, now: string, from?: string, to?: string) => {
  const [a, b] = timeBounds(id, now, from, to);
  return entries.filter((e) => {
    const day = dayKey(e.date);
    return day >= a && day <= b;
  });
};
export const trend = (l: Ledger, now: string) =>
  Array.from({ length: 7 }, (_, i) => {
    const d = subtract(now, 6 - i);
    const stats = summarize(l.entries.filter((e) => dayKey(e.date) === d));
    return {
      label: new Intl.DateTimeFormat("fr-FR", { weekday: "short" })
        .format(new Date(d + "T12:00:00"))
        .slice(0, 3),
      value: stats.deposit + stats.withdrawal,
    };
  });
const opKinds = ["deposit", "withdrawal", "transfer", "expense"] as const;
function QuickActions({ open }: { open: Open }) {
  return (
    <View>
      <Section title="Actions rapides" />
      {[opKinds.slice(0, 2), opKinds.slice(2)].map((group, index) => (
        <Row key={index} gap={9} style={{ alignItems: "stretch", marginTop: index ? 8 : 0 }}>
          {group.map((kind) => {
            const t = kinds[kind];
            const main = index === 0;
            return (
              <Pressable
                key={kind}
                onPress={() => open({ type: "new", kind })}
                accessibilityRole="button"
                accessibilityLabel={t.title}
                style={({ pressed }) => [{ flex: 1, minWidth: 0 }, pressed && { opacity: 0.7 }]}
              >
                <Card style={{ paddingHorizontal: 10, paddingVertical: main ? 11 : 6, flex: 1, backgroundColor: kind === "deposit" ? "#FFF4D9" : C.white, borderColor: kind === "deposit" ? "#F3D58B" : C.border }}>
                  <Row gap={8}>
                    <IconBox name={t.icon} color={t.color} bg={t.bg} size={main ? 34 : 30} />
                    <T size={main ? 15 : 12} weight={4} style={{ flex: 1 }}>{t.title}</T>
                    {main && <I name="chevron-forward" size={13} color={C.muted} />}
                  </Row>
                </Card>
              </Pressable>
            );
          })}
        </Row>
      ))}
    </View>
  );
}
function CashCard({
  l,
  go,
  now,
  hide,
  setHide,
}: {
  l: Ledger;
  go: (p: Page) => void;
  now: string;
  hide: boolean;
  setHide: (v: boolean) => void;
}) {
  const b = balance(l, CASH);
  const closed = !!activeClosure(l, now);
  const amountText = num(b);
  return (
    <View
      style={{
        minHeight: 183,
        backgroundColor: C.blue,
        borderRadius: 19,
        overflow: "hidden",
        paddingHorizontal: 21,
        paddingVertical: 17,
      }}
    >
      <Topography />
      <Row style={{ justifyContent: "space-between" }}>
        <Row gap={9}>
          <IconBox name="wallet-outline" bg="#FFFFFF1C" color="#F2F7FF" size={34} />
          <View>
            <T size={13} color="#F4F8FF" weight={4}>Caisse espèces</T>
            <T size={10} color="#C7D9F1">Solde théorique</T>
          </View>
        </Row>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={hide ? "Afficher le solde" : "Masquer le solde"}
          onPress={() => setHide(!hide)}
          style={{
            height: 44,
            width: 44,
            borderRadius: 9,
            borderColor: "#FFFFFF30",
            borderWidth: 1,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <I name={hide ? "eye-off-outline" : "eye-outline"} size={17} color="#DCEAFF" />
        </Pressable>
      </Row>
      <Row gap={7} style={{ marginTop: 5, alignItems: "baseline", flexWrap: "wrap" }}>
        <T
          size={amountText.length > 11 && !hide ? 34 : 43}
          weight={4}
          color="white"
          style={{ letterSpacing: -1.5, fontVariant: ["tabular-nums"] }}
        >
          {hide ? "••••••" : amountText}
        </T>
        <T color="#D8E6FA" size={16} weight={3}>
          Ar
        </T>
      </Row>
      <Row
        style={{
          justifyContent: "space-between",
          marginTop: 10,
          borderTopWidth: 1,
          borderColor: "#FFFFFF25",
          paddingTop: 3,
          flexWrap: "wrap",
        }}
      >
        <Row gap={6}>
          <View
            style={{
              width: 6,
              height: 6,
              borderRadius: 6,
              backgroundColor: closed ? "#BFCDE0" : "#78DFB9",
            }}
          />
          <T size={11} weight={3} color="#D9E8FD">
            {closed ? "Journée clôturée" : "Journée ouverte"}
          </T>
        </Row>
        <Pressable accessibilityRole="button" onPress={() => go("closure")} style={{ minHeight: 44, justifyContent: "center" }}>
          <Row gap={7}>
            <T color="white" size={11} weight={4}>
              Voir la caisse
            </T>
            <I name="arrow-forward" size={13} color="white" />
          </Row>
        </Pressable>
      </Row>
    </View>
  );
}
function AccountTiles({
  l,
  go,
  open,
  hide,
  mobile,
}: {
  l: Ledger;
  go: (p: Page) => void;
  open: Open;
  hide: boolean;
  mobile: boolean;
}) {
  return (
    <View>
      <Section
        title="Comptes opérateurs"
        action={<TextLink title="Voir tout" onPress={() => go("accounts")} />}
      />
      {l.accounts.length ? (
        <View style={{ gap: 8, flexDirection: mobile ? "column" : "row" }}>
          {l.accounts.slice(0, 3).map((a) => {
            const p = providerOf(a.provider);
            const amount = hide ? "•••• Ar" : ar(balance(l, a.id));
            return (
              <Pressable
                key={a.id}
                accessibilityRole="button"
                onPress={() => open({ type: "account", id: a.id })}
                style={({ pressed }) => [{ flex: mobile ? undefined : 1, minWidth: 0 }, pressed && { opacity: 0.7 }]}
              >
                <Card style={{ padding: 11, gap: 8, flex: 1, flexDirection: mobile ? "row" : "column", alignItems: mobile ? "center" : "stretch" }}>
                  <Row gap={8} style={mobile ? { flex: 1, minWidth: 0 } : undefined}>
                    <View style={{ width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: p.pale }}>
                      <T color={p.color} size={14} weight={4}>{p.mark}</T>
                    </View>
                    <View style={{ flex: 1 }}>
                      <T size={13} weight={4}>{a.name}</T>
                      <T size={10} color={C.muted}>{a.active === false ? "Désactivé" : a.sim === "Non déterminée" ? "SIM inconnue" : a.sim}</T>
                    </View>
                  </Row>
                  <T size={mobile ? 15 : 19} weight={4} style={{ flexShrink: 1, textAlign: mobile ? "right" : "left", letterSpacing: -0.3, fontVariant: ["tabular-nums"] }}>
                    {amount}
                  </T>
                  {mobile && <I name="chevron-forward" size={13} color={C.faint} />}
                </Card>
              </Pressable>
            );
          })}
        </View>
      ) : (
        <Card>
          <Empty
            title="Aucun compte configuré"
            body="Ajoutez un compte opérateur pour enregistrer vos opérations."
            icon="layers-outline"
          />
        </Card>
      )}
    </View>
  );
}
function WatchCard({ l, now, go }: { l: Ledger; now: string; go: (p: Page) => void }) {
  const checks = l.messages.filter((m) => m.state === "pending").length;
  const closed = !!activeClosure(l, now);
  const low = l.alerts ? Number(balance(l, CASH) < l.cashThreshold) +
    l.accounts.filter((a) => a.active !== false && balance(l, a.id) < a.threshold).length : 0;
  const items: { title: string; detail: string; icon: IconName; page: Page; warn: boolean }[] = [
    { title: checks ? `${checks} SMS à vérifier` : "Aucun SMS à vérifier", detail: "Rapprochement opérateur", icon: "chatbox-ellipses-outline", page: "sms", warn: checks > 0 },
    ...(low ? [{ title: `${low} ${low === 1 ? "solde sous le seuil" : "soldes sous le seuil"}`, detail: "Vérifier la trésorerie", icon: "wallet-outline" as const, page: "accounts" as const, warn: true }] : []),
    { title: "Clôture du jour", detail: closed ? "Journée clôturée" : "Comptage à effectuer", icon: "lock-closed-outline", page: "closure", warn: false },
  ];
  return (
    <Card style={{ paddingHorizontal: 12, paddingBottom: 9, paddingTop: 4, gap: 5 }}>
      <Row style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
        <T size={17} weight={4} style={{ letterSpacing: -0.45 }}>À surveiller</T>
        <TextLink title="Toutes les alertes" onPress={() => go("alerts")} />
      </Row>
      {items.map(({ title, detail, icon, page, warn }) => (
        <Pressable key={page} accessibilityRole="button" onPress={() => go(page)} style={({ pressed }) => ({ padding: 7, minHeight: 48, backgroundColor: warn ? "#FFF7E9" : "#F7F9FC", borderRadius: 10, opacity: pressed ? 0.7 : 1 })}>
          <Row gap={8}>
            <IconBox name={icon} bg={warn ? "#FFEDCA" : "#EAF1FC"} color={warn ? "#8D5814" : C.blue} size={33} />
            <View style={{ flex: 1 }}>
              <T size={12} weight={4}>{title}</T>
              <T size={11} color={C.muted}>{detail}</T>
            </View>
            <I name="chevron-forward" size={14} color={warn ? "#8D5814" : C.muted} />
          </Row>
        </Pressable>
      ))}
    </Card>
  );
}
export function Dashboard({
  l,
  go,
  open,
  now,
  mobile,
  wide,
  agent,
  visibleEntries,
}: {
  l: Ledger;
  go: (p: Page) => void;
  open: Open;
  now: string;
  mobile: boolean;
  wide: boolean;
  agent: string;
  visibleEntries: Entry[];
}) {
  const [period, setPeriod] = useState("today");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [filter, toggleFilter] = useState(false);
  const [hide, setHide] = useState(false);
  const entries = byPeriod(l.entries, period, now, from, to);
  const visiblePeriod = byPeriod(visibleEntries, period, now, from, to);
  const s = summarize(entries);
  const t = trend(l, now);
  const size = mobile ? 19 : 22;
  const dateAction = (
    <Btn
      title={periods.find((p) => p.id === period)?.label || "Période"}
      icon="calendar-outline"
      variant="secondary"
      onPress={() => toggleFilter(!filter)}
    />
  );
  return (
    <View style={{ gap: mobile ? 15 : 20 }}>
      {mobile ? (
        <View style={{ gap: 6 }}>
          <Row style={{ justifyContent: "space-between" }}>
            <View style={{ flex: 1 }}>
              <T size={9} weight={4} color="#4B6285" style={{ letterSpacing: 1.45 }}>
                VUE D’ENSEMBLE
              </T>
              <T size={11} color={C.muted}>
                {dateLabel(now)}
              </T>
            </View>
            {dateAction}
          </Row>
          <T size={29} weight={4} style={{ letterSpacing: -1.1 }}>
            Bonjour, {agent.split(" ")[0]}
          </T>
          <T size={12} color={C.muted}>
            Voici ce qui se passe dans votre Cash Point.
          </T>
        </View>
      ) : (
        <PageTitle
          eyebrow="VUE D’ENSEMBLE"
          title={`Bonjour, ${agent.split(" ")[0]}`}
          subtitle="Voici ce qui se passe dans votre Cash Point."
          action={dateAction}
        />
      )}
      {filter && (
        <Card style={{ padding: 12, gap: 12 }}>
          <Chips
            items={periods}
            value={period}
            onChange={(x) => {
              setPeriod(x);
              if (x !== "custom") toggleFilter(false);
            }}
          />
          {period === "custom" && (
            <Row style={{ flexWrap: "wrap" }}>
              <Field label="Du (AAAA-MM-JJ)" value={from} onChangeText={setFrom} />
              <Field label="Au (AAAA-MM-JJ)" value={to} onChangeText={setTo} />
            </Row>
          )}
        </Card>
      )}
      <View
        style={{
          flexDirection: wide ? "row" : "column",
          gap: 16,
          alignItems: wide ? "flex-start" : "stretch",
        }}
      >
        <View style={{ flex: wide ? 1 : undefined, minWidth: 0, gap: mobile ? 13 : 17 }}>
          <CashCard {...{ l, go, now, hide, setHide }} />
          <QuickActions open={open} />
          {!wide && <WatchCard {...{ l, now, go }} />}
          <AccountTiles {...{ l, go, open, hide, mobile }} />
          <View>
            <Section
              title="Dernières opérations"
              action={<TextLink title="Tout voir" onPress={() => go("operations")} />}
            />
            <Card>
              {!mobile && (
                <Row
                  style={{
                    paddingVertical: 9,
                    paddingHorizontal: 17,
                    backgroundColor: "#F9FAFD",
                    borderBottomWidth: 1,
                    borderColor: C.border,
                  }}
                >
                  <T size={10} weight={4} color={C.faint} style={{ flex: 1.2 }}>
                    OPÉRATION
                  </T>
                  <T size={10} weight={4} color={C.faint} style={{ flex: 0.9 }}>
                    COMPTE
                  </T>
                  <T size={10} weight={4} color={C.faint} style={{ flex: 0.9 }}>
                    STATUT
                  </T>
                  <T
                    size={10}
                    weight={4}
                    color={C.faint}
                    style={{ flex: 0.82, textAlign: "right" }}
                  >
                    MONTANT
                  </T>
                </Row>
              )}
              {visiblePeriod.length ? (
                visiblePeriod
                  .slice(0, 4)
                  .map((e, i, a) => (
                    <EntryRow
                      key={e.id}
                      item={e}
                      l={l}
                      mobile={mobile}
                      last={i === a.length - 1}
                      onPress={() => open({ type: "entry", entry: e })}
                    />
                  ))
              ) : (
                <Empty
                  title="Aucune opération"
                  body="Les opérations de cette période apparaîtront ici."
                />
              )}
            </Card>
          </View>
        </View>
        <View style={{ width: wide ? 300 : undefined, gap: 14 }}>
          {wide && <WatchCard {...{ l, now, go }} />}
          <Card style={{ padding: 15, gap: 12 }}>
            <Row style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
              <View>
                <T size={10} weight={4} color={C.faint} style={{ letterSpacing: 1.25 }}>
                  ACTIVITÉ
                </T>
                <T size={16} weight={4} style={{ letterSpacing: -0.4 }}>
                  Volume d’opérations
                </T>
              </View>
              <IconBox name="analytics-outline" size={33} color="#3268CA" />
            </Row>
            <View>
              <T size={size} weight={4} style={{ letterSpacing: -0.5 }}>
                {ar(s.deposit + s.withdrawal)}
              </T>
              <T size={10} color={C.muted}>
                Dépôts et retraits · {periods.find((x) => x.id === period)?.label.toLowerCase()}
              </T>
            </View>
            <Spark values={t.map((a) => a.value)} />
            <Row gap={0} style={{ justifyContent: "space-between", paddingHorizontal: 3 }}>
              {t.map((d, i) => (
                <T size={10} key={i} color={C.faint}>
                  {d.label}
                </T>
              ))}
            </Row>
            <View style={{ height: 1, backgroundColor: C.border }} />
            <Row style={{ justifyContent: "space-between" }}>
              <Row gap={5}>
                <IconBox name="arrow-down" color="#08775E" bg="#E8F7F0" size={27} />
                <View>
                  <T size={10} color={C.muted}>
                    Dépôts
                  </T>
                  <T weight={4} size={11}>
                    {ar(s.deposit)}
                  </T>
                </View>
              </Row>
              <Row gap={5}>
                <IconBox name="arrow-up" color="#2359AE" bg="#EAF1FE" size={27} />
                <View>
                  <T size={10} color={C.muted}>
                    Retraits
                  </T>
                  <T weight={4} size={11}>
                    {ar(s.withdrawal)}
                  </T>
                </View>
              </Row>
            </Row>
          </Card>
          <Card style={{ padding: 14, gap: 5 }}>
            <Row style={{ justifyContent: "space-between" }}>
              <T size={12} weight={4}>
                Résultat net
              </T>
              <IconBox name="stats-chart-outline" size={29} color="#08775E" bg="#E8F7F0" />
            </Row>
            <T
              size={19}
              weight={4}
              color={s.commission - s.expense - s.fees < 0 ? "#A43F4F" : C.green}
            >
              {ar(s.commission - s.expense - s.fees)}
            </T>
            <T size={10} color={C.muted}>
              Commissions – dépenses – frais
            </T>
          </Card>
        </View>
      </View>
    </View>
  );
}
