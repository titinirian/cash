import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Ledger } from "./ledger";
export async function load(scope: string): Promise<Ledger | undefined> {
  const cache = await AsyncStorage.getItem("cash-point-v1:" + scope);
  return cache ? JSON.parse(cache) : undefined;
}
export async function store(scope: string, value: Ledger) {
  await AsyncStorage.setItem("cash-point-v1:" + scope, JSON.stringify(value));
}
export async function getMeta<T>(key: string): Promise<T | undefined> {
  const x = await AsyncStorage.getItem(`cash-point-meta:${key}`);
  return x ? JSON.parse(x) : undefined;
}
export async function setMeta<T>(key: string, value: T) {
  await AsyncStorage.setItem(`cash-point-meta:${key}`, JSON.stringify(value));
}
