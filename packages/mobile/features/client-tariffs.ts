type Band = readonly [min: number, max: number, send: number, withdrawal: number, noDeduction: number];

// Bornes inclusives des trois colonnes du guide numérique fourni (correction p. 5).
// Conserver les trous et le chevauchement jusqu’à confirmation des bornes.
const mvola: readonly Band[] = [
  [1_001, 4_000, 200, 200, 400],
  [5_001, 9_000, 300, 300, 600],
  [10_001, 24_000, 600, 600, 1_500],
  [25_001, 49_000, 1_300, 1_300, 2_600],
  [50_001, 99_000, 2_000, 2_000, 4_000],
  [100_001, 240_000, 3_400, 3_400, 7_000],
  [250_001, 490_000, 4_700, 4_700, 9_600],
  [500_001, 990_000, 8_800, 8_800, 18_000],
  [1_000_001, 2_000_000, 15_000, 15_000, 30_000],
];

const airtelOrange: readonly Band[] = [
  [200, 4_900, 200, 200, 500],
  [5_001, 9_900, 300, 300, 600],
  [10_001, 24_900, 600, 600, 1_200],
  [25_001, 49_900, 1_300, 1_300, 3_000],
  [50_001, 99_900, 2_000, 2_000, 4_000],
  [100_001, 240_000, 3_400, 3_400, 7_000],
  [250_001, 495_000, 4_700, 4_700, 10_000],
  [500_001, 999_000, 8_800, 8_800, 18_000],
  [1_000_001, 2_000_000, 15_000, 15_000, 30_000],
  [2_000_000, 3_000_000, 20_000, 20_000, 40_000],
];

type Quote =
  | { status: "quoted"; min: number; max: number; send: number; withdrawal: number; noDeduction: number }
  | { status: "invalid" | "unsupported" | "gap" | "overlap" };

export function quoteClientFees(provider: string, principal: number): Quote {
  if (!Number.isSafeInteger(principal) || principal <= 0) return { status: "invalid" };

  const bands = provider === "mvola" ? mvola :
    provider === "airtel" || provider === "orange" ? airtelOrange : undefined;
  if (!bands) return { status: "unsupported" };

  const matches = bands.filter(([min, max]) => principal >= min && principal <= max);
  if (matches.length > 1) return { status: "overlap" };
  const match = matches[0];
  if (!match) return { status: "gap" };
  const [min, max, send, withdrawal, noDeduction] = match;
  return { status: "quoted", min, max, send, withdrawal, noDeduction };
}

// MAKA : utilisé dans la saisie du retrait uniquement, sans impact comptable.
export function quoteWithdrawalFee(provider: string, principal: number) {
  const quote = quoteClientFees(provider, principal);
  return quote.status === "quoted" ? { status: "quoted" as const, amount: quote.withdrawal } : quote;
}
