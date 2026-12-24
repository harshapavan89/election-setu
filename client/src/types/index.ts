/** DTOs mirroring docs/API-CONTRACT.md. The mock services and the real
 *  services in Phase 6 both satisfy these, so swapping one for the other is
 *  a change of import, not a change of component. */

export type RelationKind = "FATHER" | "HUSBAND";

export type RoleName = "SUPER_ADMIN" | "ORG_OWNER" | "MANAGER" | "SUB_ID";
export type VoterTag = "GREEN" | "RED" | "YELLOW" | "UNTAGGED";
export type Gender = "MALE" | "FEMALE" | "OTHER" | "UNKNOWN";
export type UserStatus = "INVITED" | "ACTIVE" | "SUSPENDED" | "REVOKED";
export type Locale = "en" | "hi" | "te";

export interface ApiMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Paginated<T> {
  data: T[];
  meta: ApiMeta;
}

export interface SessionUser {
  id: string;
  fullName: string;
  mobile: string;
  email: string | null;
  locale: Locale;
  avatarUrl: string | null;
  biometricEnabled: boolean;
  notificationsEnabled: boolean;
}

export interface SessionOrganization {
  id: string;
  name: string;
  constituency: string | null;
}

export interface SessionRole {
  role: RoleName;
  wardId: string | null;
  permissions: Record<string, boolean>;
}

export interface SessionSubscription {
  plan: string;
  planLabel: string;
  status: "TRIALING" | "ACTIVE" | "PAST_DUE" | "EXPIRED" | "CANCELLED";
  expiresAt: string;
  wardLimit: number;
}

export interface Session {
  user: SessionUser;
  organization: SessionOrganization;
  roles: SessionRole[];
  subscription: SessionSubscription;
}

export interface TagCounts {
  green: number;
  red: number;
  yellow: number;
  untagged: number;
}

export interface DashboardSummary {
  greeting: { name: string };
  totals: { wards: number; voters: number } & TagCounts;
  subscription: { planLabel: string; expiresAt: string; status: string };
  lastImportAt: string | null;
}

export interface WardStat {
  id: string;
  number: string;
  name: string;
  voterCount: number;
  counts: TagCounts;
  percentages: TagCounts;
  mohallas?: { id: string; name: string; voterCount: number }[];
}

export interface Voter {
  id: string;
  serialNo: number;
  name: string;
  /** FATHER or HUSBAND. A kind, not a word, so it can be translated. */
  relationType: RelationKind | null;
  relationName: string;
  age: number | null;
  gender: Gender;
  houseNo: string | null;
  ward: { id: string; number: string; name: string };
  mohalla: { id: string; name: string } | null;
  tag: VoterTag;
  /** Omitted by the API unless the caller holds voters.viewMobile. */
  mobile?: string | null;
  note?: string | null;
}

export interface VoterQuery {
  q?: string;
  father?: string;
  wardId?: string;
  mohallaId?: string;
  tag?: VoterTag | "";
  gender?: Gender | "";
  ageMin?: number;
  ageMax?: number;
  page?: number;
  limit?: number;
}

export interface Ward {
  id: string;
  number: string;
  name: string;
  voterCount: number;
}

export interface Mohalla {
  id: string;
  wardId: string;
  name: string;
  voterCount: number;
}

export interface PosterTemplate {
  id: string;
  slug: string;
  kind: "CANDIDATE_PROFILE" | "DEVELOPMENT_WORK" | "FAMILY_SUPPORTERS" | "EVENT";
  nameEn: string;
  nameHi: string;
  descriptionHi: string;
  fields: { name: string; label: string; type: "text" | "textarea" | "date"; required?: boolean }[];
}

export interface GeneratedPoster {
  id: string;
  templateId: string;
  title: string | null;
  status: "DRAFT" | "GENERATING" | "READY" | "FAILED";
  outputUrl: string | null;
  createdAt: string;
}

export interface TeamMemberSummary {
  id: string;
  fullName: string;
  mobile: string;
  role: Extract<RoleName, "MANAGER" | "SUB_ID">;
  status: UserStatus;
  wards: { id: string; number: string }[];
  mohallas: { id: string; name: string }[];
  duty: string | null;
  permissions: Record<string, boolean>;
}

export interface ConversationSummary {
  id: string;
  member: { id: string; fullName: string; avatarUrl: string | null };
  lastMessageText: string | null;
  lastMessageAt: string | null;
  unreadCount: number;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  createdAt: string;
}

export interface AdditionalPerson {
  id: string;
  fullName: string;
  relation: "SPOUSE" | "PARENT" | "CHILD" | "SIBLING" | "SUPPORTER" | "OTHER";
  /** Present only when a granted, unexpired consent record exists. */
  mobile: string | null;
  consent: { purpose: string; status: "GRANTED" | "REVOKED" | "EXPIRED"; grantedAt: string }[];
}

export interface ElectionBooth {
  id: string;
  wardId: string;
  number: string | null;
  name: string;
  roomNo: string | null;
  pollingDate: string | null;
  startTime: string | null;
  endTime: string | null;
}

export interface SlipBatch {
  id: string;
  name: string;
  wardId: string | null;
  slipCount: number;
  status: "QUEUED" | "GENERATING" | "READY" | "FAILED";
  createdAt: string;
}

export interface AdminStats {
  users: { total: number; active: number };
  organizations: { total: number };
  wards: { total: number };
  voters: { total: number };
  subscriptions: { active: number; expiringIn30Days: number };
  imports: { last30Days: number };
}
