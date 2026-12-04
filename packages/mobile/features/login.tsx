import { useRef, useState } from "react";
import { ActivityIndicator, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions, type TextInputProps } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { login, type SessionUser } from "../lib/session";
import { AlertLine, Btn, F, Field, I, Row, T, type IconName } from "./ui";
import { Wallet } from "./wallet-brand";

const blue = "#0648C6";
const ink = "#0B2555";
const hint = "#53647E";
const paper = "#FCFDFF";
const pilotMessage = "Connexion réservée aux comptes provisionnés. N’utilisez pas de données réelles avant la validation du pilote.";
type LoginProps = { onLogin: (user: SessionUser) => void; onBack?: () => void };

function LoginField({ icon, label, trailing, ...props }: TextInputProps & { icon: IconName; label: string; trailing?: React.ReactNode }) {
  const [focused, setFocused] = useState(false);
  return <View style={s.fieldGroup}>
    <T size={12} weight={4} color={ink}>{label}</T>
    <View style={[s.field, focused && s.fieldFocused]}>
    <View style={s.fieldIcon}><I name={icon} color={ink} size={21} /></View>
    <TextInput
      {...props}
      accessibilityLabel={label}
      placeholder={label === "Adresse e-mail" ? "nom@exemple.mg" : "Saisissez votre mot de passe"}
      placeholderTextColor={hint}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={s.input}
    />
    {trailing}
    </View>
  </View>;
}

export function Login({ onLogin, onBack }: LoginProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const [reveal, setReveal] = useState(false);
  const [err, setErr] = useState("");
  const submit = async () => {
    if (submitting.current || !email.trim() || !password) return;
    submitting.current = true;
    setBusy(true);
    setErr("");
    try {
      onLogin(await login(email.trim(), password));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Connexion indisponible.");
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };
  const emailProps = { label: "Adresse e-mail", value: email, onChangeText: setEmail, autoCapitalize: "none", autoComplete: "email", keyboardType: "email-address" } as const;
  const passwordProps = {
    label: "Mot de passe", value: password, onChangeText: setPassword, secureTextEntry: !reveal,
    autoCapitalize: "none", autoComplete: "current-password", onSubmitEditing: () => { if (email && password && !busy) void submit(); },
  } as const;
  const revealTitle = reveal ? "Masquer le mot de passe" : "Afficher le mot de passe";
  const submitTitle = busy ? "Connexion…" : "Se connecter";
  const disabled = !email.trim() || !password || busy;

  // Le formulaire utilisé dans la boîte de dialogue garde sa présentation d’origine.
  if (!onBack) return <View style={{ gap: 13 }}>
    <AlertLine message={pilotMessage} />
    <Field {...emailProps} placeholder="nom@exemple.mg" />
    <Field {...passwordProps} />
    <Btn title={revealTitle} variant="quiet" onPress={() => setReveal(!reveal)} />
    {!!err && <AlertLine message={err} />}
    <Btn title={submitTitle} icon="log-in-outline" disabled={disabled} onPress={() => void submit()} />
  </View>;

  return <View style={s.form}>
    <View style={s.formTitle}>
      <Row gap={7}><View style={s.goldMark} /><T size={10} weight={4} color="#345A93" style={{ letterSpacing: 1.5 }}>ESPACE PROFESSIONNEL</T></Row>
      <Text accessibilityRole="header" style={s.heading}>Connexion professionnelle</Text>
      <T size={13} color={hint}>Accédez au registre de votre Cash Point.</T>
    </View>
    <View style={s.fields}>
      <LoginField icon="person-outline" {...emailProps} />
      <LoginField icon="lock-closed-outline" {...passwordProps} trailing={
        <Pressable accessibilityRole="button" accessibilityLabel={revealTitle} onPress={() => setReveal(!reveal)} style={s.eye}>
          <I name={reveal ? "eye-outline" : "eye-off-outline"} color={hint} size={20} />
        </Pressable>
      } />
    </View>
    {!!err && <AlertLine message={err} />}
    <Pressable accessibilityRole="button" accessibilityLabel={submitTitle} accessibilityState={{ disabled, busy }} disabled={disabled} onPress={() => void submit()} style={({ pressed }) => [s.submit, disabled && s.submitDisabled, pressed && s.pressed]}>
      <T size={16} weight={4} color="#FFFFFF">{submitTitle}</T>
      <View style={s.submitIcon}>{busy ? <ActivityIndicator size="small" color="#FFFFFF" /> : <I name="arrow-forward" size={19} color="#FFFFFF" />}</View>
    </Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel="Retour à la présentation" disabled={busy} onPress={() => { if (!submitting.current) onBack(); }} style={({ pressed }) => [s.back, pressed && s.pressed]}>
      <I name="arrow-back" size={16} color="#244E92" /><T size={13} weight={3} color="#244E92">Retour à la présentation</T>
    </Pressable>
    <View style={s.note}>
      <I name="information-circle-outline" color={hint} size={16} />
      <T color={hint} size={11} style={s.noteText}>{pilotMessage}</T>
    </View>
  </View>;
}

function Landscape({ wide }: { wide?: boolean }) {
  return <View pointerEvents="none" style={[s.landscape, wide && s.landscapeWide]}>
    <Svg aria-hidden width="100%" height="100%" viewBox="0 0 430 130" preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
      <Defs><LinearGradient id="loginMountain" x1="0%" y1="0%" x2="0%" y2="100%"><Stop offset="0" stopColor="#BCD4FB"/><Stop offset="1" stopColor="#F1F6FF"/></LinearGradient></Defs>
      <Path d="M0 72L100 45L165 59L226 34L309 61L374 47L430 68V130H0Z" fill="#EBF3FF" />
      <Path d="M0 92L82 68L130 77L264 18L331 57L371 67L430 99V130H0Z" fill="url(#loginMountain)" />
    </Svg>
    <Image source={require("../assets/welcome-rova.png")} accessible={false} resizeMode="cover" style={[s.landscapePhoto, wide && s.landscapePhotoWide]} />
    <Svg aria-hidden width="100%" height={wide ? 40 : 43} style={[s.landscapeFade, { bottom: wide ? 177 : 72 }]}>
      <Defs><LinearGradient id="loginImageFade" x1="0%" y1="0%" x2="0%" y2="100%"><Stop offset="0" stopColor={wide ? "#EAF2FE" : paper} /><Stop offset="1" stopColor={wide ? "#EAF2FE" : paper} stopOpacity="0" /></LinearGradient></Defs>
      <Rect width="100%" height="100%" fill="url(#loginImageFade)" />
    </Svg>
    <View style={s.photoCredit}><T color="#FFFFFF" size={9}>Photo : Rjveve · CC BY-SA 4.0</T></View>
  </View>;
}

export function LoginScreen(props: LoginProps & { onBack: () => void }) {
  const { width, height } = useWindowDimensions();
  const wide = width >= 880;
  const framed = width >= 540;
  const compact = height < 760;
  return <SafeAreaView style={[s.safe, framed && s.framedSafe]}>
    <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[s.scroll, framed && s.framedScroll]}>
        <View style={[s.panel, framed && s.framedPanel, wide && s.panelWide]}>
          <View style={[s.brand, wide && s.brandWide, compact && !wide && s.brandCompact]}>
            <View pointerEvents="none" style={StyleSheet.absoluteFill}><Svg aria-hidden width="100%" height="100%" viewBox="0 0 410 520" preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
              <Defs><LinearGradient id="loginBrandWash" x1="100%" y1="0%" x2="15%" y2="100%"><Stop offset="0" stopColor="#DCEBFF"/><Stop offset="1" stopColor={wide ? "#EFF5FE" : paper}/></LinearGradient></Defs>
              <Rect width="410" height="520" fill="url(#loginBrandWash)" />
              <Path d="M322 0H410V112L246 258Z M0 354L191 217L111 409L0 491Z" fill="#BCD7FB" opacity="0.22" />
              <Path d="M283 0L205 256M319 0L231 279M0 419L148 310" stroke="#FFFFFF" strokeWidth="1.5" opacity="0.8" />
            </Svg></View>
            <View style={s.wallet}><Wallet size={wide ? 157 : compact ? 78 : 103} blue /></View>
            <Text style={[s.wordmark, { fontSize: wide ? 48 : compact ? 31 : 38 }]}>Cash <Text style={s.gold}>Point</Text></Text>
            <T size={compact && !wide ? 12 : 14} weight={3} color={ink} style={s.tagline}>Votre partenaire de gestion</T>
            {wide && <Landscape wide />}
          </View>
          <View style={[s.formSide, wide && s.formSideWide]}><Login {...props} /></View>
          {!wide && <Landscape />}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

const s = StyleSheet.create({
  flex: { flex: 1 },
  safe: { flex: 1, backgroundColor: paper },
  framedSafe: { backgroundColor: "#EAF1FC" },
  scroll: { flexGrow: 1 },
  framedScroll: { justifyContent: "center", padding: 20 },
  panel: { width: "100%", maxWidth: 430, alignSelf: "center", flexGrow: 1, backgroundColor: paper },
  framedPanel: { flexGrow: 0, borderRadius: 29, borderWidth: 1, borderColor: "#D0DFF7", overflow: "hidden", boxShadow: "0px 18px 54px #193D7024" },
  panelWide: { maxWidth: 916, flexDirection: "row", minHeight: 580 },
  brand: { alignItems: "center", justifyContent: "flex-start", paddingHorizontal: 20, paddingTop: 12, paddingBottom: 17, overflow: "hidden" },
  brandCompact: { paddingTop: 6, paddingBottom: 11 },
  brandWide: { width: "43%", paddingTop: 47, paddingBottom: 0 },
  formSide: { width: "100%", paddingTop: 15 },
  formSideWide: { width: "57%", justifyContent: "center", padding: 22 },
  wallet: { position: "relative", zIndex: 1 },
  wordmark: { color: ink, fontFamily: F[4], letterSpacing: -1.9, textAlign: "center" },
  gold: { color: "#AC6500" },
  tagline: { textAlign: "center", marginTop: 3 },
  form: { marginHorizontal: 24, gap: 12 },
  formTitle: { gap: 3, marginBottom: 4 },
  goldMark: { width: 14, height: 3, borderRadius: 2, backgroundColor: "#E9A91D" },
  heading: { color: ink, fontFamily: F[4], fontSize: 26, letterSpacing: -0.85 },
  fields: { gap: 10 },
  fieldGroup: { gap: 4 },
  field: { flexDirection: "row", alignItems: "center", minHeight: 54, borderRadius: 15, borderWidth: 1, borderColor: "#BBCBE3", backgroundColor: "#FFFFFF", paddingLeft: 13 },
  fieldFocused: { borderColor: blue, backgroundColor: "#F7FAFF", boxShadow: "0px 0px 0px 2px #2A68DB33" },
  fieldIcon: { width: 31, alignItems: "flex-start" },
  input: { flex: 1, minWidth: 0, minHeight: 52, paddingVertical: 9, paddingRight: 12, fontSize: 15, fontFamily: F[2], color: ink, ...Platform.select({ web: { outlineWidth: 0 } }) },
  eye: { alignItems: "center", justifyContent: "center", width: 44, minHeight: 48, marginRight: 2 },
  submit: { alignItems: "center", justifyContent: "center", minHeight: 53, padding: 10, borderRadius: 99, backgroundColor: blue, boxShadow: "0px 5px 12px #0648C626" },
  submitDisabled: { backgroundColor: "#426AAD", boxShadow: "none" },
  submitIcon: { position: "absolute", right: 16, top: 0, bottom: 0, justifyContent: "center" },
  pressed: { opacity: 0.75 },
  back: { alignSelf: "center", flexDirection: "row", alignItems: "center", justifyContent: "center", minHeight: 44, paddingHorizontal: 12, gap: 7 },
  note: { flexDirection: "row", gap: 7, alignItems: "flex-start", borderTopWidth: 1, borderColor: "#DFE8F5", paddingTop: 9 },
  noteText: { flex: 1 },
  landscape: { flexGrow: 1, minHeight: 117, marginTop: 8, overflow: "hidden" },
  landscapeWide: { alignSelf: "stretch", marginHorizontal: -20, marginTop: 33, minHeight: 240 },
  landscapePhoto: { position: "absolute", width: "100%", height: 115, bottom: 0 },
  landscapePhotoWide: { height: 217 },
  landscapeFade: { position: "absolute", left: 0, right: 0 },
  photoCredit: { position: "absolute", right: 8, bottom: 5, borderRadius: 4, backgroundColor: "#0B2555DB", paddingHorizontal: 5, paddingVertical: 1 },
});
