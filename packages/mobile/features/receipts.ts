import * as Picker from "expo-document-picker";
import { Directory, File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";
import { uid } from "./ledger";

const extensions: Record<string, string> = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png" };
export type Receipt = { file: string; mime: string };
export async function chooseReceipt() {
  if (Platform.OS === "web") throw new Error("Les justificatifs sont conservés uniquement dans l’application Android.");
  const r = await Picker.getDocumentAsync({ type: Object.keys(extensions), copyToCacheDirectory: true });
  if (r.canceled) return;
  const x = r.assets[0];
  if (!x) return;
  const extension = extensions[x.mimeType ?? ""];
  const file = new File(x.uri);
  if (!extension || file.size <= 0 || file.size > 5 * 1024 * 1024) throw new Error("Choisissez un PDF, JPEG ou PNG de 5 Mo maximum.");
  return { uri: file.uri, mime: x.mimeType!, extension };
}
export function keepReceipt(x: NonNullable<Awaited<ReturnType<typeof chooseReceipt>>>): Receipt {
  const folder = new Directory(Paths.document, "cash-point-receipts");
  folder.create({ intermediates: true, idempotent: true });
  const file = `${uid()}.${x.extension}`;
  new File(x.uri).copy(new File(folder, file));
  return { file, mime: x.mime };
}
export async function viewReceipt(x: Receipt) {
  if (Platform.OS === "web" || !/^[\w-]{1,100}\.(pdf|jpg|png)$/.test(x.file)) throw new Error("Justificatif indisponible sur cet appareil.");
  const file = new File(Paths.document, "cash-point-receipts", x.file);
  if (!file.exists || !(await Sharing.isAvailableAsync())) throw new Error("Aucun lecteur disponible pour ce justificatif.");
  await Sharing.shareAsync(file.uri, { mimeType: x.mime, dialogTitle: "Ouvrir le justificatif" });
}
