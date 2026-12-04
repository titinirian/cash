import Svg, { Circle, Defs, LinearGradient, Path, Stop } from "react-native-svg";

const gold = "#FFC52A";

export function Wallet({ size, blue = false }: { size: number; blue?: boolean }) {
  const goldId = blue ? "loginGold" : "welcomeGold";
  const bodyId = blue ? "loginWallet" : "welcomeWallet";
  return <Svg accessibilityElementsHidden aria-hidden width={size} height={Math.round(size * 0.82)} viewBox="0 0 176 144">
    <Defs>
      <LinearGradient id={goldId} x1="0%" y1="0%" x2="90%" y2="100%">
        <Stop offset="0" stopColor="#FFEB7D" />
        <Stop offset="0.6" stopColor={gold} />
        <Stop offset="1" stopColor="#FF9B19" />
      </LinearGradient>
      <LinearGradient id={bodyId} x1="0%" y1="0%" x2="100%" y2="100%">
        <Stop offset="0" stopColor={blue ? "#1A52AD" : "#FFFFFF"} />
        <Stop offset="1" stopColor={blue ? "#082C6E" : "#DDEBFF"} />
      </LinearGradient>
    </Defs>
    <Path d="M46 82C18 94 12 114 24 124C40 137 94 134 135 110C105 126 55 130 37 121C20 113 31 93 46 82Z" fill={`url(#${goldId})`} opacity="0.55" />
    <Path d="M57 114L43 54Q41 45 50 42L107 25Q115 23 118 32L123 48" stroke={blue ? "#0A306D" : "#E4EEFF"} strokeWidth="9" strokeLinejoin="round" strokeLinecap="round" fill="none" />
    <Path d="M57 66Q55 59 63 57L118 42Q128 39 131 49L143 99Q145 107 137 109L80 124Q71 126 68 117Z" fill={`url(#${bodyId})`} />
    <Path d="M139 61L120 66C103 70 107 91 125 86L144 81Q149 80 148 75L146 66Q145 60 139 61Z" fill={blue ? "#123E88" : "#F8FBFF"} stroke={blue ? "#EDF4FF" : "#15366C"} strokeWidth="3" />
    <Circle cx="120" cy="76" r="3.5" fill={blue ? "#E6F0FF" : "#2458A0"} />
    <Path d="M134 40Q141 42 144 49M137 27Q151 31 157 46M140 14Q161 20 168 43" fill="none" stroke={gold} strokeWidth="4.5" strokeLinecap="round" />
    <Path d="M45 81C14 98 21 120 52 123C89 127 135 109 166 91C146 117 95 137 55 137C11 137 1 108 30 89C35 86 40 83 45 81Z" fill={`url(#${goldId})`} />
    <Path d="M31 92C12 109 22 124 51 126C85 129 119 118 147 105C122 124 79 136 49 133C16 130 9 111 31 92Z" fill="#FFF08D" opacity="0.55" />
  </Svg>;
}
