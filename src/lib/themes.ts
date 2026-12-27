import type { ThemeId, FontChoice, CustomThemeConfig } from "@/types/models";

export interface ThemePalette {
  id: ThemeId;
  nameAr: string;
  nameEn: string;
  nameFr: string;
  isDarkDefault: boolean;
  isPremium: boolean;
  light: {
    bg: string;
    surface: string;
    surfaceAlt: string;
    primary: string;
    primaryText: string;
    secondary: string;
    accent: string;
    text: string;
    muted: string;
    border: string;
  };
  dark: {
    bg: string;
    surface: string;
    surfaceAlt: string;
    primary: string;
    primaryText: string;
    secondary: string;
    accent: string;
    text: string;
    muted: string;
    border: string;
  };
}

export const THEMES: Record<Exclude<ThemeId, "custom">, ThemePalette> = {
  botanical: {
    id: "botanical",
    nameAr: "الأخضر النباتي",
    nameEn: "Botanical Green",
    nameFr: "Vert botanique",
    isDarkDefault: false,
    isPremium: false,
    light: {
      bg: "#FFFCF6",
      surface: "#FFFDF9",
      surfaceAlt: "#f4efe5",
      primary: "#235949",
      primaryText: "#FFFDF9",
      secondary: "#C8D4C9",
      accent: "#B69148",
      text: "#203932",
      muted: "#646960",
      border: "rgba(31, 36, 33, 0.09)",
    },
    dark: {
      bg: "#151C18",
      surface: "#1E2822",
      surfaceAlt: "#26332B",
      primary: "#89AA8F",
      primaryText: "#101612",
      secondary: "#425647",
      accent: "#D6B98C",
      text: "#EFF2EC",
      muted: "#A7B2A9",
      border: "#2E3D34",
    },
  },
  "soft-pink": {
    id: "soft-pink",
    nameAr: "وردي كيوت (Blush)",
    nameEn: "Soft Blush Pink",
    nameFr: "Rose poudré",
    isDarkDefault: false,
    isPremium: false,
    light: {
      bg: "#FFF9F8",
      surface: "#FFFFFF",
      surfaceAlt: "#FCEAF0",
      primary: "#B83F63",
      primaryText: "#FFFFFF",
      secondary: "#F4D5DF",
      accent: "#E3B27E",
      text: "#442730",
      muted: "#80606A",
      border: "rgba(181, 111, 125, 0.14)",
    },
    dark: {
      bg: "#1F161A",
      surface: "#2A1E24",
      surfaceAlt: "#36262E",
      primary: "#E58DA3",
      primaryText: "#1F161A",
      secondary: "#5B3B46",
      accent: "#E3B27E",
      text: "#FAF0F3",
      muted: "#C4ABB3",
      border: "#442E38",
    },
  },
  "luxury-cream-gold": {
    id: "luxury-cream-gold",
    nameAr: "كريمي وذهبي فاخر",
    nameEn: "Luxury Cream & Gold",
    nameFr: "Crème et or",
    isDarkDefault: false,
    isPremium: true,
    light: {
      bg: "#FAF6EE",
      surface: "#FFFFFF",
      surfaceAlt: "#F3EBDC",
      primary: "#80632D",
      primaryText: "#FFFFFF",
      secondary: "#E2D2AF",
      accent: "#C8A96B",
      text: "#2C2418",
      muted: "#6B5E49",
      border: "#E6DAC4",
    },
    dark: {
      bg: "#1A1711",
      surface: "#252017",
      surfaceAlt: "#30291E",
      primary: "#D6B570",
      primaryText: "#1A1711",
      secondary: "#524329",
      accent: "#E3C991",
      text: "#F6F1E6",
      muted: "#BDB29B",
      border: "#3C3325",
    },
  },
  lavender: {
    id: "lavender",
    nameAr: "الخزامى",
    nameEn: "Lavender",
    nameFr: "Lavande",
    isDarkDefault: false,
    isPremium: true,
    light: {
      bg: "#F8F6FB",
      surface: "#FFFFFF",
      surfaceAlt: "#EFEBF6",
      primary: "#715F97",
      primaryText: "#FFFFFF",
      secondary: "#CFC4E3",
      accent: "#D4A5B5",
      text: "#2B2438",
      muted: "#625A73",
      border: "#E2DBEE",
    },
    dark: {
      bg: "#181520",
      surface: "#221E2D",
      surfaceAlt: "#2D273B",
      primary: "#A594CC",
      primaryText: "#181520",
      secondary: "#4B3F66",
      accent: "#D4A5B5",
      text: "#F1EEF7",
      muted: "#AFA7C2",
      border: "#37304A",
    },
  },
  "minimal-mono": {
    id: "minimal-mono",
    nameAr: "بسيط أبيض وأسود",
    nameEn: "Minimal Mono",
    nameFr: "Minimaliste noir et blanc",
    isDarkDefault: false,
    isPremium: false,
    light: {
      bg: "#F9F9F9",
      surface: "#FFFFFF",
      surfaceAlt: "#EFEFEF",
      primary: "#222222",
      primaryText: "#FFFFFF",
      secondary: "#D4D4D4",
      accent: "#737373",
      text: "#171717",
      muted: "#5C5C5C",
      border: "#E2E2E2",
    },
    dark: {
      bg: "#121212",
      surface: "#1B1B1B",
      surfaceAlt: "#262626",
      primary: "#F0F0F0",
      primaryText: "#121212",
      secondary: "#444444",
      accent: "#A3A3A3",
      text: "#F5F5F5",
      muted: "#A6A6A6",
      border: "#303030",
    },
  },
  "islamic-geometric": {
    id: "islamic-geometric",
    nameAr: "هندسي إسلامي",
    nameEn: "Islamic Geometric",
    nameFr: "Géométrique islamique",
    isDarkDefault: false,
    isPremium: true,
    light: {
      bg: "#F6F5EE",
      surface: "#FFFFFF",
      surfaceAlt: "#EBECE2",
      primary: "#2F665B",
      primaryText: "#FFFFFF",
      secondary: "#AFCAC2",
      accent: "#C8A45D",
      text: "#1A302C",
      muted: "#4F6662",
      border: "#DAE1DC",
    },
    dark: {
      bg: "#0F1D1B",
      surface: "#172A27",
      surfaceAlt: "#203834",
      primary: "#63A89A",
      primaryText: "#0F1D1B",
      secondary: "#2E544E",
      accent: "#D9B871",
      text: "#EDF4F2",
      muted: "#9DB5B0",
      border: "#27443F",
    },
  },
  "midnight-dark": {
    id: "midnight-dark",
    nameAr: "ليلي هادئ",
    nameEn: "Midnight Dark",
    nameFr: "Nuit paisible",
    isDarkDefault: true,
    isPremium: true,
    light: {
      bg: "#121826",
      surface: "#1B2336",
      surfaceAlt: "#242E46",
      primary: "#8FA8E0",
      primaryText: "#0E1422",
      secondary: "#3A4B70",
      accent: "#D8BE8B",
      text: "#EEF2FA",
      muted: "#A0ACC4",
      border: "#2C3854",
    },
    dark: {
      bg: "#0E131F",
      surface: "#171F30",
      surfaceAlt: "#202A40",
      primary: "#96B0E8",
      primaryText: "#0E131F",
      secondary: "#354569",
      accent: "#DEC490",
      text: "#F0F4FC",
      muted: "#A3B0C9",
      border: "#293550",
    },
  },
  "ocean-blue": {
    id: "ocean-blue",
    nameAr: "أزرق المحيط",
    nameEn: "Ocean Blue",
    nameFr: "Bleu océan",
    isDarkDefault: false,
    isPremium: true,
    light: {
      bg: "#F4F8FA",
      surface: "#FFFFFF",
      surfaceAlt: "#E6EFF4",
      primary: "#3E708A",
      primaryText: "#FFFFFF",
      secondary: "#B7D0DC",
      accent: "#D2B48C",
      text: "#1B303B",
      muted: "#506875",
      border: "#D5E2E9",
    },
    dark: {
      bg: "#101B21",
      surface: "#18262F",
      surfaceAlt: "#21333E",
      primary: "#74ACC8",
      primaryText: "#101B21",
      secondary: "#335466",
      accent: "#D9BC93",
      text: "#ECF4F8",
      muted: "#9DB5C2",
      border: "#283E4C",
    },
  },
  "warm-terracotta": {
    id: "warm-terracotta",
    nameAr: "طيني دافئ",
    nameEn: "Warm Terracotta",
    nameFr: "Terre cuite",
    isDarkDefault: false,
    isPremium: true,
    light: {
      bg: "#FAF5F0",
      surface: "#FFFFFF",
      surfaceAlt: "#F2E8DE",
      primary: "#984F37",
      primaryText: "#FFFFFF",
      secondary: "#DFC0AE",
      accent: "#7E947B",
      text: "#35241D",
      muted: "#6E584E",
      border: "#E8D9CD",
    },
    dark: {
      bg: "#1D1512",
      surface: "#291E19",
      surfaceAlt: "#352721",
      primary: "#D68E70",
      primaryText: "#1D1512",
      secondary: "#5B3D30",
      accent: "#9AB097",
      text: "#F6EFEA",
      muted: "#BEABA1",
      border: "#422F27",
    },
  },
};

// Contrast is measured on the actual palette, including a user's own button color.
function luminance(hex: string) {
  const channels = [1, 3, 5].map((offset) => {
    const value = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

export function contrastRatio(a: string, b: string) {
  const x = luminance(a);
  const y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

export function isDarkPalette(palette: ThemePalette["light"]) {
  return luminance(palette.bg) < 0.18;
}

function mix(a: string, b: string, amount: number) {
  return "#" + [1, 3, 5].map((offset) => {
    const x = parseInt(a.slice(offset, offset + 2), 16);
    const y = parseInt(b.slice(offset, offset + 2), 16);
    return Math.round(x + (y - x) * amount).toString(16).padStart(2, "0");
  }).join("");
}

export function resolvePalette(themeId: ThemeId, dark: boolean, custom: CustomThemeConfig): ThemePalette["light"] {
  if (themeId !== "custom") {
    const theme = THEMES[themeId] ?? THEMES["soft-pink"];
    return dark ? theme.dark : theme.light;
  }

  const night = dark && luminance(custom.background) > 0.18;
  const bg = night ? mix("#101010", custom.primary, 0.09) : custom.background;
  const darkSurface = luminance(bg) < 0.18;
  const ink = darkSurface ? "#ffffff" : "#000000";
  const surface = night || (luminance(custom.surface) < 0.18) !== darkSurface
    ? mix(bg, ink, 0.06) : custom.surface;

  // Keep the chosen hue and only adjust low-contrast shades for display.
  function readable(color: string) {
    for (let i = 0; i < 10; i++) {
      const candidate = mix(color, ink, i / 10);
      if (contrastRatio(candidate, bg) >= 4.5 && contrastRatio(candidate, surface) >= 4.5) return candidate;
    }
    return ink;
  }

  const primary = readable(custom.primary);
  return {
    bg,
    surface,
    surfaceAlt: mix(surface, primary, 0.08),
    primary,
    primaryText: contrastRatio(primary, "#ffffff") >= 4.5 ? "#ffffff" : "#000000",
    secondary: darkSurface ? mix(surface, primary, 0.24) : custom.secondary,
    accent: custom.accent,
    text: readable(custom.text),
    muted: readable(custom.mutedText),
    border: mix(surface, primary, 0.18),
  };
}

export const FONT_OPTIONS: { id: FontChoice; labelAr: string; labelEn: string; cssVar: string }[] = [
  { id: "ibm-plex-sans-arabic", labelAr: "IBM Plex Sans Arabic", labelEn: "IBM Plex Sans Arabic", cssVar: '"IBM Plex Sans Arabic"' },
  { id: "tajawal", labelAr: "Tajawal — تجول", labelEn: "Tajawal", cssVar: '"Tajawal"' },
  { id: "cairo", labelAr: "Cairo — القاهرة", labelEn: "Cairo", cssVar: '"Cairo"' },
  { id: "noto-sans-arabic", labelAr: "Noto Sans Arabic", labelEn: "Noto Sans Arabic", cssVar: '"Noto Sans Arabic"' },
];

export const PLANNER_COVERS = [
  { id: "botanical-leaf", labelAr: "أوراق نباتية", bg: "linear-gradient(135deg, #6F8B74 0%, #9BB09D 100%)" },
  { id: "cream-linen", labelAr: "كتان كريمي", bg: "linear-gradient(135deg, #E8DFCE 0%, #D6B98C 100%)" },
  { id: "midnight-stars", labelAr: "سماء الليل", bg: "linear-gradient(135deg, #1B2336 0%, #3A4B70 100%)" },
  { id: "soft-rose", labelAr: "ورد هادئ", bg: "linear-gradient(135deg, #C78C97 0%, #E6C7CD 100%)" },
  { id: "terracotta-warm", labelAr: "دفء الطين", bg: "linear-gradient(135deg, #B26A4E 0%, #D9A58C 100%)" },
  { id: "crescent-emerald", labelAr: "زمرد رمضان", bg: "linear-gradient(135deg, #1F5147 0%, #3C7A6E 100%)" },
];
