import crypto from "node:crypto";

/**
 * Electoral-roll PDF parser.
 *
 * Indian rolls are published per state and the layout is not standardised:
 * label wording, field order and column counts all vary. This parser reads
 * the forms it recognises and marks everything else invalid for the user to
 * correct on the preview screen. It never guesses a missing name, age or
 * relation, and it never drops a row quietly — an unparsed block becomes an
 * INVALID row carrying the raw text, so the count the user sees is the count
 * the PDF contained.
 */

export type ParsedGender = "MALE" | "FEMALE" | "OTHER" | "UNKNOWN";

export interface ParsedRow {
  rowNumber: number;
  serialNo: number | null;
  name: string | null;
  relationType: string | null;
  relationName: string | null;
  houseNo: string | null;
  age: number | null;
  gender: ParsedGender;
  epicNumber: string | null;
  /** Kept so the preview can show what the PDF actually said. */
  rawText: string;
  errors: string[];
}

export interface ParseOutcome {
  rows: ParsedRow[];
  /** Ward number if the header declared one; the caller may override it. */
  wardNumber: string | null;
  /** True when no block matched any known layout at all. */
  unrecognised: boolean;
}

const LABELS = {
  name: /(?:नाम|Name)\s*[:：]\s*(.+)/u,
  father: /(?:पिता\s*का\s*नाम|पिता|Father(?:'s)?\s*Name)\s*[:：]\s*(.+)/u,
  husband: /(?:पति\s*का\s*नाम|पति|Husband(?:'s)?\s*Name)\s*[:：]\s*(.+)/u,
  mother: /(?:माता\s*का\s*नाम|माता|Mother(?:'s)?\s*Name)\s*[:：]\s*(.+)/u,
  other: /(?:अन्य|Other)\s*[:：]\s*(.+)/u,
  house: /(?:मकान\s*(?:संख्या|नं\.?)|गृह\s*संख्या|House\s*(?:No\.?|Number))\s*[:：]\s*(.+)/u,
  age: /(?:आयु|उम्र|Age)\s*[:：]\s*(\d{1,3})/u,
  gender: /(?:लिंग|Gender|Sex)\s*[:：]\s*([^\s,|]+)/u,
  ward: /(?:वार्ड|Ward)\s*(?:संख्या|सं\.?|No\.?|Number)?\s*[:：]?\s*([\w\u0900-\u097F-]+)/u,
};

/** A 3-letter prefix then 7 digits, the standard EPIC form. */
const EPIC = /\b([A-Z]{3}\d{7})\b/;

/** A serial number at the start of a block: "12." or "12)" or "12 ". */
const LEADING_SERIAL = /^\s*(\d{1,5})\s*[.)\]]?\s/;

function cleanValue(value: string): string {
  return value
    .replace(/\s{2,}.*$/u, "") // a second column ran onto the same line
    .replace(/[|•]+/gu, " ")
    .trim();
}

function parseGender(value: string | null): ParsedGender {
  if (!value) return "UNKNOWN";
  const v = value.trim().toLowerCase();
  if (/^(पुरुष|पु|male|m)$/u.test(v)) return "MALE";
  if (/^(महिला|स्त्री|म|female|f)$/u.test(v)) return "FEMALE";
  if (/^(अन्य|other|o|t|third)$/u.test(v)) return "OTHER";
  return "UNKNOWN";
}

function match(block: string, pattern: RegExp): string | null {
  const found = block.match(pattern);
  return found?.[1] ? cleanValue(found[1]) : null;
}

/**
 * Splits the page text into one block per elector.
 *
 * Rolls print three electors to a row, so a plain line split interleaves
 * them. Splitting on the leading serial number keeps each elector's labels
 * together for the layouts seen so far.
 */
function splitBlocks(text: string): string[] {
  const normalised = text.replace(/\r\n?/g, "\n").replace(/\u00a0/g, " ");
  const parts = normalised.split(/\n(?=\s*\d{1,5}\s*[.)\]]\s)/u);
  return parts.map((part) => part.trim()).filter((part) => part.length > 0);
}

function looksLikeHeader(block: string): boolean {
  return (
    !LABELS.name.test(block) &&
    !EPIC.test(block) &&
    /(?:निर्वाचक|मतदाता\s*सूची|Electoral\s*Roll|Assembly|विधान\s*सभा|भाग\s*संख्या)/u.test(block)
  );
}

export function parseVoterRoll(text: string): ParseOutcome {
  const wardNumber = match(text.slice(0, 4000), LABELS.ward);
  const blocks = splitBlocks(text);
  const rows: ParsedRow[] = [];
  let rowNumber = 0;
  let recognised = 0;

  for (const block of blocks) {
    if (looksLikeHeader(block)) continue;

    const hasName = LABELS.name.test(block);
    const hasEpic = EPIC.test(block);
    const hasSerial = LEADING_SERIAL.test(block);

    // Page furniture: no name, no EPIC, no serial. Not an elector, so not a
    // row — counting it would inflate the total the user is shown.
    if (!hasName && !hasEpic && !hasSerial) continue;

    rowNumber += 1;
    if (hasName) recognised += 1;

    const father = match(block, LABELS.father);
    const husband = father ? null : match(block, LABELS.husband);
    const mother = father || husband ? null : match(block, LABELS.mother);
    const otherRelation = father || husband || mother ? null : match(block, LABELS.other);

    const relationName = father ?? husband ?? mother ?? otherRelation;
    const relationType = father
      ? "पिता"
      : husband
        ? "पति"
        : mother
          ? "माता"
          : otherRelation
            ? "अन्य"
            : null;

    const serialText = block.match(LEADING_SERIAL)?.[1];
    const ageText = match(block, LABELS.age);

    const row: ParsedRow = {
      rowNumber,
      serialNo: serialText ? Number(serialText) : null,
      name: match(block, LABELS.name),
      relationType,
      relationName,
      houseNo: match(block, LABELS.house),
      age: ageText ? Number(ageText) : null,
      gender: parseGender(match(block, LABELS.gender)),
      epicNumber: block.match(EPIC)?.[1] ?? null,
      rawText: block.slice(0, 800),
      errors: [],
    };

    rows.push({ ...row, errors: validateRow(row) });
  }

  return {
    rows,
    wardNumber,
    // If almost nothing carried a name, this is a layout we do not read —
    // better to say so than to present a page of empty corrections.
    unrecognised: rows.length > 0 && recognised / rows.length < 0.2,
  };
}

/** The fields a voter row cannot be saved without. */
export function validateRow(row: Pick<ParsedRow, "serialNo" | "name" | "relationName" | "age">): string[] {
  const errors: string[] = [];
  if (!row.serialNo || row.serialNo < 1) errors.push("Serial number is missing.");
  if (!row.name || row.name.length < 2) errors.push("Name is missing.");
  if (!row.relationName || row.relationName.length < 2) {
    errors.push("Father's or husband's name is missing.");
  }
  if (row.age !== null && (row.age < 18 || row.age > 120)) {
    errors.push("Age must be between 18 and 120.");
  }
  return errors;
}

/**
 * Duplicate key. Hashing means the comparison never holds raw names in an
 * index, and the same roll uploaded twice collides on the unique constraint
 * instead of creating a second copy of every elector.
 */
export function dedupeHash(wardId: string, serialNo: number, name: string, relationName: string): string {
  return crypto
    .createHash("sha256")
    .update(`${wardId}|${serialNo}|${name.trim()}|${relationName.trim()}`)
    .digest("hex");
}
