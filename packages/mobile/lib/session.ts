import Constants from "expo-constants";
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
export const apiBase = String(
  Constants.expoConfig?.extra?.apiUrl ?? process.env.EXPO_PUBLIC_API_URL ?? "",
).replace(/\/+$/, "");
const key = "cash-point-session";
const offlineKey = "cash-point-session-local";
const maxOffline = 12 * 60 * 60 * 1000;
export type SessionUser = { id: string; name: string; role: string; ownerId?: string | null };
let token = "";
let expiry = 0;
export const getToken = () => token;
export const sessionExpired = () => !expiry || Date.now() >= expiry;
async function request(path: string, method = "GET", body?: object) {
  return fetch(`${apiBase}/api/auth/${path}`, {
    method,
    credentials: "omit",
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(Platform.OS === "web" ? {} : { "expo-origin": `${Constants.expoConfig?.scheme}://` }),
    },
    ...(method === "POST" && body ? { body: JSON.stringify(body) } : {}),
  });
}
export async function login(email: string, password: string): Promise<SessionUser> {
  const r = await request("sign-in/email", "POST", { email, password });
  if (!r.ok) {
    if (r.status === 429) throw new Error("Trop de tentatives. Réessayez dans quelques minutes.");
    if (r.status === 401 || r.status === 400) throw new Error("Identifiants non reconnus.");
    throw new Error("Connexion indisponible. Vérifiez votre réseau.");
  }
  const data = await r.json();
  if (data.user?.role === "disabled") throw new Error("Ce compte est suspendu.");
  token = r.headers.get("set-auth-token") || "";
  if (!token || !data.user?.id) throw new Error("Session non disponible.");
  expiry = Date.now() + maxOffline;
  if (Platform.OS !== "web") {
    await SecureStore.setItemAsync(offlineKey, JSON.stringify({ user: data.user, expiresAt: expiry }));
    await SecureStore.setItemAsync(key, token);
  }
  return data.user;
}
export async function restore(): Promise<SessionUser | null> {
  if (Platform.OS === "web") return null;
  token = (await SecureStore.getItemAsync(key)) || "";
  if (!token) return null;
  const fallback = async () => {
    try {
      const stored = await SecureStore.getItemAsync(offlineKey);
      const cached = stored ? JSON.parse(stored) : null;
      if (cached?.user?.id && cached.expiresAt > Date.now()) { expiry = cached.expiresAt; return cached.user as SessionUser; }
    } catch { /* cached profile unusable */ }
    token = "";
    return null;
  };
  try {
    const r = await request("get-session");
    if (r.status >= 500) return fallback();
    const d = r.ok ? await r.json() : null;
    if (d?.user?.id && d.user.role !== "disabled") {
      const expiresAt = +new Date(d.session?.expiresAt);
      expiry = Number.isFinite(expiresAt) ? expiresAt : Date.now() + maxOffline;
      await SecureStore.setItemAsync(offlineKey, JSON.stringify({ user: d.user, expiresAt: expiry }));
      return d.user;
    }
    token = "";
    await Promise.all([SecureStore.deleteItemAsync(key), SecureStore.deleteItemAsync(offlineKey)]);
  } catch { return fallback(); }
  return null;
}
export async function logout() {
  try {
    const pending = request("sign-out", "POST", {}).catch(() => undefined);
    token = "";
    expiry = 0;
    await pending;
  } finally {
    if (Platform.OS !== "web") await Promise.all([SecureStore.deleteItemAsync(key), SecureStore.deleteItemAsync(offlineKey)]);
  }
}

export async function refreshSession() {
  const currentToken = token;
  const r = await request("get-session");
  if (r.status >= 500) return undefined;
  const data = r.ok ? await r.json() : null;
  if (token !== currentToken) return undefined;
  if (data?.user?.id && data.user.role !== "disabled") {
    const nextExpiry = +new Date(data.session?.expiresAt);
    if (Number.isFinite(nextExpiry)) expiry = nextExpiry;
  }
  return !!data?.user?.id && data.user.role !== "disabled";
}
