/**
 * Demo fixtures for Phase 3.
 *
 * These exist so the screens can be built and reviewed before the API is
 * written. They are NOT seed data and must not be copied into the database:
 * every name here is invented. Phase 6 deletes this folder.
 *
 * Shape and totals follow the screens in the design PDF: two wards (14 and
 * 23) holding 311 + 411 = 722 voters. The PDF's own screenshot shows a fresh
 * account with everything untagged; a share of these are tagged instead, so
 * the progress bars and status pills can actually be reviewed.
 */

import type {
  AdditionalPerson,
  AdminStats,
  ConversationSummary,
  ElectionBooth,
  GeneratedPoster,
  Message,
  Mohalla,
  PosterTemplate,
  Session,
  SlipBatch,
  TeamMemberSummary,
  Voter,
  VoterTag,
  Ward,
} from "@/types";

/* ------------------------------------------------------------------ seeded */

/** mulberry32 — deterministic, so the list does not reshuffle on re-render. */
function seeded(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------------------ session */

export const ORG_ID = "org-demo-0001";

export const session: Session = {
  user: {
    id: "user-owner-0001",
    fullName: "ABC",
    mobile: "9876543210",
    email: null,
    locale: "hi",
    avatarUrl: null,
    biometricEnabled: true,
    notificationsEnabled: true,
  },
  organization: {
    id: ORG_ID,
    name: "डेमो विधानसभा",
    constituency: "डेमो क्षेत्र",
  },
  roles: [{ role: "ORG_OWNER", wardId: null, permissions: {} }],
  subscription: {
    plan: "SARPANCH",
    planLabel: "Sarpanch Testing",
    status: "ACTIVE",
    expiresAt: "2027-01-23",
    wardLimit: 2,
  },
};

export const adminSession: Session = {
  ...session,
  user: { ...session.user, id: "user-super-0001", fullName: "Platform Admin" },
  roles: [{ role: "SUPER_ADMIN", wardId: null, permissions: {} }],
};

/** A Manager: the whole campaign, but no billing and no team changes. */
export const managerSession: Session = {
  ...session,
  user: {
    ...session.user,
    id: "user-manager-0001",
    fullName: "रीता देवी",
    mobile: "9876500001",
  },
  roles: [{ role: "MANAGER", wardId: null, permissions: {} }],
};

/** A Sub-ID: one ward, and only the work that happens inside it. */
export const subIdSession: Session = {
  ...session,
  user: {
    ...session.user,
    id: "user-subid-0001",
    fullName: "अमित कुमार",
    mobile: "9876500002",
  },
  roles: [{ role: "SUB_ID", wardId: "ward-14", permissions: { tagVoters: true } }],
};

/* ---------------------------------------------------------------- geography */

export const wards: Ward[] = [
  { id: "ward-14", number: "14", name: "xyz xyz", voterCount: 311 },
  { id: "ward-23", number: "23", name: "xyz xyz", voterCount: 411 },
];

export const mohallas: Mohalla[] = [
  { id: "moh-a", wardId: "ward-14", name: "मोहल्ला A", voterCount: 120 },
  { id: "moh-b", wardId: "ward-14", name: "मोहल्ला B", voterCount: 101 },
  { id: "moh-c", wardId: "ward-14", name: "मोहल्ला C", voterCount: 90 },
  { id: "moh-d", wardId: "ward-23", name: "मोहल्ला D", voterCount: 160 },
  { id: "moh-e", wardId: "ward-23", name: "मोहल्ला E", voterCount: 141 },
  { id: "moh-f", wardId: "ward-23", name: "मोहल्ला F", voterCount: 110 },
];

/* ------------------------------------------------------------------- voters */

const GIVEN = [
  "रमेश", "सीता", "मोहन", "गीता", "कमला", "सुरेश", "अनिता", "राजेश", "सुनीता",
  "विनोद", "पूजा", "दिनेश", "रेखा", "अजय", "मीना", "संतोष", "किरण", "हरीश",
  "शारदा", "प्रकाश", "ललिता", "मनोज", "सरिता", "अशोक", "उषा",
];

const RELATION = [
  "सुरेश", "रमेश", "मोहनलाल", "श्याम लाल", "रामप्रसाद", "हरिराम", "बाबूलाल",
  "जगदीश", "कैलाश", "भगवान दास",
];

/** The first five rows match the voter cards shown on PDF page 2. */
const SCRIPTED: { name: string; relationName: string; tag: VoterTag }[] = [
  { name: "रमेश", relationName: "सुरेश", tag: "GREEN" },
  { name: "सीता", relationName: "रमेश", tag: "GREEN" },
  { name: "मोहन", relationName: "सुरेश", tag: "UNTAGGED" },
  { name: "गीता", relationName: "मोहनलाल", tag: "RED" },
  { name: "कमला", relationName: "श्याम लाल", tag: "YELLOW" },
];

function buildVoters(): Voter[] {
  const rand = seeded(20261223);
  const out: Voter[] = [];

  for (const ward of wards) {
    const wardMohallas = mohallas.filter((m) => m.wardId === ward.id);

    for (let i = 0; i < ward.voterCount; i += 1) {
      const serialNo = i + 2; // PDF page 2 starts at S.No. 2
      const scripted = ward.id === "ward-14" ? SCRIPTED[i] : undefined;

      const r = rand();
      let tag: VoterTag = "UNTAGGED";
      if (r < 0.07) tag = "GREEN";
      else if (r < 0.1) tag = "RED";
      else if (r < 0.14) tag = "YELLOW";

      const mohalla = wardMohallas[i % wardMohallas.length];

      out.push({
        id: `${ward.id}-v${serialNo}`,
        serialNo,
        name: scripted?.name ?? GIVEN[Math.floor(rand() * GIVEN.length)],
        relationType: rand() > 0.7 ? "HUSBAND" : "FATHER",
        relationName: scripted?.relationName ?? RELATION[Math.floor(rand() * RELATION.length)],
        age: 18 + Math.floor(rand() * 62),
        gender: rand() > 0.5 ? "MALE" : "FEMALE",
        houseNo: String(1 + Math.floor(rand() * 240)),
        ward: { id: ward.id, number: ward.number, name: ward.name },
        mohalla: { id: mohalla.id, name: mohalla.name },
        tag: scripted?.tag ?? tag,
        mobile: null,
        note: null,
      });
    }
  }

  return out;
}

export const voters: Voter[] = buildVoters();

/* ------------------------------------------------------------- poster data */

export const posterTemplates: PosterTemplate[] = [
  {
    id: "tpl-profile",
    slug: "candidate-profile",
    kind: "CANDIDATE_PROFILE",
    nameEn: "Candidate Profile",
    nameHi: "प्रत्याशी परिचय",
    descriptionHi: "आपकी फोटो, नाम, पद और पता — मतदाताओं से परिचय के लिए।",
    fields: [
      { name: "candidateName", label: "नाम", type: "text", required: true },
      { name: "designation", label: "पद", type: "text" },
      { name: "area", label: "क्षेत्र / पता", type: "text" },
      { name: "message", label: "संदेश", type: "textarea" },
    ],
  },
  {
    id: "tpl-development",
    slug: "development-work",
    kind: "DEVELOPMENT_WORK",
    nameEn: "Development Work",
    nameHi: "विकास कार्य",
    descriptionHi: "किया गया या होने वाला काम। केवल वही जानकारी use होगी जो आप लिखें।",
    fields: [
      { name: "workTitle", label: "कार्य का नाम", type: "text", required: true },
      { name: "location", label: "स्थान", type: "text" },
      { name: "details", label: "विवरण", type: "textarea", required: true },
    ],
  },
  {
    id: "tpl-family",
    slug: "family-supporters",
    kind: "FAMILY_SUPPORTERS",
    nameEn: "Family & Supporters",
    nameHi: "परिवार व समर्थक",
    descriptionHi: "परिवार या समर्थक के साथ आपकी फोटो और संदेश।",
    fields: [
      { name: "headline", label: "शीर्षक", type: "text", required: true },
      { name: "message", label: "संदेश", type: "textarea" },
    ],
  },
  {
    id: "tpl-event",
    slug: "event",
    kind: "EVENT",
    nameEn: "Event",
    nameHi: "कार्यक्रम",
    descriptionHi: "सभा, रैली या धन्यवाद कार्यक्रम की सूचना।",
    fields: [
      { name: "eventTitle", label: "कार्यक्रम", type: "text", required: true },
      { name: "eventDate", label: "तारीख", type: "date", required: true },
      { name: "venue", label: "स्थान", type: "text", required: true },
      { name: "message", label: "संदेश", type: "textarea" },
    ],
  },
];

export const generatedPosters: GeneratedPoster[] = [];

export const slipBatches: SlipBatch[] = [
  {
    id: "batch-1",
    name: "वार्ड 14 — पर्चियां",
    wardId: "ward-14",
    slipCount: 311,
    status: "READY",
    createdAt: "2026-12-18T09:20:00.000Z",
  },
];

/* --------------------------------------------------------------------- team */

export const teamMembers: TeamMemberSummary[] = [
  {
    id: "user-sub-1",
    fullName: "रवि कुमार",
    mobile: "9811112222",
    role: "SUB_ID",
    status: "ACTIVE",
    wards: [{ id: "ward-14", number: "14" }],
    mohallas: [{ id: "moh-a", name: "मोहल्ला A" }],
    duty: "बूथ 4 — door to door",
    permissions: { "voters.tag": true, "voters.viewMobile": false },
  },
  {
    id: "user-sub-2",
    fullName: "सुनीता देवी",
    mobile: "9833334444",
    role: "SUB_ID",
    status: "INVITED",
    wards: [{ id: "ward-23", number: "23" }],
    mohallas: [],
    duty: null,
    permissions: { "voters.tag": true, "voters.viewMobile": false },
  },
  {
    id: "user-mgr-1",
    fullName: "अनिल वर्मा",
    mobile: "9855556666",
    role: "MANAGER",
    status: "ACTIVE",
    wards: [
      { id: "ward-14", number: "14" },
      { id: "ward-23", number: "23" },
    ],
    mohallas: [],
    duty: "दोनों वार्ड की निगरानी",
    permissions: { "voters.tag": true, "voters.viewMobile": true },
  },
];

export const conversations: ConversationSummary[] = [
  {
    id: "conv-1",
    member: { id: "user-sub-1", fullName: "रवि कुमार", avatarUrl: null },
    lastMessageText: "वार्ड 14 का काम पूरा हो गया",
    lastMessageAt: "2026-12-22T11:04:00.000Z",
    unreadCount: 2,
  },
  {
    id: "conv-2",
    member: { id: "user-sub-2", fullName: "सुनीता देवी", avatarUrl: null },
    lastMessageText: "कल मोहल्ला D जाऊंगी",
    lastMessageAt: "2026-12-21T16:40:00.000Z",
    unreadCount: 0,
  },
];

export const messages: Record<string, Message[]> = {
  "conv-1": [
    {
      id: "m1",
      conversationId: "conv-1",
      senderId: "user-owner-0001",
      body: "रवि जी, वार्ड 14 की स्थिति क्या है?",
      createdAt: "2026-12-22T10:55:00.000Z",
    },
    {
      id: "m2",
      conversationId: "conv-1",
      senderId: "user-sub-1",
      body: "मोहल्ला A पूरा कर लिया है।",
      createdAt: "2026-12-22T11:00:00.000Z",
    },
    {
      id: "m3",
      conversationId: "conv-1",
      senderId: "user-sub-1",
      body: "वार्ड 14 का काम पूरा हो गया",
      createdAt: "2026-12-22T11:04:00.000Z",
    },
  ],
  "conv-2": [
    {
      id: "m4",
      conversationId: "conv-2",
      senderId: "user-sub-2",
      body: "कल मोहल्ला D जाऊंगी",
      createdAt: "2026-12-21T16:40:00.000Z",
    },
  ],
};

/* ------------------------------------------------------------------- people */

export const additionalPeople: AdditionalPerson[] = [
  {
    id: "person-1",
    fullName: "सरोज देवी",
    relation: "SPOUSE",
    mobile: "9800001111",
    consent: [{ purpose: "DISPLAY_ON_POSTER", status: "GRANTED", grantedAt: "2026-11-02" }],
  },
  {
    id: "person-2",
    fullName: "मुकेश यादव",
    relation: "SUPPORTER",
    mobile: null,
    consent: [],
  },
];

/* ------------------------------------------------------------------- booths */

export const booths: ElectionBooth[] = [
  {
    id: "booth-1",
    wardId: "ward-14",
    number: "14A",
    name: "प्राथमिक विद्यालय, डेमो क्षेत्र",
    roomNo: "2",
    pollingDate: "2027-02-11",
    startTime: "07:00",
    endTime: "17:00",
  },
  {
    id: "booth-2",
    wardId: "ward-23",
    number: "23A",
    name: "पंचायत भवन, डेमो क्षेत्र",
    roomNo: "1",
    pollingDate: "2027-02-11",
    startTime: "07:00",
    endTime: "17:00",
  },
];

/* -------------------------------------------------------------------- admin */

export const adminStats: AdminStats = {
  users: { total: 148, active: 121 },
  organizations: { total: 37 },
  wards: { total: 96 },
  voters: { total: 41820 },
  subscriptions: { active: 29, expiringIn30Days: 4 },
  imports: { last30Days: 18 },
};
