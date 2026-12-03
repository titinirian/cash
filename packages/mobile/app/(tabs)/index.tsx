import { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getMeta, setMeta } from "../../features/storage";
import { Welcome } from "../../features/welcome";
import Workspace, { Login } from "../../features/workspace";
import { Brand, C, Card, T } from "../../features/ui";
import { restore, type SessionUser } from "../../lib/session";

const welcomeKey = "welcome-seen";
type Screen = { name: "loading" | "welcome" | "login" | "demo" } | { name: "workspace"; user: SessionUser };

export default function CashPoint() {
  const [screen, setScreen] = useState<Screen>({ name: "loading" });
  const [starting, setStarting] = useState(false);
  const saving = useRef(false);
  const openLogin = () => setScreen({ name: "login" });

  useEffect(() => {
    let active = true;
    void Promise.all([
      getMeta<boolean>(welcomeKey).catch(() => true),
      restore().catch(() => null),
    ]).then(([seen, user]) => {
      if (!active) return;
      setScreen(user ? { name: "workspace", user } : { name: seen === true ? "login" : "welcome" });
    });
    return () => { active = false; };
  }, []);

  async function start(destination: "login" | "demo") {
    if (saving.current) return;
    saving.current = true;
    setStarting(true);
    try { await setMeta(welcomeKey, true); }
    catch { /* Ne pas bloquer l’accès si le stockage local est indisponible. */ }
    finally {
      saving.current = false;
      setStarting(false);
      setScreen({ name: destination });
    }
  }

  if (screen.name === "loading") return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  if (screen.name === "welcome") return <Welcome start={() => void start("login")} showDemo={() => void start("demo")} starting={starting} />;
  if (screen.name === "demo") return <Workspace onLogout={openLogin} />;
  if (screen.name === "workspace") return <Workspace initialUser={screen.user} onLogout={openLogin} />;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 18 }}>
          <View style={{ width: "100%", maxWidth: 456, alignSelf: "center", gap: 16 }}>
            <Brand />
            <Card style={{ padding: 19, gap: 14 }}>
              <View style={{ gap: 4 }}>
                <T size={24} weight={4} style={{ letterSpacing: -0.75 }}>Connexion professionnelle</T>
                <T size={13} color={C.muted}>Connectez-vous pour accéder au registre de votre point.</T>
              </View>
              <Login
                onLogin={(user) => setScreen({ name: "workspace", user })}
                onBack={() => setScreen({ name: "welcome" })}
              />
            </Card>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
