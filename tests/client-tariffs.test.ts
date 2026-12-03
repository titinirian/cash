import { expect, test } from "bun:test";
import { quoteClientFees, quoteWithdrawalFee } from "../packages/mobile/features/client-tariffs";

const quoted = (amount: number) => ({ status: "quoted", amount });

test("MVola preserves the quoted no-deduction fee even when it is not the sum", () => {
  expect(quoteClientFees("mvola", 15_000)).toEqual({
    status: "quoted", min: 10_001, max: 24_000, send: 600, withdrawal: 600, noDeduction: 1_500,
  });
  expect(quoteClientFees("mvola", 300_000)).toMatchObject({ noDeduction: 9_600 });
});

test("the common guide uses its own three columns and never quotes the overlap", () => {
  for (const provider of ["airtel", "orange"]) {
    expect(quoteClientFees(provider, 30_000)).toEqual({
      status: "quoted", min: 25_001, max: 49_900, send: 1_300, withdrawal: 1_300, noDeduction: 3_000,
    });
    expect(quoteClientFees(provider, 2_000_000)).toEqual({ status: "overlap" });
    expect(quoteClientFees(provider, 2_000_001)).toMatchObject({ send: 20_000, withdrawal: 20_000, noDeduction: 40_000 });
  }
});

test("MVola uses the dedicated guide with inclusive boundaries and no interpolation", () => {
  expect(quoteWithdrawalFee("mvola", 1_000)).toEqual({ status: "gap" });
  expect(quoteWithdrawalFee("mvola", 1_001)).toEqual(quoted(200));
  expect(quoteWithdrawalFee("mvola", 4_000)).toEqual(quoted(200));
  expect(quoteWithdrawalFee("mvola", 4_500)).toEqual({ status: "gap" });
  expect(quoteWithdrawalFee("mvola", 5_001)).toEqual(quoted(300));
  expect(quoteWithdrawalFee("mvola", 2_000_000)).toEqual(quoted(15_000));
  expect(quoteWithdrawalFee("mvola", 2_000_001)).toEqual({ status: "gap" });
});

for (const provider of ["orange", "airtel"]) {
  test(`${provider} uses the common guide without resolving its gaps or overlap`, () => {
    expect(quoteWithdrawalFee(provider, 199)).toEqual({ status: "gap" });
    expect(quoteWithdrawalFee(provider, 200)).toEqual(quoted(200));
    expect(quoteWithdrawalFee(provider, 4_500)).toEqual(quoted(200));
    expect(quoteWithdrawalFee(provider, 4_900)).toEqual(quoted(200));
    for (const n of [4_901, 5_000, 250_000, 1_000_000, 3_000_001]) {
      expect(quoteWithdrawalFee(provider, n)).toEqual({ status: "gap" });
    }
    expect(quoteWithdrawalFee(provider, 5_001)).toEqual(quoted(300));
    expect(quoteWithdrawalFee(provider, 1_999_999)).toEqual(quoted(15_000));
    expect(quoteWithdrawalFee(provider, 2_000_000)).toEqual({ status: "overlap" });
    expect(quoteWithdrawalFee(provider, 2_000_001)).toEqual(quoted(20_000));
    expect(quoteWithdrawalFee(provider, 3_000_000)).toEqual(quoted(20_000));
  });
}

test("operators without guides do not get a fallback fee", () => {
  for (const provider of ["2toi", "speed", "other"]) {
    expect(quoteWithdrawalFee(provider, 3_000)).toEqual({ status: "unsupported" });
  }
});

test("only positive integer principal amounts are eligible", () => {
  for (const n of [0, -1, 1_001.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    expect(quoteWithdrawalFee("mvola", n)).toEqual({ status: "invalid" });
  }
});