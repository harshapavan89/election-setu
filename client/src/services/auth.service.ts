import type { Session } from "@/types";
import { request, setAccessToken, USE_MOCKS } from "./apiClient";
import { delay } from "./mock/delay";
import * as fixtures from "./mock/fixtures";
import { DEMO_OTP, findAccount, type AccountKind } from "./mock/accounts";

const MOCK_SESSION_KEY = "electionsetu.mock-session";
/** MPINs chosen during a demo run; cleared when the tab closes. */
const MOCK_MPIN_KEY = "electionsetu.mock-mpin";

export type LoginRole = "ADMIN" | "VOLUNTEER";

/** What the mobile-number step found out about an account. */
export interface MobileLookup {
  /** The number belongs to someone who may sign in with this role. */
  known: boolean;
  /** No MPIN set yet, so this sign-in goes through the OTP first. */
  needsSetup: boolean;
}

export interface SignupDraft {
  fullName: string;
  email: string;
  mobile: string;
  post: string;
  state: string;
  district: string;
  mandal?: string;
  village?: string;
  totalWards?: string;
  ownWard?: string;
  constituencyNo?: string;
}

function sessionFor(kind: AccountKind): Session {
  switch (kind) {
    case "admin":
      return fixtures.adminSession;
    case "manager":
      return fixtures.managerSession;
    case "subId":
      return fixtures.subIdSession;
    default:
      return fixtures.session;
  }
}

function remember(kind: AccountKind): Session {
  window.sessionStorage.setItem(MOCK_SESSION_KEY, kind);
  return sessionFor(kind);
}

/** MPINs set during this demo run, keyed by mobile. */
function chosenMpins(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.sessionStorage.getItem(MOCK_MPIN_KEY) ?? "{}") as Record<string, string>;
  } catch {
    return {};
  }
}

function rememberMpin(mobile: string, mpin: string): void {
  const all = { ...chosenMpins(), [mobile]: mpin };
  window.sessionStorage.setItem(MOCK_MPIN_KEY, JSON.stringify(all));
}

function assertMobile(mobile: string): void {
  if (!/^[6-9]\d{9}$/.test(mobile)) {
    throw new Error("Enter a valid 10-digit mobile number.");
  }
}

export const authService = {
  async me(): Promise<Session | null> {
    if (USE_MOCKS) {
      const stored =
        typeof window === "undefined" ? null : window.sessionStorage.getItem(MOCK_SESSION_KEY);
      if (!stored) return delay(null, 120);
      return delay(sessionFor(stored as AccountKind), 120);
    }
    const { data } = await request<Session>("/auth/me");
    return data;
  },

  /**
   * Step one of every sign-in: does this number belong to someone, and has
   * it got an MPIN yet. A Volunteer cannot create an account, so an unknown
   * number is an error there rather than an invitation to sign up.
   */
  async lookupMobile(mobile: string, role: LoginRole): Promise<MobileLookup> {
    assertMobile(mobile);

    if (USE_MOCKS) {
      const account = findAccount(mobile);
      if (!account || account.role !== role) {
        return delay({ known: false, needsSetup: false }, 300);
      }
      const hasChosen = chosenMpins()[mobile] !== undefined;
      return delay({ known: true, needsSetup: Boolean(account.needsSetup) && !hasChosen }, 300);
    }

    const { data } = await request<MobileLookup>("/auth/lookup", {
      method: "POST",
      body: { mobile, role },
    });
    return data;
  },

  /** Ask for an OTP. Returns nothing: the code arrives by SMS. */
  async requestOtp(mobile: string): Promise<void> {
    assertMobile(mobile);
    if (USE_MOCKS) return delay(undefined, 400);
    await request("/auth/otp", { method: "POST", body: { mobile } });
  },

  /**
   * Verify an OTP. On success the account exists but may still have no MPIN,
   * which the caller handles by sending the user on to choose one.
   */
  async verifyOtp(mobile: string, otp: string): Promise<{ needsMpin: boolean }> {
    if (USE_MOCKS) {
      if (otp.trim() !== DEMO_OTP) throw new Error("That OTP is not right.");
      const account = findAccount(mobile);
      const hasChosen = chosenMpins()[mobile] !== undefined;
      return delay({ needsMpin: Boolean(account?.needsSetup) && !hasChosen }, 350);
    }
    const { data } = await request<{ needsMpin: boolean }>("/auth/otp/verify", {
      method: "POST",
      body: { mobile, otp },
    });
    return data;
  },

  /** Choose an MPIN after an OTP, then sign in. */
  async setMpin(mobile: string, mpin: string): Promise<Session> {
    if (!/^\d{4,6}$/.test(mpin)) throw new Error("Choose a 4 to 6 digit MPIN.");

    if (USE_MOCKS) {
      const account = findAccount(mobile);
      if (!account) throw new Error("We could not find that number.");
      rememberMpin(mobile, mpin);
      return delay(remember(account.kind), 350);
    }

    const { data } = await request<{ accessToken: string }>("/auth/mpin", {
      method: "POST",
      body: { mobile, mpin },
    });
    setAccessToken(data.accessToken);
    const { data: session } = await request<Session>("/auth/me");
    return session;
  },

  /** Sign in with an MPIN that is already set. */
  async loginWithMpin(mobile: string, mpin: string): Promise<Session> {
    assertMobile(mobile);

    if (USE_MOCKS) {
      const account = findAccount(mobile);
      if (!account) throw new Error("We could not find that number.");
      const expected = chosenMpins()[mobile] ?? account.mpin;
      if (!expected) throw new Error("Set your MPIN with an OTP first.");
      if (mpin !== expected) throw new Error("That MPIN is not right.");
      return delay(remember(account.kind), 350);
    }

    const { data } = await request<{ accessToken: string }>("/auth/login/mpin", {
      method: "POST",
      body: { mobile, mpin },
    });
    setAccessToken(data.accessToken);
    const { data: session } = await request<Session>("/auth/me");
    return session;
  },

  /**
   * Create an Admin account. The demo accepts the details and signs in as
   * the campaign owner; the API would create the organization.
   */
  async signup(draft: SignupDraft): Promise<void> {
    assertMobile(draft.mobile);
    if (USE_MOCKS) return delay(undefined, 500);
    await request("/auth/signup", { method: "POST", body: draft });
  },

  /** Finish a sign-up: the OTP is verified and the first MPIN chosen. */
  async completeSignup(mobile: string, otp: string, mpin: string): Promise<Session> {
    if (otp.trim().length < 4) throw new Error("Enter the OTP sent to your phone.");
    if (!/^\d{4,6}$/.test(mpin)) throw new Error("Choose a 4 to 6 digit MPIN.");

    if (USE_MOCKS) {
      if (otp.trim() !== DEMO_OTP) throw new Error("That OTP is not right.");
      rememberMpin(mobile, mpin);
      return delay(remember("owner"), 500);
    }

    const { data } = await request<{ accessToken: string }>("/auth/signup/complete", {
      method: "POST",
      body: { mobile, otp, mpin },
    });
    setAccessToken(data.accessToken);
    const { data: session } = await request<Session>("/auth/me");
    return session;
  },

  async logout(): Promise<void> {
    if (USE_MOCKS) {
      window.sessionStorage.removeItem(MOCK_SESSION_KEY);
      return delay(undefined, 120);
    }
    await request("/auth/logout", { method: "POST" });
    setAccessToken(null);
  },
};
