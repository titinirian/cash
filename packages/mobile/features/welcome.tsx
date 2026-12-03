import React from "react";
import { ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Btn, C, I, IconBox, Row, T, Topography, type IconName } from "./ui";

const features: { icon: IconName; title: string; text: string }[] = [
  { icon: "wallet-outline", title: "Suivez vos soldes", text: "Caisse espèces et comptes opérateurs." },
  { icon: "swap-vertical-outline", title: "Notez vos opérations", text: "Dépôts, retraits et transferts dans le registre." },
  { icon: "notifications-outline", title: "Repérez les points à vérifier", text: "Alertes dans l’app et suivi de la clôture." },
];

function Illustration() {
  return (
    <View pointerEvents="none" aria-hidden style={styles.illustration}>
      <View style={styles.ring} />
      <View style={styles.wallet}>
        <I name="wallet-outline" size={46} color={C.amber} />
      </View>
      <View style={styles.deposit}><I name="arrow-down" size={19} color="#08775E" /></View>
      <View style={styles.withdrawal}><I name="arrow-up" size={19} color={C.blue} /></View>
    </View>
  );
}

export function Welcome({ start, showDemo, starting }: { start: () => void; showDemo: () => void; starting: boolean }) {
  const { width } = useWindowDimensions();
  const wide = width >= 820;
  return (
    <SafeAreaView style={styles.safe} edges={["top", "right", "bottom", "left"]}>
      <ScrollView contentContainerStyle={[styles.scroll, wide && { justifyContent: "center", padding: 28 }]}>
        <View style={[styles.panel, wide && { flexDirection: "row", flexGrow: 0 }]}>
          <View style={[styles.hero, wide && { flex: 1.1, padding: 34, minHeight: 490 }]}>
            <Topography />
            <Row>
              <IconBox name="wallet-outline" color={C.navy} bg={C.amber} size={37} />
              <T size={17} weight={4} color="white">Cash Point</T>
            </Row>
            <Illustration />
            <View style={{ gap: 8 }}>
              <T size={10} weight={4} color={C.amber} style={{ letterSpacing: 2 }}>GESTION MOBILE MONEY</T>
              <T size={wide ? 42 : 33} weight={4} color="white" style={{ letterSpacing: -1.4, lineHeight: wide ? 48 : 38 }}>
                Votre point de service, au quotidien.
              </T>
            </View>
          </View>
          <View style={[styles.body, wide && { flex: 1, justifyContent: "center", padding: 34 }]}>
            <T size={21} weight={4} style={{ letterSpacing: -0.6 }}>Bienvenue dans Cash Point</T>
            <View style={{ gap: 14 }}>
              {features.map(({ icon, title, text }) => (
                <Row key={title} gap={11}>
                  <IconBox name={icon} bg="#EDF3FC" color={C.blue} size={37} />
                  <View style={{ flex: 1 }}>
                    <T size={13} weight={4}>{title}</T>
                    <T size={12} color={C.muted}>{text}</T>
                  </View>
                </Row>
              ))}
            </View>
            <View style={{ gap: 8 }}>
              <Btn title="Commencer" icon="arrow-forward" onPress={start} disabled={starting} style={{ minHeight: 49 }} />
              <Btn title="Démo" icon="play-circle-outline" variant="secondary" onPress={showDemo} disabled={starting} style={{ minHeight: 45 }} />
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  scroll: { flexGrow: 1, padding: 12 },
  panel: { width: "100%", maxWidth: 950, alignSelf: "center", flexGrow: 1, backgroundColor: C.white, borderWidth: 1, borderColor: C.border, borderRadius: 24, overflow: "hidden" },
  hero: { backgroundColor: C.navy, padding: 22, minHeight: 310, justifyContent: "space-between", gap: 13, overflow: "hidden" },
  illustration: { height: 115, width: 174, alignSelf: "center", alignItems: "center", justifyContent: "center" },
  ring: { position: "absolute", height: 109, width: 109, borderRadius: 55, borderWidth: 1, borderColor: "#8EAFE240", backgroundColor: "#B8CDF212" },
  wallet: { width: 99, height: 71, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: "#25497A", borderWidth: 1, borderColor: "#89AEDD80", transform: [{ rotate: "-9deg" }] },
  deposit: { position: "absolute", left: 15, bottom: 11, width: 32, height: 32, borderRadius: 10, backgroundColor: "#E8F7F0", alignItems: "center", justifyContent: "center" },
  withdrawal: { position: "absolute", right: 14, top: 9, width: 32, height: 32, borderRadius: 10, backgroundColor: "#EAF2FF", alignItems: "center", justifyContent: "center" },
  body: { flexGrow: 1, padding: 21, gap: 22, justifyContent: "space-evenly" },
});
