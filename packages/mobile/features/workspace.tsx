import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AppState,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import * as LocalAuth from "expo-local-authentication";
import { nativeSms } from "./sms-native";
import { intakeSms } from "./sms-intake";
import { useAssignment, type Assignment } from "./assignment";
import { Supervision } from "./supervision";
import { Login } from "./login";
import { useLedgerSync } from "./ledger-sync";
import { load, store } from "./storage";
import * as NetworkStatus from "expo-network";
import { Dashboard, type Page, type Open } from "./dashboard";
import { NewOperation, Operations, EntryDetails, type Save } from "./operations";
import { TariffGuide } from "./tariff-guide";
import { Accounts, AccountEditor, ClosurePage, Sms } from "./controls";
import { Reports } from "./reports";
import { AlertsPage, AuditPage, Network, Settings } from "./settings";
import {
  C,
  Row,
  T,
  I,
  IconBox,
  IconButton,
  AlertLine,
  Brand,
  Btn,
  Tag,
  type IconName,
} from "./ui";
import { audit, fixture, empty, moment, dateLabel, type Ledger } from "./ledger";
import { logout, refreshSession, sessionExpired, type SessionUser } from "../lib/session";
const labels: Record<Page, [string, IconName]> = {
  home: ["Tableau de bord", "grid-outline"],
  operations: ["Opérations", "swap-horizontal-outline"],
  accounts: ["Soldes & comptes", "layers-outline"],
  sms: ["Rapprochement SMS", "chatbox-ellipses-outline"],
  supervision: ["Supervision", "business-outline"],
  reports: ["Rapports", "bar-chart-outline"],
  settings: ["Paramètres", "settings-outline"],
  closure: ["Clôture journalière", "lock-closed-outline"],
  audit: ["Journal d’audit", "shield-checkmark-outline"],
  network: ["Synchronisation", "cloud-outline"],
  alerts: ["Notifications", "notifications-outline"],
};
const groups: [string, Page[]][] = [
  ["ESPACE DE TRAVAIL", ["home", "operations", "accounts", "sms", "reports"]],
  ["GESTION", ["supervision", "closure", "settings"]],
];
const demoUser: SessionUser = { id: "demo", name: "Tiavina Onja", role: "manager" };
function useOnline() {
  const [online, set] = useState(
    Platform.OS === "web" ? globalThis.navigator?.onLine !== false : true,
  );
  useEffect(() => {
    if (Platform.OS !== "web") {
      const report = (state: NetworkStatus.NetworkState) =>
        set(state.isConnected !== false && state.isInternetReachable !== false);
      NetworkStatus.getNetworkStateAsync()
        .then(report)
        .catch(() => {});
      const sub = NetworkStatus.addNetworkStateListener(report);
      return () => sub.remove();
    }
    const on = () => set(true),
      off = () => set(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);
  return online;
}
function SideNav({
  l,
  page,
  go,
  agent,
  checks,
  manager,
  online,
  supervise,
}: {
  l: Ledger;
  page: Page;
  go: (p: Page) => void;
  agent: string;
  checks: number;
  manager: boolean;
  online: boolean;
  supervise: boolean;
}) {
  return (
    <View style={s.sidebar}>
      <View style={{ paddingHorizontal: 19, paddingTop: 23 }}>
        <Brand />
      </View>
      <View
        style={{
          marginHorizontal: 14,
          marginTop: 26,
          marginBottom: 22,
          backgroundColor: "#F6F8FC",
          borderRadius: 12,
          borderColor: C.border,
          borderWidth: 1,
          padding: 10,
        }}
      >
        <Row gap={8}>
          <IconBox name="storefront-outline" bg="#E7EDF8" color="#345B96" size={32} />
          <View style={{ flex: 1 }}>
            <T size={11} weight={4} lines={1}>
              {l.point}
            </T>
            <T size={10} color={C.muted} lines={1}>
              {l.zone}
            </T>
          </View>
        </Row>
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 12, gap: 18 }}>
        {groups.map(([title, links]) => (
          <View key={title} style={{ gap: 4 }}>
            <T
              size={9}
              weight={4}
              color={C.faint}
              style={{ marginHorizontal: 9, letterSpacing: 1.25, marginBottom: 5 }}
            >
              {title}
            </T>
            {links.filter((x) => x !== "supervision" || supervise).map((x) => (
              <Pressable
                key={x}
                accessibilityRole="button"
                aria-current={page === x ? "page" : undefined}
                onPress={() => go(x)}
                style={({ pressed }) => [
                  {
                    backgroundColor: page === x ? "#E8F0FC" : "transparent",
                    borderRadius: 10,
                    paddingHorizontal: 9,
                    minHeight: 42,
                    justifyContent: "center",
                  },
                  pressed && { opacity: 0.72 },
                ]}
              >
                <Row gap={8}>
                  <I name={labels[x][1]} size={18} color={page === x ? "#2C5BA2" : C.muted} />
                  <T
                    size={11.5}
                    weight={page === x ? 4 : 3}
                    color={page === x ? "#204B8C" : C.muted}
                    style={{ flex: 1 }}
                  >
                    {labels[x][0]}
                  </T>
                  {x === "sms" && checks > 0 && (
                    <Tag label={String(checks)} color="#8D5814" bg="#FFF0D6" />
                  )}
                </Row>
              </Pressable>
            ))}
          </View>
        ))}
      </ScrollView>
      <View style={{ padding: 12, gap: 12 }}>
        <Pressable
          accessibilityRole="button"
          onPress={() => go("network")}
          style={{ borderRadius: 10, backgroundColor: "#F5F8FC", padding: 9 }}
        >
          <Row gap={7}>
            <I
              name={online ? "cloud-done-outline" : "cloud-offline-outline"}
              color={online ? C.green : "#965518"}
              size={16}
            />
            <T size={11} weight={4} color={online ? C.green : "#965518"}>
              {online ? "Stockage local" : "Hors ligne"}
            </T>
          </Row>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => go("settings")}
          style={{ borderTopWidth: 1, borderColor: C.border, paddingTop: 12, paddingHorizontal: 4 }}
        >
          <Row gap={9}>
            <Avatar agent={agent} />
            <View style={{ flex: 1 }}>
              <T size={11} weight={4} lines={1}>
                {agent}
              </T>
              <T size={10} color={C.muted}>
                {manager ? "Responsable" : "Agent"}
              </T>
            </View>
            <I name="chevron-forward" size={13} color={C.faint} />
          </Row>
        </Pressable>
      </View>
    </View>
  );
}
const Avatar = ({ agent }: { agent: string }) => (
  <View
    style={{
      width: 35,
      height: 35,
      borderRadius: 12,
      backgroundColor: "#2D4D78",
      justifyContent: "center",
      alignItems: "center",
    }}
  >
    <T size={12} color="#FFFFFF" weight={4}>
      {agent
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((x) => x[0]?.toUpperCase())
        .join("") || "CP"}
    </T>
  </View>
);
function NavMobile({
  page,
  go,
  add,
  toggle,
}: {
  page: Page;
  go: (p: Page) => void;
  add: () => void;
  toggle: () => void;
}) {
  const pad = useSafeAreaInsets();
  const bar: [Page, string, IconName][] = [
    ["home", "Accueil", "home-outline"],
    ["operations", "Opérations", "swap-horizontal-outline"],
    ["reports", "Rapports", "bar-chart-outline"],
    ["settings", "Plus", "ellipsis-horizontal"],
  ];
  return (
    <View
      style={{
        backgroundColor: C.white,
        borderTopColor: C.border,
        borderTopWidth: 1,
        paddingHorizontal: 7,
        paddingBottom: Math.max(pad.bottom, 5),
      }}
    >
      <Row gap={0} style={{ justifyContent: "space-around" }}>
        {bar.map(([id, t, icon], i) => (
          <React.Fragment key={id}>
            {i === 2 && (
              <View style={{ flex: 1, alignItems: "center" }}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Nouvelle opération"
                  onPress={add}
                  style={{
                    width: 43,
                    height: 43,
                    marginTop: -8,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: C.amber,
                    borderRadius: 13,
                  }}
                >
                  <I name="add" size={25} />
                </Pressable>
                <T size={9} weight={4} style={{ marginTop: 4 }}>
                  Saisir
                </T>
              </View>
            )}
            <Pressable
              accessibilityRole="button"
              onPress={id === "settings" ? toggle : () => go(id)}
              style={{
                flex: 1,
                alignItems: "center",
                paddingTop: 8,
                paddingBottom: 5,
                gap: 3,
                minHeight: 57,
              }}
            >
              <View
                style={{
                  backgroundColor: page === id ? "#EAF1FD" : "transparent",
                  borderRadius: 8,
                  paddingVertical: 3,
                  paddingHorizontal: 10,
                }}
              >
                <I name={icon} size={19} color={page === id ? "#24569C" : C.muted} />
              </View>
              <T size={9} color={page === id ? "#24569C" : C.muted} weight={page === id ? 4 : 3}>
                {t}
              </T>
            </Pressable>
          </React.Fragment>
        ))}
      </Row>
    </View>
  );
}
export default function Workspace({ initialUser, onLogout }: { initialUser?: SessionUser; onLogout: () => void }) {
  const [user, setUser] = useState(initialUser ?? demoUser);
  const online = useOnline();
  const isAgent = user.role === "agent";
  const assignment = useAssignment(user.id, isAgent, online);
  if (isAgent && !assignment.current) return <SafeAreaView style={s.safe}>
    <View style={{flex: 1, width: "100%", maxWidth: 440, alignSelf: "center", justifyContent: "center", padding: 22, gap: 16}}>
      <Brand />
      <T size={24} weight={4}>{assignment.current === undefined || assignment.remote === undefined ? "Vérification de l’affectation" : "Aucun Cash Point attribué"}</T>
      <T color={C.muted}>{online ? "Le responsable doit vous attribuer un Cash Point avant la première saisie." : "Connectez-vous au réseau pour recevoir votre première affectation."}</T>
      {!!assignment.issue && <AlertLine message={assignment.issue} />}
      <Btn title="Réessayer" variant="secondary" disabled={!online} onPress={assignment.retry} />
      <Btn title="Se déconnecter" variant="quiet" onPress={() => { void logout().catch(() => {}); onLogout(); }} />
    </View>
  </SafeAreaView>;
  const current = isAgent ? assignment.current ?? undefined : undefined;
  const target = current && assignment.remote && current.id !== assignment.remote.id ? assignment.remote : undefined;
  return <RegisterWorkspace key={current?.id ?? user.id} initialUser={user} onLogin={setUser} onLogout={onLogout}
    assignment={current} target={target} onTransfer={assignment.choose} assignmentIssue={assignment.issue} online={online} />;
}

function RegisterWorkspace({ initialUser: user, onLogin, onLogout, assignment, target, onTransfer, assignmentIssue, online }: {
  initialUser: SessionUser; onLogin: (user: SessionUser) => void; onLogout: () => void; assignment?: Assignment;
  target?: Assignment; onTransfer: (next: Assignment) => Promise<void>; assignmentIssue: string; online: boolean;
}) {
  const { width } = useWindowDimensions();
  const desktop = width >= 980;
  const wide = width >= 1150;
  const compact = width < 690;
  const [page, setPage] = useState<Page>(() => user.id !== "demo" && user.role === "manager" ? "supervision" : "home");
  const [dialog, setDialog] = useState<Parameters<Open>[0] | { type: "menu" } | null>(null);
  const [l, setLedger] = useState<Ledger>(() => user.id === "demo" ? fixture() : empty());
  const [notice, setNotice] = useState("");
  const [problem, setProblem] = useState("");
  const [ready, setReady] = useState(false);
  const [locked, setLocked] = useState(user.id !== "demo" && Platform.OS !== "web");
  const [unlockError, setUnlockError] = useState("");
  const [authenticating, setAuthenticating] = useState(false);
  const lockStarted = useRef(0);
  const stateRef = useRef<{ ledger: Ledger; scope: string }>({ ledger: l, scope: "demo" });
  const storageWrite = useRef(Promise.resolve());
  const list = useRef<ScrollView>(null);
  const demo = user.id === "demo";
  const manager = user.role === "manager";
  const agent = user.name;
  const now = moment(demo);
  const supervise = !demo && manager;
  const localManager = manager || !!assignment;
  const scope = assignment ? `assignment-${assignment.id}` : demo ? "demo" : `account-${user.ownerId || user.id}`;
  const principal = useRef(user.id);
  principal.current = user.id;
  if (stateRef.current.scope !== scope) stateRef.current = { scope, ledger: l };
  const replace = useCallback((value: Ledger) => { stateRef.current = { scope, ledger: value }; setLedger(value); }, [scope]);
  const lockable = !demo && Platform.OS !== "web";
  const unlock = async () => {
    if (!lockable || authenticating) return;
    setUnlockError(""); setAuthenticating(true);
    try {
      if ((await LocalAuth.getEnrolledLevelAsync()) === LocalAuth.SecurityLevel.NONE) {
        setUnlockError("Configurez un code ou une biométrie dans les paramètres de sécurité du téléphone."); return;
      }
      const result = await LocalAuth.authenticateAsync({ promptMessage: "Déverrouiller Cash Point", cancelLabel: "Annuler", disableDeviceFallback: false, fallbackLabel: "Utiliser le code du téléphone" });
      if (result.success) { lockStarted.current = 0; setLocked(false); }
      else setUnlockError("Le registre reste verrouillé.");
    } catch { setUnlockError("Impossible de vérifier le verrouillage de cet appareil."); }
    finally { setAuthenticating(false); }
  };
  useEffect(() => {
    if (!lockable) return;
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "background") lockStarted.current = Date.now();
      if (state === "active" && lockStarted.current && Date.now() - lockStarted.current > 30000) { setDialog(null); setLocked(true); }
    });
    return () => listener.remove();
  }, [lockable]);
  useEffect(() => {
    let live = true;
    storageWrite.current.catch(() => {}).then(() => load(scope))
      .then((value) => {
        if (live) {
          const ledger = value ?? (demo ? fixture() : empty());
          replace(assignment ? { ...ledger, point: assignment.point, zone: assignment.zone } : ledger);
        }
      })
      .catch(() => {
        if (live)
          setProblem("Le registre local n’a pas pu être chargé. Les écritures sont désactivées.");
      })
      .finally(() => {
        if (live) setReady(true);
      });
    return () => {
      live = false;
    };
  }, [scope, demo, user.id, replace, assignment]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 4500);
    return () => clearTimeout(timer);
  }, [notice]);
  const go = (p: Page) => {
    setPage(p);
    setDialog(null);
    list.current?.scrollTo({ y: 0, animated: false });
  };
  const save: Save = (next, msg) => {
    if (problem || !ready || locked || target || principal.current !== user.id) return;
    const current = stateRef.current.ledger;
    if (current !== l) {
      const onlyAudit = (Object.keys(next) as (keyof Ledger)[]).every((key) => key === "audit" || next[key] === l[key]);
      if (!onlyAudit) { setNotice("Le registre a changé. Vérifiez la dernière écriture avant de réessayer."); return; }
      const audits = new Set(l.audit.map((a) => a.id));
      next = { ...current, audit: [...next.audit.filter((a) => !audits.has(a.id)), ...current.audit] };
    }
    replace(next);
    setNotice("");
    storageWrite.current = storageWrite.current
      .catch(() => {})
      .then(() => store(scope, next))
      .then(() => { if (principal.current === user.id) setNotice(msg); })
      .catch(() => { if (principal.current === user.id) setProblem("L’écriture locale a échoué. Ne poursuivez pas les saisies avant résolution."); });
  };
  const sync = useLedgerSync(scope, l, save, ready && !problem && !locked, online, supervise || !!assignment, assignment?.id);
  const transferring = useRef(false);
  const currentTarget = useRef(target);
  currentTarget.current = target;
  useEffect(() => {
    if (!target) return;
    setDialog(null);
    if (!ready || locked || problem || !online || !sync.hydrated || sync.busy || sync.pending || transferring.current) return;
    transferring.current = true;
    void storageWrite.current.then(async () => {
      if (currentTarget.current?.id === target.id && stateRef.current.ledger === l) await onTransfer(target);
    }).catch(() => setProblem("L’ancien registre n’a pas pu être conservé.")).finally(() => { transferring.current = false; });
  }, [target, ready, locked, problem, online, sync.hydrated, sync.busy, sync.pending, onTransfer, l]);
  const senders = JSON.stringify(l.capturesSms ? (l.smsSources ?? []).map((r) => r.sender) : []);
  useEffect(() => {
    if (!nativeSms || demo || !ready || problem || target) return;
    const module = nativeSms;
    let enabled = true;
    let reading = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    const receipt = async () => {
      if (!enabled || reading || AppState.currentState !== "active") return;
      reading = true;
      try {
        const batch = JSON.parse(await module.pending(scope)) as { items: Parameters<typeof intakeSms>[1]; overflow: boolean };
        if (!enabled || stateRef.current.scope !== scope || (!batch.items.length && !batch.overflow)) return;
        const current = stateRef.current.ledger;
        const next = intakeSms(current, batch.items, batch.overflow, agent, new Date().toISOString());
        if (next !== current) {
          replace(next);
          storageWrite.current = storageWrite.current.then(() => store(scope, next));
          await storageWrite.current;
          if (enabled) setNotice("Réception Android : ouvrez le rapprochement SMS.");
        }
        if (enabled) await module.ack(scope, batch.items.map((x) => x.id), batch.overflow);
      } catch { if (enabled) setProblem("La réception SMS n’a pas pu être enregistrée. Redémarrez le registre pour reprendre."); }
      finally { reading = false; }
    };
    module.configure(scope, JSON.parse(senders)).then(() => {
      if (!enabled || !JSON.parse(senders).length) return;
      void receipt(); timer = setInterval(() => void receipt(), 4000);
    }).catch(() => { if (enabled) setNotice("Configuration de la réception Android indisponible."); });
    return () => { enabled = false; if (timer) clearInterval(timer); };
  }, [senders, demo, ready, problem, scope, agent, replace, target]);
  const open: Open = (x) => { if (!target) setDialog(x); };
  const close = () => setDialog(null);
  const quit = () => {
    if (ready && !problem && !target) {
      const recorded = audit(stateRef.current.ledger, "Déconnexion", "Fin de session", agent, now);
      storageWrite.current = storageWrite.current.catch(() => {}).then(() => store(scope, recorded));
    }
    void logout().catch(() => {});
    onLogout();
  };
  const quitRef = useRef(quit);
  quitRef.current = quit;
  const checks = l.messages.filter((x) => x.state === "pending").length;
  const shared = { l, now, mobile: compact, save, go, open, demo, agent, manager: localManager, userId: user.id };
  const ownEntries = localManager ? l.entries : l.entries.filter((e) => e.authorId === user.id);
  useEffect(() => {
    if (demo) return;
    let active = true;
    const check = () => {
      if (sessionExpired()) { quitRef.current(); return; }
      if (online) void refreshSession().then((valid) => { if (active && valid === false) quitRef.current(); }).catch(() => {});
    };
    const timer = setInterval(check, 60000);
    const resume = AppState.addEventListener("change", (state) => { if (state === "active") check(); });
    check();
    return () => { active = false; clearInterval(timer); resume.remove(); };
  }, [demo, online, user.id]);
  const screen = () => {
    switch (page) {
      case "supervision":
        return supervise ? <Supervision onTeam={() => go("settings")} /> : null;
      case "home":
        return <Dashboard {...shared} wide={wide} visibleEntries={ownEntries} />;
      case "operations":
        return <Operations {...shared} visibleEntries={ownEntries} />;
      case "accounts":
        return <Accounts {...shared} />;
      case "sms":
        return <Sms {...shared} />;
      case "reports":
        return <Reports {...shared} l={{...l, entries: ownEntries}} />;
      case "settings":
        return <Settings {...shared} assigned={!!assignment} supervise={supervise} logout={quit} />;
      case "closure":
        return <ClosurePage {...shared} />;
      case "audit":
        return <AuditPage {...shared} manager={manager} />;
      case "network":
        return <Network {...shared} manager={manager} assigned={!!assignment} sync={sync} />;
      case "alerts":
        return <AlertsPage {...shared} />;
    }
  };
  const title =
    dialog?.type === "new"
      ? "Nouvelle opération"
      : dialog?.type === "entry"
        ? "Détail de l’opération"
        : dialog?.type === "account"
          ? dialog.id === "new"
            ? "Ajouter un compte"
            : "Détail du compte"
          : dialog?.type === "login"
            ? "Connexion professionnelle"
            : dialog?.type === "tariffs"
              ? "Guide tarifaire"
              : "Menu";
  const modal = () => {
    switch (dialog?.type) {
      case "new":
        return <NewOperation {...shared} close={close} initial={dialog.kind} />;
      case "tariffs":
        return <TariffGuide />;
      case "entry":
        if (!ownEntries.some((e) => e.id === dialog.entry.id)) return <AlertLine message="Cette opération n’est pas accessible avec votre profil." />;
        return <EntryDetails {...shared} close={close} initial={dialog.entry} />;
      case "account":
        return (
          <AccountEditor
            {...shared}
            close={close}
            initial={l.accounts.find((x) => x.id === dialog.id)}
          />
        );
      case "login":
        return <Login onLogin={onLogin} />;
      case "menu":
        return (
          <View style={{ gap: 6 }}>
            {(
              [
                "home",
                "operations",
                "accounts",
                "sms",
                "reports",
                "supervision",
                "closure",
                "settings",
                "audit",
                "network",
                "alerts",
              ] as Page[]
            ).filter((p) => p !== "supervision" || supervise).map((p) => (
              <Pressable
                key={p}
                onPress={() => go(p)}
                accessibilityRole="button"
                style={{
                  backgroundColor: page === p ? "#EAF1FD" : "#F7F9FC",
                  borderRadius: 10,
                  padding: 10,
                }}
              >
                <Row>
                  <I name={labels[p][1]} size={18} />
                  <T weight={4} size={13} style={{ flex: 1 }}>
                    {labels[p][0]}
                  </T>
                  {p === "sms" && checks > 0 && (
                    <Tag label={String(checks)} color="#8D5814" bg="#FFF3DD" />
                  )}
                  <I name="chevron-forward" size={15} color={C.muted} />
                </Row>
              </Pressable>
            ))}
          </View>
        );
      default:
        return null;
    }
  };
  if (locked) return <SafeAreaView style={s.safe}>
    <View style={{flex: 1, width: "100%", maxWidth: 440, alignSelf: "center", justifyContent: "center", padding: 22, gap: 16}}>
      <Brand />
      <T size={26} weight={4}>Registre verrouillé</T>
      <T color={C.muted}>Utilisez le code ou la biométrie de votre appareil pour accéder à votre espace professionnel.</T>
      {!!unlockError && <AlertLine message={unlockError} />}
      <Btn title={authenticating ? "Vérification…" : "Déverrouiller"} icon="lock-open-outline" disabled={authenticating} onPress={() => void unlock()} />
      <Btn title="Se déconnecter" variant="quiet" onPress={quit} />
    </View>
  </SafeAreaView>;
  return (
    <SafeAreaView style={s.safe} edges={["top", "left", "right"]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={s.shell}>
          {desktop && <SideNav {...{ l, page, go, agent, checks, manager, online, supervise }} />}
          <View style={{ flex: 1, minWidth: 0 }}>
            <View style={[s.header, { paddingHorizontal: desktop ? 24 : 15 }]}>
              <Row style={{ justifyContent: "space-between", flex: 1 }}>
                {desktop ? (
                  <Row gap={8}>
                    <I name="storefront-outline" color={C.muted} size={16} />
                    <T size={12} color={C.muted}>
                      Mon espace
                    </T>
                    <I name="chevron-forward" size={12} color={C.faint} />
                    <T size={12} weight={4}>
                      {labels[page][0]}
                    </T>
                  </Row>
                ) : (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Accueil Cash Point"
                    onPress={() => go("home")}
                  >
                    <Brand small />
                  </Pressable>
                )}
                <Row gap={compact ? 6 : 9}>
                  {demo && <Tag label="DÉMO" color="#795418" bg="#FFF2D8" dot />}
                  {!online && <Tag label="Hors ligne" color="#8D5814" bg="#FFF2D8" />}
                  {desktop && (
                    <Btn
                      icon="add"
                      title="Nouvelle opération"
                      onPress={() => open({ type: "new" })}
                    />
                  )}
                  <View>
                    <IconButton
                      name="notifications-outline"
                      label="Notifications"
                      onPress={() => go("alerts")}
                    />
                    {checks > 0 && <View pointerEvents="none" style={s.bellDot} />}
                  </View>
                  {!desktop && (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Paramètres du profil"
                      onPress={() => go("settings")}
                    >
                      <Avatar agent={agent} />
                    </Pressable>
                  )}
                </Row>
              </Row>
            </View>
            <ScrollView
              ref={list}
              style={{ flex: 1 }}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{
                paddingHorizontal: desktop ? 24 : 15,
                paddingTop: desktop ? 23 : 17,
                paddingBottom: desktop ? 26 : 22,
              }}
            >
              <View style={{ width: "100%", maxWidth: 1270, alignSelf: "center", gap: 14 }}>
                {problem && <AlertLine message={problem} />}
                {assignment && !target && page === "home" && <Row gap={8}><IconBox name="storefront-outline" size={30} /><T weight={4} style={{ flex: 1 }}>{assignment.point} · {assignment.zone}</T></Row>}
                {target ? <>
                  <AlertLine message={`Nouvelle affectation : ${target.point}. Le registre de ${assignment?.point} est conservé à son point d’origine. Les saisies reprennent après l’envoi des opérations en attente.`} />
                  {!!assignmentIssue && <AlertLine message={assignmentIssue} />}
                  <Network {...shared} manager={false} assigned sync={sync} />
                  <Btn title="Se déconnecter" variant="quiet" onPress={quit} />
                </> : screen()}
                {desktop && page === "home" && (
                  <Row style={{ justifyContent: "space-between", marginTop: 2 }}>
                    <T size={10} color={C.faint}>
                      CASH POINT · {l.zone.toUpperCase()}
                    </T>
                    <T size={10} color={C.faint}>
                      {dateLabel(now)}
                    </T>
                  </Row>
                )}
              </View>
            </ScrollView>
            {notice && (
              <View
                accessibilityLiveRegion="polite"
                style={[s.toast, { bottom: desktop ? 22 : 70 }]}
              >
                <Row gap={8}>
                  <I name="checkmark-circle" color="#9DF1D0" size={20} />
                  <T size={12} color="white" style={{ flexShrink: 1 }}>
                    {notice}
                  </T>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Fermer la notification"
                    onPress={() => setNotice("")}
                  >
                    <I name="close" size={17} color="white" />
                  </Pressable>
                </Row>
              </View>
            )}
            {!desktop && (
              <NavMobile
                {...{ page, go }}
                add={() => open({ type: "new" })}
                toggle={() => setDialog({ type: "menu" })}
              />
            )}
          </View>
        </View>
      </KeyboardAvoidingView>
      <Modal visible={!!dialog} transparent animationType="fade" onRequestClose={close}>
        <SafeAreaView style={{ flex: 1 }}>
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={[
              s.overlay,
              { justifyContent: compact ? "flex-end" : "center", padding: compact ? 0 : 16 },
            ]}
          >
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={close}
              accessibilityLabel="Fermer la fenêtre"
            />
            <View
              style={[
                s.dialog,
                {
                  borderBottomLeftRadius: compact ? 0 : 21,
                  borderBottomRightRadius: compact ? 0 : 21,
                  maxHeight: compact ? "95%" : "90%",
                },
              ]}
              accessibilityViewIsModal
            >
              <Row style={s.dialogHead}>
                <View style={{ flex: 1 }}>
                  <T size={9} weight={4} color="#4F6690" style={{ letterSpacing: 1.4 }}>
                    CASH POINT
                  </T>
                  <T size={21} weight={4} style={{ letterSpacing: -0.7 }}>
                    {title}
                  </T>
                </View>
                <IconButton name="close" label="Fermer" onPress={close} />
              </Row>
              <ScrollView
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ padding: 18, paddingTop: 13 }}
                style={{ flexGrow: 0 }}
              >
                {modal()}
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.white },
  shell: { flex: 1, flexDirection: "row", backgroundColor: C.bg },
  sidebar: {
    width: 218,
    backgroundColor: C.white,
    borderRightWidth: 1,
    borderRightColor: C.border,
  },
  header: {
    height: 66,
    borderBottomWidth: 1,
    borderColor: C.border,
    backgroundColor: C.white,
    justifyContent: "center",
  },
  bellDot: {
    position: "absolute",
    right: 9,
    top: 9,
    width: 7,
    height: 7,
    borderRadius: 6,
    backgroundColor: "#F0AF36",
    borderColor: "white",
    borderWidth: 1,
  },
  toast: {
    position: "absolute",
    right: 13,
    left: 13,
    maxWidth: 420,
    borderRadius: 11,
    padding: 11,
    backgroundColor: C.navy,
    alignSelf: "center",
    zIndex: 4,
  },
  overlay: { flex: 1, backgroundColor: "#0A193A80", alignItems: "center" },
  dialog: {
    width: "100%",
    maxWidth: 560,
    backgroundColor: C.white,
    borderTopLeftRadius: 21,
    borderTopRightRadius: 21,
    overflow: "hidden",
    shadowColor: "#12284A",
    shadowOpacity: 0.19,
    shadowRadius: 30,
    elevation: 14,
  },
  dialogHead: {
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderColor: C.border,
    backgroundColor: "#FBFCFF",
  },
});
