/** What a screen can do to sign someone in. Google and email never open another window of their own. */
export interface SignInActions {
  withWallet: () => void;
  /** Leaves Iris for Google straight away. Only resolves if that did not happen. */
  withGoogle: () => Promise<void>;
  sendEmailCode: (email: string) => Promise<void>;
  confirmEmailCode: (code: string) => Promise<void>;
}

const codeOf = (e: unknown): string => {
  if (typeof e === "string") return e;
  const code = e && typeof e === "object" && "privyErrorCode" in e ? e.privyErrorCode : "";
  return typeof code === "string" ? code : "";
};

/** Turns a sign-in error into what to do next. The original goes to the console for whoever runs Iris. */
export function signInProblem(e: unknown, step: "google" | "email" | "code"): string {
  console.error(`Iris: sign-in failed at "${step}":`, e);
  const code = codeOf(e);
  const message = e instanceof Error ? e.message : "";
  if (message.includes("in-app browser")) return "Google doesn't allow sign-in inside this app. Open Iris in Chrome or Safari, or use your email.";
  if (code === "oauth_user_denied") return "Google sign-in was cancelled. You can try again or use your email.";
  if (code === "too_many_requests") return "That was a lot of tries. Wait a minute, then try again.";
  if (code === "disallowed_plus_email") return "Emails with a + in them can't be used here. Try another one.";
  if (code === "invalid_credentials" || (step === "code" && code === "invalid_data")) return "That code didn't work. Check it, or ask for a new one.";
  if (step === "google") return "Google sign-in didn't finish. Try again, or use your email.";
  if (step === "email") return "I couldn't send a code to that email. Check it and try again.";
  return "I couldn't check that code just now. Try again, or ask for a new one.";
}
