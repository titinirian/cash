import React from "react";
import {
  View,
  Text,
  Pressable,
  TextInput,
  ScrollView,
  StyleSheet,
  type ViewStyle,
  type TextStyle,
  type TextInputProps,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Svg, { Path, Circle, Defs, LinearGradient, Stop, Line } from "react-native-svg";
import { ar, kinds, statuses, accountName, type Entry, type Ledger, type Status } from "./ledger";
export const C = {
  bg: "#F5F7FB",
  white: "#FFFFFF",
  ink: "#142744",
  navy: "#101E36",
  blue: "#153864",
  muted: "#596B84",
  faint: "#75849B",
  border: "#E5EAF2",
  amber: "#FFC64C",
  green: "#087B60",
};
export const F = [
  "Manrope_400Regular",
  "Manrope_500Medium",
  "Manrope_600SemiBold",
  "Manrope_700Bold",
  "Manrope_800ExtraBold",
];
export function T({
  children,
  size = 14,
  weight = 2,
  color = C.ink,
  style,
  lines,
}: {
  children: React.ReactNode;
  size?: number;
  weight?: number;
  color?: string;
  style?: TextStyle;
  lines?: number;
}) {
  return (
    <Text
      numberOfLines={lines}
      style={[
        { fontFamily: F[weight], fontSize: size, color, lineHeight: Math.ceil(size * 1.38) },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
export type IconName = React.ComponentProps<typeof Ionicons>["name"];
export const I = ({
  name,
  size = 20,
  color = C.ink,
}: {
  name: IconName;
  size?: number;
  color?: string;
}) => <Ionicons name={name} size={size} color={color} accessible={false} aria-hidden />;
export const Row = ({
  children,
  style,
  gap = 10,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
  gap?: number;
}) => <View style={[{ flexDirection: "row", alignItems: "center", gap }, style]}>{children}</View>;
export const Card = ({ children, style }: { children: React.ReactNode; style?: ViewStyle }) => (
  <View style={[s.card, style]}>{children}</View>
);
export const Tag = ({
  label,
  color = C.muted,
  bg = "#EEF2F8",
  dot = false,
}: {
  label: string;
  color?: string;
  bg?: string;
  dot?: boolean;
}) => (
  <Row
    gap={5}
    style={{
      alignSelf: "flex-start",
      backgroundColor: bg,
      borderRadius: 20,
      paddingHorizontal: 9,
      paddingVertical: 4,
    }}
  >
    {dot && <View style={{ width: 5, height: 5, borderRadius: 5, backgroundColor: color }} />}
    <T size={10} weight={4} color={color}>
      {label}
    </T>
  </Row>
);
export function IconBox({
  name,
  bg = "#EDF3FD",
  color = C.ink,
  size = 40,
}: {
  name: IconName;
  bg?: string;
  color?: string;
  size?: number;
}) {
  return (
    <View
      style={{
        height: size,
        width: size,
        borderRadius: size * 0.29,
        backgroundColor: bg,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <I name={name} color={color} size={Math.round(size * 0.5)} />
    </View>
  );
}
export function IconButton({
  name,
  label,
  onPress,
  style,
}: {
  name: IconName;
  label: string;
  onPress: () => void;
  style?: ViewStyle;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [s.iconButton, style, pressed && { opacity: 0.67 }]}
    >
      <I name={name} size={19} />
    </Pressable>
  );
}
export function Btn({
  title,
  icon,
  onPress,
  variant = "primary",
  disabled = false,
  style,
}: {
  title: string;
  icon?: IconName;
  onPress: () => void;
  variant?: "primary" | "secondary" | "quiet" | "danger";
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const fill =
    variant === "primary"
      ? C.amber
      : variant === "secondary"
        ? C.white
        : variant === "danger"
          ? "#FCECEF"
          : "transparent";
  const tint = variant === "danger" ? "#A43F4F" : C.ink;
  return (
    <Pressable
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      style={({ pressed }) => [
        s.btn,
        { backgroundColor: fill, borderColor: variant === "secondary" ? C.border : "transparent" },
        style,
        (pressed || disabled) && { opacity: disabled ? 0.45 : 0.75 },
      ]}
    >
      {icon && <I name={icon} color={tint} size={17} />}
      <T size={13} weight={4} color={tint}>
        {title}
      </T>
    </Pressable>
  );
}
export function TextLink({
  title,
  onPress,
  icon = "arrow-forward",
}: {
  title: string;
  onPress: () => void;
  icon?: IconName;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={{ minHeight: 38, justifyContent: "center" }}
    >
      <Row gap={6}>
        <T size={12} weight={4} color="#315A96">
          {title}
        </T>
        <I name={icon} color="#315A96" size={14} />
      </Row>
    </Pressable>
  );
}
export function Section({
  title,
  kicker,
  action,
}: {
  title: string;
  kicker?: string;
  action?: React.ReactNode;
}) {
  return (
    <Row style={{ justifyContent: "space-between", marginBottom: 12, minHeight: 31 }}>
      <View style={{ flexShrink: 1 }}>
        {kicker && (
          <T size={10} weight={4} color={C.faint} style={{ letterSpacing: 1.25 }}>
            {kicker}
          </T>
        )}
        <T size={18} weight={4} style={{ letterSpacing: -0.55 }}>
          {title}
        </T>
      </View>
      {action}
    </Row>
  );
}
export function PageTitle({
  eyebrow,
  title,
  subtitle,
  action,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  action?: React.ReactNode;
}) {
  return (
    <Row
      style={{ justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12 }}
    >
      <View style={{ flexShrink: 1 }}>
        <T size={10} weight={4} color="#4B6285" style={{ letterSpacing: 1.8 }}>
          {eyebrow}
        </T>
        <T size={32} weight={4} style={{ letterSpacing: -1.55, marginTop: 3 }}>
          {title}
        </T>
        <T size={13} color={C.muted} style={{ marginTop: 4 }}>
          {subtitle}
        </T>
      </View>
      {action}
    </Row>
  );
}
export function Field({
  label,
  style,
  ...props
}: TextInputProps & { label: string; style?: TextStyle }) {
  return (
    <View style={{ gap: 6 }}>
      <T size={12} weight={4}>
        {label}
      </T>
      <TextInput
        placeholderTextColor="#75839A"
        accessibilityLabel={label}
        {...props}
        style={[s.input, props.multiline && { minHeight: 82, textAlignVertical: "top" }, style]}
      />
    </View>
  );
}
export function Chips({
  items,
  value,
  onChange,
}: {
  items: { id: string; label: string }[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ gap: 7 }}
    >
      {items.map((o) => (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: value === o.id }}
          key={o.id}
          onPress={() => onChange(o.id)}
          style={{
            paddingHorizontal: 12,
            minHeight: 36,
            justifyContent: "center",
            borderWidth: 1,
            borderColor: o.id === value ? "#C9D8ED" : C.border,
            borderRadius: 10,
            backgroundColor: o.id === value ? "#EAF1FC" : C.white,
          }}
        >
          <T size={12} weight={o.id === value ? 4 : 2} color={o.id === value ? C.blue : C.muted}>
            {o.label}
          </T>
        </Pressable>
      ))}
    </ScrollView>
  );
}
export function Empty({
  title,
  body,
  icon = "file-tray-outline",
}: {
  title: string;
  body: string;
  icon?: IconName;
}) {
  return (
    <View style={{ alignItems: "center", paddingVertical: 28, paddingHorizontal: 18, gap: 7 }}>
      <IconBox name={icon} />
      <T weight={4}>{title}</T>
      <T size={12} color={C.muted} style={{ textAlign: "center" }}>
        {body}
      </T>
    </View>
  );
}
export function AlertLine({ message, tone = "warn" }: { message: string; tone?: "warn" | "ok" }) {
  return (
    <Row
      style={{
        alignItems: "flex-start",
        borderRadius: 11,
        backgroundColor: tone === "ok" ? "#EAF8F0" : "#FFF3DF",
        padding: 11,
      }}
    >
      <I
        name={tone === "ok" ? "checkmark-circle-outline" : "information-circle-outline"}
        size={17}
        color={tone === "ok" ? "#087B60" : "#8D5814"}
      />
      <View style={{ flex: 1 }}>
        <T size={12} weight={3} color={tone === "ok" ? "#087B60" : "#8D5814"}>
          {message}
        </T>
      </View>
    </Row>
  );
}
export function StatusTag({ status }: { status: Status }) {
  const [label, color, bg] = statuses[status];
  return <Tag label={label} color={color} bg={bg} dot />;
}
export function EntryRow({
  item,
  l,
  onPress,
  mobile = false,
  last = false,
}: {
  item: Entry;
  l: Ledger;
  onPress: () => void;
  mobile?: boolean;
  last?: boolean;
}) {
  const k = kinds[item.kind];
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        {
          paddingVertical: 12,
          paddingHorizontal: mobile ? 13 : 17,
          borderBottomWidth: last ? 0 : 1,
          borderColor: C.border,
          backgroundColor: pressed ? "#F5F8FD" : C.white,
        },
      ]}
    >
      <Row gap={10}>
        <IconBox name={k.icon} color={k.color} bg={k.bg} size={37} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <T size={13} weight={4} lines={1}>
            {k.title}
          </T>
          <T size={11} color={C.muted} lines={1}>
            {mobile
              ? `${accountName(l, item.account)} · ${new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" }).format(new Date(item.date))}`
              : item.ref || "Sans référence"}
          </T>
        </View>
        {!mobile && (
          <T size={12} weight={2} style={{ flex: 0.9 }} lines={1}>
            {accountName(l, item.account)}
          </T>
        )}
        <View
          style={
            mobile ? { alignItems: "flex-end", gap: 4 } : { flex: 0.9, alignItems: "flex-start" }
          }
        >
          {mobile && (
            <T size={13} weight={4} style={{ fontVariant: ["tabular-nums"] }}>
              {ar(item.amount)}
            </T>
          )}
          <StatusTag status={item.status} />
        </View>
        {!mobile && (
          <T
            size={13}
            weight={4}
            style={{ flex: 0.82, textAlign: "right", fontVariant: ["tabular-nums"] }}
          >
            {ar(item.amount)}
          </T>
        )}
      </Row>
    </Pressable>
  );
}
export function Brand({ small = false }: { small?: boolean }) {
  return (
    <Row gap={10}>
      <View
        style={{
          width: small ? 35 : 39,
          height: small ? 35 : 39,
          borderRadius: 12,
          backgroundColor: C.amber,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <I name="wallet-outline" color={C.navy} size={23} />
      </View>
      <View>
        <T size={small ? 16 : 18} weight={4} style={{ letterSpacing: -0.5 }}>
          Cash Point
        </T>
        {!small && (
          <T size={9} color={C.faint} weight={4} style={{ letterSpacing: 1.5 }}>
            GESTION MOBILE MONEY
          </T>
        )}
      </View>
    </Row>
  );
}
export function Topography() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" viewBox="0 0 720 190" preserveAspectRatio="xMaxYMid slice">
        <Defs>
          <LinearGradient id="hero-fade" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#112441" />
            <Stop offset="1" stopColor="#214779" />
          </LinearGradient>
        </Defs>
        <Path d="M0 0H720V190H0Z" fill="url(#hero-fade)" />
        {Array.from({ length: 12 }, (_, i) => (
          <Path
            key={i}
            d={`M ${250 + i * 13} 214 C ${400 + i * 8} ${220 - i * 4} ${365 + i * 16} ${32 - i * 3} ${493 + i * 14} ${54 - i * 11} S ${621 + i * 8} ${190 - i * 5} ${738 + i * 8} ${71 - i * 10}`}
            stroke="#86AEE7"
            strokeWidth="1"
            opacity={0.12 + (i % 3) * 0.03}
            fill="none"
          />
        ))}
      </Svg>
    </View>
  );
}
export function Spark({ values }: { values: number[] }) {
  const max = Math.max(...values, 1) * 1.12;
  const dots = values.map((n, i) => [
    14 + i * (254 / Math.max(1, values.length - 1)),
    90 - (n / max) * 68,
  ]);
  const line = dots.map(([x, y], i) => `${i ? "L" : "M"} ${x} ${y}`).join(" ");
  const end = dots.at(-1);
  return (
    <Svg width="100%" height={96} viewBox="0 0 284 98" preserveAspectRatio="none">
      <Defs>
        <LinearGradient id="spark-fill" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#CFE0FC" stopOpacity=".88" />
          <Stop offset="1" stopColor="#EAF2FE" stopOpacity=".24" />
        </LinearGradient>
      </Defs>
      {[24, 48, 72, 94].map((y) => (
        <Line key={y} x1="10" x2="274" y1={y} y2={y} stroke="#E6EDF6" strokeDasharray="4 4" />
      ))}
      {end && (
        <>
          <Path d={`${line} L ${end[0]} 94 L 14 94 Z`} fill="url(#spark-fill)" />
          <Path
            d={line}
            fill="none"
            stroke="#3268CA"
            strokeWidth="2.4"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {dots.map(([x, y], i) => (
            <Circle
              key={i}
              cx={x}
              cy={y}
              r={i === dots.length - 1 ? 4.3 : 2.4}
              strokeWidth="1.7"
              stroke="#3268CA"
              fill="white"
            />
          ))}
        </>
      )}
    </Svg>
  );
}
const s = StyleSheet.create({
  card: {
    backgroundColor: C.white,
    borderColor: C.border,
    borderWidth: 1,
    borderRadius: 17,
    overflow: "hidden",
  },
  input: {
    minHeight: 45,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#DFE6F0",
    backgroundColor: C.white,
    fontFamily: F[2],
    fontSize: 14,
    color: C.ink,
  },
  btn: {
    borderRadius: 11,
    borderWidth: 1,
    minHeight: 43,
    paddingHorizontal: 13,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  iconButton: {
    width: 43,
    height: 43,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.white,
    borderColor: C.border,
    borderWidth: 1,
    borderRadius: 11,
  },
});
