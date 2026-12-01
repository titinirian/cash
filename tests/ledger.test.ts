import { classifyOperatorSms } from "../packages/mobile/features/operator-rules";
import { intakeSms } from "../packages/mobile/features/sms-intake";
import { expect, test } from "bun:test";
import {
  CASH,
  DEMO_NOW,
  activeClosure,
  balance,
  demoSms,
  fixture,
  linkMessage,
  movesFor,
  reverse,
  smsCandidates,
} from "../packages/mobile/features/ledger";
test("déposer augmente les espèces et débite le compte électronique", () =>
  expect(movesFor("deposit", "a", "", 100000, 2000, 0)).toEqual({ [CASH]: 102000, a: -100000 }));
test("retirer diminue les espèces et crédite le compte électronique", () =>
  expect(movesFor("withdrawal", "a", "", 100000, 2000, 0)).toEqual({ [CASH]: -98000, a: 100000 }));
test("transfert interne ne compte pas comme revenu et sépare les frais", () =>
  expect(movesFor("transfer", "a", "b", 50000, 0, 250)).toEqual({ a: -50250, b: 50000 }));
test("le même SMS ne poste pas deux fois la transaction", () => {
  const l = fixture();
  const m = l.messages[0]!;
  const e = smsCandidates(l, m)[0]!;
  const next = linkMessage(l, m, e, "Responsable", e.date);
  expect(balance(next, "ai-1") - balance(l, "ai-1")).toBe(-25000);
  const duplicate = demoSms(next, "airtel", m.body, e.date, "Responsable");
  expect(duplicate.messages[0]?.state).toBe("duplicate");
  expect(balance(duplicate, "ai-1")).toBe(balance(next, "ai-1"));
});
test("un SMS inconnu ne modifie pas le solde", () => {
  const l = fixture();
  const n = demoSms(l, "mvola", "IN 1000000", l.entries[0]!.date, "Responsable");
  expect(n.messages[0]?.state).toBe("pending");
  expect(balance(n, CASH)).toBe(balance(l, CASH));
});
test("la contre-écriture garde le mouvement original et inverse le flux", () => {
  const l = fixture();
  const e = l.entries[0]!;
  const n = reverse(l, e, "Erreur de montant", e.date, "Responsable");
  expect(n.entries.find((x) => x.id === e.id)?.status).toBe("reversed");
  expect(balance(n, CASH)).toBe(balance(l, CASH) - 51000);
  expect(balance(n, "mv-1")).toBe(balance(l, "mv-1") + 50000);
});
test("aucun rapprochement ni annulation sur une journée fermée", () => {
  const l = fixture();
  const e = l.entries[0]!;
  const date = e.date;
  l.closures = [{ id: "x", day: "2026-11-30", date, expected: {}, counted: {}, note: "test" }];
  expect(activeClosure(l, date)?.id).toBe("x");
  expect(() => reverse(l, e, "Annulation", date, "Responsable")).toThrow();
  const m = l.messages[0]!;
  expect(() => linkMessage(l, m, smsCandidates(l, m)[0]!, "Responsable", date)).toThrow();
});

test("le classificateur exige l’expéditeur, la structure intégrale et une seule règle", () => {
  const rule = { provider: "mvola", sender: "TEST", id: "test", version: 2, activeSince: "2025", classification: "OUT" as const, success: /^SYNTHETIQUE DEBIT (?<amount>\d+) (?<currency>MGA) REF (?<ref>[A-Z0-9]+)$/ };
  const text = "SYNTHETIQUE DEBIT 5000 MGA REF A0001";
  expect(classifyOperatorSms([rule], "mvola", "TEST", text, DEMO_NOW)?.rule).toBe("test-v2");
  expect(classifyOperatorSms([rule], "mvola", "TEST", text + " ECHEC", DEMO_NOW)).toBeUndefined();
  expect(classifyOperatorSms([rule], "mvola", "PERSONNEL", text, DEMO_NOW)).toBeUndefined();
  expect(classifyOperatorSms([rule, rule], "mvola", "TEST", text, DEMO_NOW)).toBeUndefined();
});
test("un SMS Android sans format certifié reste en attente et sa SIM n’est jamais présumée", () => {
  const l = fixture();
  l.smsSources = [{provider:"mvola",sender:"TEST"}];
  const message = { id: "1".repeat(64), sender:"TEST", body:"DEMO MVOLA OUT 50000 MGA REF MV-68721", received: Date.parse(DEMO_NOW), subscription:null };
  const next = intakeSms(l, [message, message, {...message, id: "2".repeat(64)}], false, "Agent", DEMO_NOW);
  expect(next.messages.filter((m) => m.source === "android").map((m) => m.state)).toEqual(["duplicate", "pending"]);
  expect(next.messages[1]?.account).toBeUndefined();
  expect(next.entries).toEqual(l.entries);
});
