import React, { useState } from "react";
import { Platform, View } from "react-native";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { File, Paths } from "expo-file-system";
import {
  CASH,
  ar,
  accountName,
  balance,
  isPosted,
  kinds,
  summarize,
  dayKey,
  providers,
  type Ledger,
  type Entry,
} from "./ledger";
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
  EntryRow,
  AlertLine,
  Spark,
} from "./ui";
import { periods, byPeriod, trend, type Open } from "./dashboard";
const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (x) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[x] || x,
  );
const csv = (value: string | number) => {
  const s = String(value);
  return `"${(/^[=+@\-\t\r]/.test(s) && typeof value === "string" ? "'" : "") + s.replace(/"/g, '""')}"`;
};
const fileDownload = (s: string, mime: string, filename: string) => {
  const url = URL.createObjectURL(new Blob([s], { type: mime }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 500);
};
async function exportReport(format: "csv" | "pdf", l: Ledger, entries: Entry[], period: string) {
  const grid = [
    ["Date", "Type", "Compte", "Montant MGA", "Commission MGA", "Frais MGA"],
    ...entries.map((e) => [
      dayKey(e.date),
      kinds[e.kind].title,
      accountName(l, e.account),
      e.amount,
      e.commission,
      e.fee,
    ]),
  ];
  const filename = "cash-point-rapport";
  if (format === "csv") {
    const output = "\ufeff" + grid.map((r) => r.map(csv).join(";")).join("\r\n");
    if (Platform.OS === "web") {
      fileDownload(output, "text/csv;charset=utf-8", filename + ".csv");
      return;
    }
    const dest = new File(Paths.cache, filename + ".csv");
    dest.create({ overwrite: true });
    dest.write(output);
    await Sharing.shareAsync(dest.uri, { mimeType: "text/csv" });
    return;
  }
  const a = summarize(entries);
  const html = `<!DOCTYPE html><html lang="fr"><meta charset="UTF-8"><title>Rapport Cash Point</title><style>body{font-family:Arial,sans-serif;color:#142744;padding:34px}small{letter-spacing:2px}h1{margin:8px 0}table{border-collapse:collapse;width:100%;margin-top:28px}thead{background:#EAF1FC}td,th{border-bottom:1px solid #DFE5EF;text-align:left;padding:11px 8px;font-size:12px}</style><small>CASH POINT · RAPPORT</small><h1>Rapport d’activité</h1><p>${esc(l.point)} · ${esc(period)}</p><p>Dépôts : ${esc(ar(a.deposit))} · Retraits : ${esc(ar(a.withdrawal))}</p><p>Résultat net : ${esc(ar(a.commission - a.expense - a.fees))}</p><table><thead><tr>${grid[0]!.map((x) => `<th>${esc(String(x))}</th>`).join("")}</tr></thead><tbody>${grid
    .slice(1)
    .map((r) => `<tr>${r.map((x) => `<td>${esc(String(x))}</td>`).join("")}</tr>`)
    .join("")}</tbody></table></html>`;
  if (Platform.OS === "web") {
    const win = window.open("", "_blank");
    if (!win) throw new Error("Autorisez l’ouverture de la fenêtre d’impression.");
    win.document.write(html);
    win.document.close();
    win.focus();
    win.print();
    return;
  }
  const { uri } = await Print.printToFileAsync({ html });
  await Sharing.shareAsync(uri, { mimeType: "application/pdf", UTI: "com.adobe.pdf" });
}
export function Reports({
  l,
  now,
  open,
  manager,
  mobile,
}: {
  l: Ledger;
  now: string;
  open: Open;
  manager: boolean;
  mobile: boolean;
}) {
  const [period, setPeriod] = useState("week");
  const [account, setAccount] = useState("all");
  const [operator, setOperator] = useState("all");
  const [agent, setAgent] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [error, setError] = useState("");
  const [report, setReport] = useState("activity");
  const accounts = l.accounts.filter((x) => operator === "all" || operator === x.provider);
  const ids = new Set(accounts.map((x) => x.id));
  const agents = [...new Map(l.entries.map((e) => [e.authorId || e.agent, e.agent]))];
  const items = byPeriod(l.entries, period, now, from, to).filter(
    (e) =>
      (operator === "all" || ids.has(e.account) || (e.target && ids.has(e.target))) &&
      (account === "all" || e.account === account || e.target === account) &&
      (agent === "all" || agent === (e.authorId || e.agent)),
  );
  const valid = items.filter(isPosted);
  const stats = summarize(valid);
  const list =
    report === "anomaly"
      ? items.filter((x) => x.status === "review" || x.status === "pending")
      : report === "expense"
        ? valid.filter((x) => x.kind === "expense" || (x.kind === "reversal" && x.originalKind === "expense"))
        : report === "commission"
          ? valid.filter((x) => x.commission > 0)
          : valid;
  const t = trend({ ...l, entries: valid }, now);
  const doExport = (type: "csv" | "pdf") => {
    setError("");
    exportReport(type, l, list, periods.find((x) => x.id === period)?.label ?? "").catch((e) =>
      setError(e instanceof Error ? e.message : "Export indisponible."),
    );
  };
  return (
    <View style={{ gap: 16 }}>
      <PageTitle
        eyebrow="ANALYSE"
        title="Rapports"
        subtitle="Analysez les mouvements validés, les commissions et les écarts."
        action={
          manager ? (
            <Row>
              <Btn
                title="CSV"
                icon="download-outline"
                variant="secondary"
                disabled={report === "balance"}
                onPress={() => doExport("csv")}
              />
              <Btn
                title="PDF"
                icon="document-outline"
                disabled={report === "balance"}
                onPress={() => doExport("pdf")}
              />
            </Row>
          ) : undefined
        }
      />
      {!!error && <AlertLine message={error} />}
      <Card style={{ padding: 14, gap: 9 }}>
        <Chips items={periods} value={period} onChange={setPeriod} />
        {period === "custom" && (
          <Row style={{ flexWrap: "wrap" }}>
            <Field label="Du (AAAA-MM-JJ)" value={from} onChangeText={setFrom} />
            <Field label="Au (AAAA-MM-JJ)" value={to} onChangeText={setTo} />
          </Row>
        )}
        <Chips
          items={[{ id: "all", label: "Tous les opérateurs" }, ...providers.map((x) => ({ id: x.id, label: x.name }))]}
          value={operator}
          onChange={(value) => { setOperator(value); setAccount("all"); }}
        />
        <Chips
          items={[
            { id: "all", label: "Tous les comptes" },
            ...(operator === "all" ? [{ id: CASH, label: "Caisse espèces" }] : []),
            ...accounts.map((x) => ({ id: x.id, label: x.name })),
          ]}
          value={account}
          onChange={setAccount}
        />
        {manager && agents.length > 0 && (
          <Chips
            items={[
              { id: "all", label: "Tous les agents" },
              ...agents.map(([id, label]) => ({ id, label })),
            ]}
            value={agent}
            onChange={setAgent}
          />
        )}
      </Card>
      <Row style={{ flexWrap: "wrap", alignItems: "stretch" }}>
        {[
          ["Dépôts", stats.deposit, "arrow-down"],
          ["Retraits", stats.withdrawal, "arrow-up"],
          ["Commissions", stats.commission, "pricetag-outline"],
          ["Résultat net", stats.commission - stats.fees - stats.expense, "stats-chart-outline"],
        ].map(([k, n, i]) => (
          <Card key={k} style={{ flex: 1, minWidth: mobile ? 130 : 150, padding: 13, gap: 5 }}>
            <IconBox size={31} name={i as "arrow-down"} />
            <T size={11} color={C.muted}>
              {k}
            </T>
            <T size={18} weight={4}>
              {ar(Number(n))}
            </T>
          </Card>
        ))}
      </Row>
      <Card style={{ padding: 14, gap: 7 }}>
        <T weight={4}>Volume sur les 7 derniers jours</T>
        <Spark values={t.map((x) => x.value)} />
        <Row style={{ justifyContent: "space-between" }}>
          {t.map((x, i) => (
            <T size={10} key={i} color={C.muted}>
              {x.label}
            </T>
          ))}
        </Row>
      </Card>
      <Chips
        value={report}
        onChange={setReport}
        items={[
          { id: "activity", label: "Mouvements" },
          { id: "commission", label: "Commissions" },
          { id: "expense", label: "Dépenses" },
          { id: "balance", label: "Soldes actuels" },
          { id: "anomaly", label: "À vérifier" },
        ]}
      />
      <Section title={report === "balance" ? "Soldes actuels" : "Opérations sources"} />
      <Card>
        {report === "balance" ? (
          [
            ...(operator === "all" && (account === "all" || account === CASH) ? [[CASH, "Caisse espèces"]] : []),
            ...accounts
              .filter((x) => account === "all" || account === x.id)
              .map((x) => [x.id, x.name]),
          ].map(([id, name]) => (
            <Row
              key={id}
              style={{
                padding: 13,
                justifyContent: "space-between",
                borderBottomWidth: 1,
                borderColor: C.border,
              }}
            >
              <T size={13}>{name}</T>
              <T size={13} weight={4}>
                {ar(balance(l, id!))}
              </T>
            </Row>
          ))
        ) : list.length ? (
          list.map((e, i) => (
            <EntryRow
              key={e.id}
              item={e}
              l={l}
              last={i === list.length - 1}
              mobile={mobile}
              onPress={() => open({ type: "entry", entry: e })}
            />
          ))
        ) : (
          <Empty title="Aucune opération" body="Aucun résultat pour ces filtres." />
        )}
      </Card>
    </View>
  );
}
