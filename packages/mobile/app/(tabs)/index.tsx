import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { getMeta, setMeta } from "../../features/storage";
import { Welcome } from "../../features/welcome";
import Workspace from "../../features/workspace";
import { LoginScreen } from "../../features/login";
import { C } from "../../features/ui";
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
  return <LoginScreen
    onLogin={(user) => setScreen({ name: "workspace", user })}
    onBack={() => setScreen({ name: "welcome" })}
  />;
}
