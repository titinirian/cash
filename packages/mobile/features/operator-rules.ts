// Production rules are reviewed against real, anonymized samples before inclusion.
// The demo parser is intentionally separate and can never classify an Android SMS.
export type OperatorRule = {
  id: string;
  version: number;
  provider: string;
  sender: string;
  activeSince: string;
  success: RegExp;
  exclude?: RegExp;
  classification: "IN" | "OUT" | "balance" | "failed" | "refund";
};
export const certifiedRules: readonly OperatorRule[] = [];
export function classifyOperatorSms(rules: readonly OperatorRule[], provider: string, sender: string, body: string, date: string) {
  const normalized = body.normalize("NFC").trim().replace(/\s+/g, " ");
  const matches = rules.flatMap((r) => {
    if (r.provider !== provider || r.sender !== sender || r.activeSince > date || r.exclude?.test(normalized) || !r.success.source.startsWith("^") || !r.success.source.endsWith("$") || r.success.global || r.success.sticky) return [];
    const result = r.success.exec(normalized);
    return result?.[0] === normalized ? [{ r, values: result.groups ?? {} }] : [];
  });
  if (matches.length !== 1) return undefined;
  const { r, values } = matches[0]!;
  const amount = /^[0-9]{1,11}$/.test(values.amount ?? "") ? Number(values.amount) : undefined;
  const balance = /^[0-9]{1,11}$/.test(values.balance ?? "") ? Number(values.balance) : undefined;
  const fee = /^[0-9]{1,11}$/.test(values.fee ?? "") ? Number(values.fee) : undefined;
  const ref = values.ref?.toUpperCase();
  if ((r.classification === "IN" || r.classification === "OUT") && (!amount || values.currency?.toUpperCase() !== "MGA")) return undefined;
  return { classification: r.classification, rule: `${r.id}-v${r.version}`, amount, balance, fee, ref };
}
