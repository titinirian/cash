import React, { useState } from "react";
import { View, Pressable } from "react-native";
import {
  C,
  T,
  Row,
  Card,
  Tag,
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
      <Row gap={9} style={{ alignItems: "stretch" }}>
        {opKinds.map((kind) => {
          const t = kinds[kind];
          return (
            <Pressable
              key={kind}
              onPress={() => open({ type: "new", kind })}
              accessibilityRole="button"
              style={({ pressed }) => [{ flex: 1, minWidth: 0 }, pressed && { opacity: 0.67 }]}
            >
              <Card
                style={{ paddingVertical: 11, paddingHorizontal: 3, alignItems: "center", gap: 7 }}
              >
                <IconBox name={t.icon} color={t.color} bg={t.bg} size={36} />
                <T size={11} weight={4} lines={1}>
                  {t.title}
                </T>
              </Card>
            </Pressable>
          );
        })}
      </Row>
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
  return (
    <View
      style={{
        height: 178,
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
          <T size={12} color="#D8E6FA" weight={4}>
            Caisse espèces
          </T>
        </Row>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={hide ? "Afficher le solde" : "Masquer le solde"}
          onPress={() => setHide(!hide)}
          style={{
            height: 33,
            width: 33,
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
      <Row gap={7} style={{ marginTop: 7 }}>
        <T
          size={35}
          weight={4}
          color="white"
          style={{ letterSpacing: -1.5, fontVariant: ["tabular-nums"] }}
        >
          {hide ? "••••••" : num(b)}
        </T>
        <T color="#D8E6FA" size={16} weight={3} style={{ marginTop: 8 }}>
          Ar
        </T>
      </Row>
      <Row
        style={{
          justifyContent: "space-between",
          marginTop: 10,
          borderTopWidth: 1,
          borderColor: "#FFFFFF25",
          paddingTop: 10,
        }}
      >
        <Row gap={6}>
          <View
            style={{
              width: 6,
              height: 6,
              borderRadius: 6,
              backgroundColor: activeClosure(l, now) ? "#BFCDE0" : "#78DFB9",
            }}
          />
          <T size={11} weight={3} color="#D9E8FD">
            {activeClosure(l, now) ? "Journée clôturée" : "Journée ouverte"}
          </T>
        </Row>
        <Pressable accessibilityRole="button" onPress={() => go("closure")}>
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
        <Row gap={9} style={{ alignItems: "stretch", flexWrap: "wrap" }}>
          {l.accounts.slice(0, 3).map((a) => {
            const p = providerOf(a.provider);
            return (
              <Pressable
                key={a.id}
                accessibilityRole="button"
                onPress={() => open({ type: "account", id: a.id })}
                style={({ pressed }) => [{ flex: 1, minWidth: 0 }, pressed && { opacity: 0.68 }]}
              >
                <Card
                  style={{
                    paddingHorizontal: mobile ? 8 : 13,
                    paddingVertical: 11,
                    minHeight: 102,
                    gap: 5,
                  }}
                >
                  <Row gap={6}>
                    <View
                      style={{
                        width: 27,
                        height: 27,
                        borderRadius: 8,
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: p.pale,
                      }}
                    >
                      <T color={p.color} size={13} weight={4}>
                        {p.mark}
                      </T>
                    </View>
                    {!mobile && (
                      <T size={11} weight={3} color={C.muted} lines={1} style={{ flex: 1 }}>
                        {a.sim === "Non déterminée" ? "SIM inconnue" : a.sim}
                      </T>
                    )}
                  </Row>
                  <T size={mobile ? 10 : 12} weight={4} lines={1}>
                    {a.name}
                  </T>
                  <T
                    size={mobile ? 13 : 17}
                    weight={4}
                    lines={1}
                    style={{ letterSpacing: -0.35, fontVariant: ["tabular-nums"] }}
                  >
                    {hide ? "•••• Ar" : ar(balance(l, a.id))}
                  </T>
                </Card>
              </Pressable>
            );
          })}
        </Row>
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
  const checks = l.messages.filter((m) => m.state === "pending").length;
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
          <Card style={{ padding: 15, gap: 10 }}>
            <Row style={{ justifyContent: "space-between" }}>
              <T size={15} weight={4}>
                À surveiller
              </T>
              <Tag label={String(checks)} color="#91570D" bg="#FFF1D5" />
            </Row>
            <Pressable
              onPress={() => go("sms")}
              accessibilityRole="button"
              style={{ padding: 9, backgroundColor: "#FFF7E9", borderRadius: 11 }}
            >
              <Row gap={8}>
                <IconBox name="chatbox-ellipses-outline" bg="#FFEDCA" color="#975B10" size={31} />
                <View style={{ flex: 1 }}>
                  <T size={11} weight={4}>
                    {checks ? `${checks} SMS à vérifier` : "Aucun SMS à vérifier"}
                  </T>
                  <T size={10} color="#785A33">
                    Rapprochement opérateur
                  </T>
                </View>
                <I name="chevron-forward" size={14} color="#975B10" />
              </Row>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => go("closure")}
              style={{ padding: 8 }}
            >
              <Row gap={8}>
                <IconBox name="lock-closed-outline" size={31} />
                <View style={{ flex: 1 }}>
                  <T size={11} weight={4}>
                    Clôture du jour
                  </T>
                  <T size={10} color={C.muted}>
                    {activeClosure(l, now) ? "Journée clôturée" : "Comptage à effectuer"}
                  </T>
                </View>
                <I name="chevron-forward" size={14} color={C.muted} />
              </Row>
            </Pressable>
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
