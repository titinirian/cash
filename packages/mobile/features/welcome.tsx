import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { F, I, T } from "./ui";
import { Wallet } from "./wallet-brand";

const night = "#071D48";
const gold = "#FFC52A";
const paper = "#FBFDFF";
const credit = "https://commons.wikimedia.org/wiki/File:Rova_antananarivo.jpg";
const operatorLogos = [
  { name: "MVola", source: require("../assets/operators/mvola.png"), width: 77 },
  { name: "Orange Money", source: require("../assets/operators/orange-money.png"), width: 86, divider: true },
  { name: "Airtel Money", source: require("../assets/operators/airtel-money.png"), width: 72 },
];

function BlueFacets() {
  return <Svg width="100%" height="100%" viewBox="0 0 400 560" preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
    <Defs>
      <LinearGradient id="welcomeSky" x1="4%" y1="0%" x2="88%" y2="100%">
        <Stop offset="0" stopColor={night} />
        <Stop offset="0.6" stopColor="#0C3479" />
        <Stop offset="1" stopColor="#1F62CA" />
      </LinearGradient>
    </Defs>
    <Rect width="400" height="560" fill="url(#welcomeSky)" />
    <Path d="M310 0H400V89L277 149Q267 154 271 142Z" fill="#3174E4" opacity="0.22" />
    <Path d="M374 0H400V157L325 188Z" fill="#3174E4" opacity="0.07" />
    <Path d="M0 328L78 393Q85 400 77 407L0 480Z" fill="#2779F3" opacity="0.50" />
    <Path d="M0 495L400 330V467L0 560Z" fill="#3174E4" opacity="0.17" />
  </Svg>;
}

function Photo({ compact }: { compact: boolean }) {
  return <View pointerEvents="none" aria-hidden style={[styles.photo, { height: compact ? 146 : 204 }]}>
    <Image source={require("../assets/welcome-rova.png")} style={styles.image} resizeMode="stretch" accessible={false} />
  </View>;
}

function Operators() {
  return <View style={styles.operators}>
    <T size={10} color="#546782" weight={4} style={{ letterSpacing: 2, textAlign: "center" }}>OPÉRATEURS PRIS EN CHARGE</T>
    <View style={styles.operatorRow}>
      {operatorLogos.map(({ name, source, width, divider }) => (
        <View key={name} style={[styles.operator, divider && styles.divider]}>
          <Image accessible accessibilityRole="image" accessibilityLabel={name} source={source} resizeMode="contain" style={[styles.operatorLogo, { width }]} />
        </View>
      ))}
    </View>
  </View>;
}

export function Welcome({ start, showDemo, starting }: { start: () => void; showDemo: () => void; starting: boolean }) {
  const { width, height } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const framed = width >= 540;
  const compact = height < 760;
  return <SafeAreaView style={[styles.safe, { backgroundColor: framed ? night : paper }]} edges={["left", "right", "bottom"]}>
    <StatusBar style="light" />
    <View pointerEvents="none" aria-hidden style={[styles.safeTop, { height: framed ? "100%" : 154 }]}>{framed && <BlueFacets />}</View>
    <ScrollView style={styles.scroller} contentContainerStyle={[styles.scroll, framed && styles.framedScroll]} showsVerticalScrollIndicator={false}>
      <View style={[styles.panel, framed && styles.framedPanel]}>
        <View style={[styles.hero, { minHeight: compact ? 340 : 501 }]}>
          <View pointerEvents="none" aria-hidden style={StyleSheet.absoluteFill}><BlueFacets /></View>
          <Photo compact={compact} />
          <View style={[styles.brand, { paddingTop: Math.max(compact ? 42 : 63, top + 9), paddingBottom: compact ? 102 : 148 }]}>
            <Wallet size={compact ? 100 : 155} />
            <Text accessibilityRole="header" style={[styles.title, { fontSize: width < 355 ? 43 : compact ? 49 : 57 }]}>Cash <Text style={styles.titleGold}>Point</Text></Text>
            <T size={compact ? 16 : 18} weight={2} color="#ECF3FF" style={{ textAlign: "center", lineHeight: compact ? 22 : 26 }}>Gérez votre activité,{"\n"}simplifiez vos opérations !</T>
          </View>
          <View pointerEvents="none" aria-hidden style={styles.wave}>
            <Svg width="100%" height="100%" viewBox="0 0 400 62" preserveAspectRatio="none">
              <Path d="M0 57C111 3 285 -8 400 34V62H0Z" fill="#DDECFF" />
              <Path d="M0 61C112 8 284 -3 400 38V62H0Z" fill={paper} />
            </Svg>
          </View>
        </View>
        <View style={[styles.body, { paddingTop: compact ? 9 : 19 }]}>
          <Operators />
          <View style={[styles.actions, { marginTop: compact ? 14 : 23 }]}>
            <Pressable accessibilityRole="button" accessibilityLabel="Commencer" accessibilityState={{ disabled: starting, busy: starting }} onPress={start} disabled={starting} style={({ pressed }) => [styles.start, (pressed || starting) && styles.dim]}>
              <T size={16} weight={4} color="#112343">Commencer</T><I name="arrow-forward" color="#112343" size={20} />
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Démo" onPress={showDemo} disabled={starting} style={({ pressed }) => [styles.demo, (pressed || starting) && styles.dim]}>
              <I name="play-circle-outline" color="#234D86" size={18} /><T size={13} weight={3} color="#234D86">Essayer la démo</T>
            </Pressable>
          </View>
          <Pressable accessibilityRole="link" accessibilityLabel="Crédit photo : Rjveve, CC BY-SA 4.0" onPress={() => void Linking.openURL(credit).catch(() => {})} style={styles.credit}>
            <T size={10} color="#546782">Photo : Rjveve · CC BY-SA 4.0</T>
          </Pressable>
          <View pointerEvents="none" aria-hidden style={styles.bottomFacets}>
            <Svg width="100%" height="100%" viewBox="0 0 400 80" preserveAspectRatio="none">
              <Path d="M0 68L118 22L316 80H0Z" fill="#DDEAFE" />
              <Path d="M140 80L400 4V80Z" fill="#D2E5FD" opacity="0.72" />
              <Path d="M236 80L400 38V80Z" fill="#BCD8FB" opacity="0.68" />
            </Svg>
          </View>
        </View>
      </View>
    </ScrollView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  safeTop: { position: "absolute", top: 0, left: 0, right: 0, backgroundColor: night },
  scroller: { flex: 1 },
  scroll: { flexGrow: 1 },
  framedScroll: { padding: 20, justifyContent: "center" },
  panel: { width: "100%", maxWidth: 444, alignSelf: "center", flexGrow: 1, backgroundColor: paper },
  framedPanel: { flexGrow: 0, borderRadius: 29, borderColor: "#91B7FF4F", borderWidth: 1, overflow: "hidden", boxShadow: "0px 20px 70px #04132C70" },
  hero: { flexGrow: 1, backgroundColor: night, overflow: "hidden" },
  photo: { position: "absolute", bottom: 0, left: 0, right: 0 },
  image: { width: "100%", height: "100%" },
  brand: { alignItems: "center", paddingHorizontal: 16, gap: 7 },
  title: { fontFamily: F[4], color: "#FFFFFF", letterSpacing: -2.5, textAlign: "center" },
  titleGold: { color: gold },
  wave: { position: "absolute", bottom: -1, left: 0, right: 0, height: 61 },
  body: { paddingHorizontal: 26, backgroundColor: paper, alignItems: "center" },
  operators: { width: "100%", maxWidth: 320, gap: 11, alignItems: "center" },
  operatorRow: { flexDirection: "row", alignItems: "center", width: "100%" },
  operator: { flexGrow: 1, flexBasis: 0, minHeight: 42, paddingHorizontal: 4, alignItems: "center", justifyContent: "center" },
  divider: { borderLeftWidth: 1, borderRightWidth: 1, borderColor: "#DDE7F3" },
  operatorLogo: { height: 36, maxWidth: "100%" },
  actions: { width: "100%", maxWidth: 320, alignItems: "center", gap: 2, zIndex: 1 },
  start: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12, width: "100%", minHeight: 54, borderRadius: 100, backgroundColor: gold, boxShadow: "0px 6px 16px #BB840C30" },
  demo: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, minHeight: 44, paddingHorizontal: 14 },
  dim: { opacity: 0.68 },
  credit: { minHeight: 44, paddingHorizontal: 16, alignItems: "center", justifyContent: "center", zIndex: 1 },
  bottomFacets: { position: "absolute", bottom: 0, left: 0, right: 0, height: 53 },
});
