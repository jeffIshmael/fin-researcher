import type { IrisChatMessage, SavedChat } from "@/lib/iris/types";
import type { WalletScan } from "@/lib/iris/scan";

const memoryFallback = new Map<string, string>();

function readRaw(key: string): string | null {
  try {
    return typeof window !== "undefined" ? window.localStorage.getItem(key) : memoryFallback.get(key) ?? null;
  } catch {
    return memoryFallback.get(key) ?? null;
  }
}

function writeRaw(key: string, value: string): void {
  memoryFallback.set(key, value);
  try {
    if (typeof window !== "undefined") window.localStorage.setItem(key, value);
  } catch {
    /* storage unavailable: keep in-memory for this session so onboarding never loops */
  }
}

function removeRaw(key: string): void {
  memoryFallback.delete(key);
  try {
    if (typeof window !== "undefined") window.localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

const KEYS = {
  onboarded: "iris_onboarded",
  hideAmounts: "iris_hide_amounts",
  labels: "iris_labels",
  wrappedDismissedUntil: "iris_wrapped_dismissed_until",
  pastChats: "iris_past_chats",
  currency: "iris_currency",
  language: "iris_language",
  lastActiveAt: "iris_last_active_at",
  scan: "iris_scan",
  displayName: "iris_display_name",
  theme: "iris_theme",
  signedIn: "iris_signed_in",
} as const;

// Names, chats and scans belong to one wallet, so switching wallets never shows someone else's.
let walletScope = "";
export function setStorageWallet(address: string): void {
  walletScope = address.toLowerCase();
}
const scoped = (key: string) => (walletScope ? `${key}:${walletScope}` : key);

export function getTheme(): "dark" | "light" {
  return readRaw(KEYS.theme) === "light" ? "light" : "dark";
}

export function setTheme(theme: "dark" | "light"): void {
  writeRaw(KEYS.theme, theme);
}

/** Whether this browser was signed in last time, so the right page can show before the sign-in service has loaded. */
export function getWasSignedIn(): boolean {
  const saved = readRaw(KEYS.signedIn);
  if (saved !== null) return saved === "1";
  // From before this was remembered: someone whose wallet was read here was signed in.
  try {
    return Object.keys(localStorage).some((k) => k.startsWith(KEYS.scan));
  } catch {
    return false;
  }
}
export function setWasSignedIn(yes: boolean): void {
  writeRaw(KEYS.signedIn, yes ? "1" : "0");
}

export function getOnboarded(): boolean {
  return readRaw(KEYS.onboarded) === "1";
}

export function setOnboarded(): void {
  writeRaw(KEYS.onboarded, "1");
}

export function getHideAmounts(): boolean {
  return readRaw(KEYS.hideAmounts) === "1";
}

export function setHideAmounts(hidden: boolean): void {
  writeRaw(KEYS.hideAmounts, hidden ? "1" : "0");
}

// TODO(backend): sync saved person labels per wallet on the server.
export function getSavedLabels(): Record<string, string> {
  const raw = readRaw(scoped(KEYS.labels));
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return typeof parsed === "object" && parsed !== null ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function savePersonLabel(addressOrKey: string, label: string): Record<string, string> {
  const next = { ...getSavedLabels() };
  const clean = label.trim();
  const key = addressOrKey.toLowerCase();
  if (clean) next[key] = clean;
  else delete next[key];
  writeRaw(scoped(KEYS.labels), JSON.stringify(next));
  return next;
}

export function isWrappedTeaserDismissed(now = Date.now()): boolean {
  const raw = readRaw(KEYS.wrappedDismissedUntil);
  if (!raw) return false;
  const until = Number(raw);
  return Number.isFinite(until) && now < until;
}

export function dismissWrappedTeaserFor7Days(now = Date.now()): void {
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  writeRaw(KEYS.wrappedDismissedUntil, String(now + sevenDaysMs));
}

// TODO(backend): store past chat threads per wallet on the server.
export function getPastChats(): SavedChat[] {
  const raw = readRaw(scoped(KEYS.pastChats));
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedChat[]) : [];
  } catch {
    return [];
  }
}

export function saveChatThread(id: string, messages: IrisChatMessage[]): SavedChat[] {
  const userMsgs = messages.filter((m) => m.role === "user" && m.text.trim().length > 0);
  if (userMsgs.length === 0) return getPastChats();
  const title = userMsgs[0].text.trim().slice(0, 64);
  const existing = getPastChats().filter((c) => c.id !== id);
  const updated: SavedChat[] = [{ id, title, updatedAt: Date.now(), messages }, ...existing].slice(0, 25);
  writeRaw(scoped(KEYS.pastChats), JSON.stringify(updated));
  return updated;
}

export function getCurrency(): string {
  return readRaw(KEYS.currency) || "USD";
}

export function setCurrency(currency: string): void {
  writeRaw(KEYS.currency, currency);
}

export function getLanguage(): string {
  return readRaw(KEYS.language) || "en";
}

export function setLanguage(lang: string): void {
  writeRaw(KEYS.language, lang);
}

export function getLastActiveAt(): number | null {
  const raw = readRaw(KEYS.lastActiveAt);
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

export function touchLastActiveAt(now = Date.now()): void {
  writeRaw(KEYS.lastActiveAt, String(now));
}

export function getCachedScan(): WalletScan | null {
  const raw = readRaw(scoped(KEYS.scan));
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as WalletScan;
    return Array.isArray(parsed?.findings) && parsed.findings.every((f) => typeof f?.kind === "string") ? parsed : null;
  } catch {
    return null;
  }
}

export function setCachedScan(scan: WalletScan): void {
  writeRaw(scoped(KEYS.scan), JSON.stringify(scan));
}

export function deleteAllIrisData(): void {
  removeRaw(scoped(KEYS.labels));
  removeRaw(scoped(KEYS.pastChats));
  removeRaw(KEYS.wrappedDismissedUntil);
  removeRaw(scoped(KEYS.displayName));
}

