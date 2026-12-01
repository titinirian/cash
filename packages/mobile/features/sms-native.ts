import { Platform, PermissionsAndroid } from "react-native";
import { requireOptionalNativeModule } from "expo";


export type SmsSource = { provider: string; sender: string };
export const nativeSms = Platform.OS === "android" ? requireOptionalNativeModule<{
  configure(scope: string, senders: string[]): Promise<void>;
  pending(scope: string): Promise<string>;
  ack(scope: string, ids: string[], clearOverflow: boolean): Promise<void>;
  subscriptions(): Promise<{ id: number; slot: number }[]>;
}>("CashSms") : null;

export async function enableSms() {
  if (!nativeSms) throw new Error("La réception exige la version Android native de Cash Point.");
  const sms = PermissionsAndroid.PERMISSIONS.RECEIVE_SMS;
  const status = await PermissionsAndroid.request(sms, {
    title: "Confirmations Mobile Money",
    message: "Cash Point ne conserve que les SMS reçus des expéditeurs que vous configurez. Aucun texte n’est transmis au serveur.",
    buttonPositive: "Continuer",
    buttonNegative: "Annuler",
  });
  if (status !== PermissionsAndroid.RESULTS.GRANTED) throw new Error("Autorisation SMS non accordée.");
}

export async function detectSims() {
  if (!nativeSms) return [];
  const permission = PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE;
  const status = await PermissionsAndroid.request(permission, {
    title: "Identifier la carte SIM",
    message: "Cash Point lit uniquement les identifiants de souscription et les slots signalés par Android, pas les numéros de téléphone.",
    buttonPositive: "Continuer",
    buttonNegative: "Annuler",
  });
  if (status !== PermissionsAndroid.RESULTS.GRANTED) return [];
  return nativeSms.subscriptions();
}
