import { icons } from "@/constants/icons";
import dayjs from "dayjs";
import type { ImageSourcePropType } from "react-native";

const LOCAL_BRAND_ICONS: Record<string, ImageSourcePropType> = {
  spotify: icons.spotify,
  notion: icons.notion,
  dropbox: icons.dropbox,
  openai: icons.openai,
  adobe: icons.adobe,
  medium: icons.medium,
  figma: icons.figma,
  github: icons.github,
  claude: icons.claude,
  canva: icons.canva,
};

export const resolveSubscriptionIcon = (name: string): ImageSourcePropType => {
  const cleaned = name.trim().toLowerCase();
  if (!cleaned) return icons.wallet;

  const firstWord = cleaned.replace(/[^a-z0-9\s]/g, " ").trim().split(/\s+/)[0];
  if (firstWord && LOCAL_BRAND_ICONS[firstWord]) {
    return LOCAL_BRAND_ICONS[firstWord];
  }

  const slug = cleaned
    .replace(/\+/g, " plus")
    .replace(/\b(pro|premium|teams|plan|subscription|membership)\b/g, "")
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  if (!slug) return icons.wallet;

  return { uri: `https://img.icons8.com/color/96/${slug}.png` };
};

export const formatCurrency = (value: number, currency = "USD"): string => {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return value.toFixed(2);
  }
};

export const formatSubscriptionDateTime = (value?: string): string => {
  if (!value) return "Not provided";
  const parsedDate = dayjs(value);
  return parsedDate.isValid() ? parsedDate.format("MM/DD/YYYY") : "Not provided";
};

export const formatStatusLabel = (value?: string): string => {
  if (!value) return "Unknown";
  return value.charAt(0).toUpperCase() + value.slice(1);
};