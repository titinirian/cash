import { audit, linkMessage, smsCandidates, type Ledger, type Message } from "./ledger";
import { certifiedRules, classifyOperatorSms } from "./operator-rules";
export type ReceivedSms = { id: string; sender: string; body: string; received: number; subscription: number | null };
export function intakeSms(l: Ledger, input: ReceivedSms[], overflow: boolean, agent: string, now: string) {
  const detected = new Set(l.messages.map((m) => m.id));
  const seenBody = new Set(l.messages.filter((m) => m.source === "android").map((m) => JSON.stringify([m.originalSender, m.subscription ?? null, m.body.trim().replace(/\s+/g, " ")])));
  const added: Message[] = [];
  let updatedAccounts = l.accounts;
  for (const x of input) {
    if (detected.has(x.id) || !/^[a-f0-9]{64}$/.test(x.id) || !Number.isFinite(x.received)) continue;
    const rule = l.smsSources?.find((r) => r.sender === x.sender);
    if (!rule) continue;
    const accounts = x.subscription === null ? [] : l.accounts.filter((a) => a.provider === rule.provider && a.subscription === x.subscription && a.active !== false);
    const key = JSON.stringify([x.sender, x.subscription, x.body.trim().replace(/\s+/g, " ")]);
    const date = new Date(x.received).toISOString();
    const parsed = classifyOperatorSms(certifiedRules, rule.provider, x.sender, x.body, date);
    const account = accounts.length === 1 ? accounts[0] : undefined;
    const duplicate = seenBody.has(key) || !!(account && parsed?.ref && [...l.messages, ...added].some((m) => m.account === account.id && m.ref === parsed.ref && m.direction && m.direction === parsed.classification));
    if (!duplicate && account && parsed?.balance !== undefined) updatedAccounts = updatedAccounts.map((a) => a.id === account.id ? {...a, reported: parsed.balance} : a);

    added.push({
      id: x.id, sender: rule.provider, originalSender: x.sender, source: "android", body: x.body, date,
      subscription: x.subscription ?? undefined, account: account?.id,
      ref: parsed?.ref, amount: parsed?.amount, rule: parsed?.rule, operatorFee: parsed?.fee,
      direction: parsed?.classification === "IN" || parsed?.classification === "OUT" ? parsed.classification : undefined,
      state: duplicate ? "duplicate" : parsed?.classification === "balance" && account ? "ignored" : "pending",
      reason: duplicate ? "Contenu et expéditeur déjà enregistrés pour cette SIM" : parsed ? ({IN:"Confirmation entrante", OUT:"Confirmation sortante", balance:"Solde communiqué · aucun mouvement", failed:"SMS d’échec · aucun mouvement", refund:"Remboursement · contre-écriture à vérifier"}[parsed.classification]) : "Format non validé · contrôle humain requis",
    });
    detected.add(x.id);
    seenBody.add(key);
  }
  if (!added.length && !overflow) return l;
  let next = audit({ ...l, accounts: updatedAccounts, messages: [...added.reverse(), ...l.messages] }, "Réception Android", `${added.length} SMS importé(s)${overflow ? " · file saturée, des SMS ont pu être perdus" : ""}`, agent, now);
  for (const message of added) {
    if (message.state !== "pending" || !message.rule || !message.ref || !message.direction || !message.account) continue;
    const matches = smsCandidates(next, message);
    const hit = matches[0];
    const kind = message.direction === "OUT" ? "deposit" : "withdrawal";
    if (next.smsAuto?.[message.sender]?.[kind] === true && hit?.kind === kind && matches.length === 1 && hit.ref.toUpperCase() === message.ref) {
      try { next = linkMessage(next, message, hit, agent, now, true); } catch { /* non-financial until reviewed */ }
    }
  }
  return next;
}
