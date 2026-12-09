/**
 * Clean CAPTCHA / login / rate-limit wall classifier (ported from ocean-v1).
 * ZERO bot-detection evasion: Nirmaan detects walls honestly, pauses the agent,
 * locks the origin after 1 hit, and hands live browser control to the founder.
 */
export type WallKind = "human" | "signin" | "rate" | "blocked";

export interface ChallengeSignal {
  detected: boolean;
  kind?: WallKind;
  reason?: string;
}

const HUMAN_DOMAINS = [
  "challenges.cloudflare.com",
  "hcaptcha.com",
  "recaptcha.net",
  "google.com/recaptcha",
  "arkoselabs.com",
  "funcaptcha.com",
  "captcha-delivery.com",
];

const HUMAN_PHRASES = [
  "verify you are human",
  "i'm not a robot",
  "complete the security check",
  "enter the characters you see",
  "checking your browser before accessing",
  "just a moment...",
  "attention required! | cloudflare",
  "press & hold to confirm you are a human",
];

const SIGNIN_PATHS = ["/login", "/signin", "/sign-in", "/ap/signin", "/account/login", "/auth/login"];

const RATE_PHRASES = [
  "too many requests",
  "rate limit exceeded",
  "unusual traffic from your computer",
  "temporarily blocked",
];

export function detectBrowserChallenge(input: {
  url: string;
  title?: string;
  bodyText?: string;
  frameUrls?: string[];
  httpStatus?: number;
}): ChallengeSignal {
  const urlLower = input.url.toLowerCase();
  const titleLower = (input.title ?? "").toLowerCase();
  const bodyLower = (input.bodyText ?? "").slice(0, 8000).toLowerCase();
  const frames = (input.frameUrls ?? []).map((f) => f.toLowerCase());

  if (input.httpStatus === 429) {
    return { detected: true, kind: "rate", reason: "HTTP 429 Too Many Requests" };
  }

  for (const domain of HUMAN_DOMAINS) {
    if (urlLower.includes(domain) || frames.some((f) => f.includes(domain))) {
      return { detected: true, kind: "human", reason: `Verification frame/domain detected (${domain})` };
    }
  }

  for (const phrase of HUMAN_PHRASES) {
    if (titleLower.includes(phrase) || bodyLower.includes(phrase)) {
      return { detected: true, kind: "human", reason: `Human verification prompt: "${phrase}"` };
    }
  }

  for (const phrase of RATE_PHRASES) {
    if (titleLower.includes(phrase) || bodyLower.includes(phrase)) {
      return { detected: true, kind: "rate", reason: `Rate limit message: "${phrase}"` };
    }
  }

  try {
    const parsed = new URL(input.url);
    if (SIGNIN_PATHS.some((p) => parsed.pathname.toLowerCase().startsWith(p))) {
      return { detected: true, kind: "signin", reason: `Sign-in wall at ${parsed.pathname}` };
    }
  } catch {
    // ignore non-URL strings such as about:blank
  }

  if (input.httpStatus === 403 && (bodyLower.includes("access denied") || bodyLower.includes("forbidden"))) {
    return { detected: true, kind: "blocked", reason: "HTTP 403 Access Denied" };
  }

  return { detected: false };
}
