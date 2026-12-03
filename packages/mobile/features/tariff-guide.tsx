import React, { useState } from "react";
import { View } from "react-native";
import { quoteClientFees } from "./client-tariffs";
import { ar, money, num, providers } from "./ledger";
import { AlertLine, C, Card, Chips, Field, Row, T } from "./ui";

const operatorChoices = providers.map(({ id, name }) => ({ id, label: name }));

function FeeLine({ label, amount, emphasized = false }: { label: string; amount: number; emphasized?: boolean }) {
  return (
    <Row style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
      <T size={13} style={{ flex: 1 }} weight={emphasized ? 4 : 2}>{label}</T>
      <T size={13} weight={4}>{ar(amount)}</T>
    </Row>
  );
}

export function TariffGuide() {
  const [provider, setProvider] = useState("mvola");
  const [input, setInput] = useState("");
  const quote = quoteClientFees(provider, money(input));
  return (
    <View style={{ gap: 13 }}>
      <T size={13} color={C.muted}>Consultez les frais client d’après les guides fournis. Aucune opération n’est enregistrée.</T>
      <View style={{ gap: 6 }}>
        <T size={12} weight={4}>Opérateur</T>
        <Chips items={operatorChoices} value={provider} onChange={setProvider} />
      </View>
      <Field label="Montant de l’opération (Ar)" placeholder="Ex. 15 000" value={input} onChangeText={setInput} keyboardType="number-pad" maxLength={15} />
      <View accessibilityLiveRegion="polite">
        {quote.status === "quoted" ? (
          <Card style={{ padding: 13, gap: 11 }}>
            <T size={12} weight={4} color={C.muted}>Tranche : {num(quote.min)} à {ar(quote.max)}</T>
            <FeeLine label="Frais d’envoi (Mandefa)" amount={quote.send} />
            <FeeLine label="Frais de retrait (Maka)" amount={quote.withdrawal} />
            <View style={{ padding: 10, gap: 5, backgroundColor: "#FFF8E8", borderRadius: 9 }}>
              <FeeLine label="Envoi sans déduction pour le bénéficiaire" amount={quote.noDeduction} emphasized />
              <T size={11} color={C.muted}>Mandefa tsy banga · Tarif indiqué dans le guide.</T>
            </View>
            {quote.noDeduction !== quote.send + quote.withdrawal && (
              <AlertLine message={`Le tarif indiqué diffère de la somme envoi + retrait (${ar(quote.send + quote.withdrawal)}). Confirmez-le avant de l’appliquer.`} />
            )}
          </Card>
        ) : quote.status === "gap" ? (
          <AlertLine message="Barème à confirmer : ce montant ne figure dans aucune tranche du guide." />
        ) : quote.status === "overlap" ? (
          <AlertLine message="Barème à confirmer : deux tranches du guide couvrent ce montant." />
        ) : quote.status === "unsupported" ? (
          <AlertLine message="Barème non fourni pour cet opérateur." />
        ) : input.trim() ? (
          <AlertLine message="Saisissez un montant entier positif en ariary." />
        ) : null}
      </View>
      <T size={12} color={C.muted}>
        Avec Mandefa tsy banga, l’expéditeur prend en charge les frais d’envoi et de retrait afin que le bénéficiaire reçoive le montant intégral. Vérifiez les frais et leur mode de prélèvement dans le récapitulatif de l’opérateur.
      </T>
    </View>
  );
}