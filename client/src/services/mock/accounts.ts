/**
 * Demo sign-in accounts.
 *
 * The real app authenticates against the API; these exist so the Android
 * build and the preview can be driven end to end with no server. Every
 * secret here is a fixed demo value and grants nothing outside this bundle.
 */

export type AccountKind = "admin" | "owner" | "manager" | "subId";

export interface DemoAccount {
  mobile: string;
  mpin: string;
  /** Which session fixture signing in returns. */
  kind: AccountKind;
  /** The published app splits sign-in by who you are. */
  role: "ADMIN" | "VOLUNTEER";
  name: string;
  /**
   * True when the account has never set an MPIN, so the first sign-in has to
   * go through the OTP and then choose one — as the app's help text says.
   */
  needsSetup?: boolean;
}

/** The OTP the demo always sends. A real one arrives by SMS. */
export const DEMO_OTP = "123456";

export const demoAccounts: DemoAccount[] = [
  { mobile: "9876543210", mpin: "1234", kind: "owner", role: "ADMIN", name: "ABC" },
  { mobile: "9999999999", mpin: "9999", kind: "admin", role: "ADMIN", name: "Platform Admin" },
  { mobile: "9876500001", mpin: "1111", kind: "manager", role: "VOLUNTEER", name: "रीता देवी" },
  { mobile: "9876500002", mpin: "2222", kind: "subId", role: "VOLUNTEER", name: "अमित कुमार" },
  // Added by an Admin but never signed in: exercises the OTP-then-MPIN path.
  { mobile: "9876500003", mpin: "", kind: "subId", role: "VOLUNTEER", name: "नया वॉलंटियर", needsSetup: true },
];

export function findAccount(mobile: string): DemoAccount | undefined {
  return demoAccounts.find((a) => a.mobile === mobile.trim());
}
