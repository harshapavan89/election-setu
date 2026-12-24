/**
 * Script-agnostic search keys.
 *
 * Electoral rolls are in Devanagari or Telugu, but campaign workers type on a
 * Latin keyboard: "Ramesh" must find "रमेश", and "Geeta" must find "गीता".
 * A plain `includes` can never do that, so both sides are reduced to a common
 * key first — transliterated to Latin, then folded so the many legitimate
 * romanisations of one name collapse together.
 *
 * The fold is deliberately lossy. "Geeta", "Gita" and "Geetha" are one person
 * as far as a search box is concerned.
 */

const VIRAMA = /[\u094D\u0C4D]/; // Devanagari + Telugu halant

/** Independent vowels. */
const VOWELS: Record<string, string> = {
  // Devanagari
  "अ": "a", "आ": "aa", "इ": "i", "ई": "ii", "उ": "u", "ऊ": "uu",
  "ऋ": "ri", "ए": "e", "ऐ": "ai", "ओ": "o", "औ": "au", "ऑ": "o",
  // Telugu. ఏ and ఓ are long e and o, not the English "ee" and "oo".
  "అ": "a", "ఆ": "aa", "ఇ": "i", "ఈ": "ii", "ఉ": "u", "ఊ": "uu",
  "ఋ": "ri", "ఎ": "e", "ఏ": "e", "ఐ": "ai", "ఒ": "o", "ఓ": "o", "ఔ": "au",
};

/** Dependent vowel signs (matras). */
const MATRAS: Record<string, string> = {
  // Devanagari
  "ा": "aa", "ि": "i", "ी": "ii", "ु": "u", "ू": "uu", "ृ": "ri",
  "े": "e", "ै": "ai", "ो": "o", "ौ": "au", "ॉ": "o",
  // Telugu
  "ా": "aa", "ి": "i", "ీ": "ii", "ు": "u", "ూ": "uu", "ృ": "ri",
  "ె": "e", "ే": "e", "ై": "ai", "ొ": "o", "ో": "o", "ౌ": "au",
};

/** Consonants, which carry an inherent "a" unless a matra or virama follows. */
const CONSONANTS: Record<string, string> = {
  // Devanagari
  "क": "k", "ख": "kh", "ग": "g", "घ": "gh", "ङ": "ng",
  "च": "ch", "छ": "chh", "ज": "j", "झ": "jh", "ञ": "ny",
  "ट": "t", "ठ": "th", "ड": "d", "ढ": "dh", "ण": "n",
  "त": "t", "थ": "th", "द": "d", "ध": "dh", "न": "n",
  "प": "p", "फ": "ph", "ब": "b", "भ": "bh", "म": "m",
  "य": "y", "र": "r", "ल": "l", "ळ": "l", "व": "v",
  "श": "sh", "ष": "sh", "स": "s", "ह": "h",
  // Devanagari with nukta
  "क़": "k", "ख़": "kh", "ग़": "g", "ज़": "z", "ड़": "r", "ढ़": "rh", "फ़": "f",
  // Telugu
  "క": "k", "ఖ": "kh", "గ": "g", "ఘ": "gh", "ఙ": "ng",
  "చ": "ch", "ఛ": "chh", "జ": "j", "ఝ": "jh", "ఞ": "ny",
  "ట": "t", "ఠ": "th", "డ": "d", "ఢ": "dh", "ణ": "n",
  "త": "t", "థ": "th", "ద": "d", "ధ": "dh", "న": "n",
  "ప": "p", "ఫ": "ph", "బ": "b", "భ": "bh", "మ": "m",
  "య": "y", "ర": "r", "ఱ": "r", "ల": "l", "ళ": "l", "వ": "v",
  "శ": "sh", "ష": "sh", "స": "s", "హ": "h",
};

/** Anusvara, chandrabindu, visarga. */
const SIGNS: Record<string, string> = {
  "ं": "n", "ँ": "n", "ः": "h",
  "ం": "n", "ః": "h",
};

/** Devanagari and Telugu digits. */
const DIGITS: Record<string, string> = {
  "०": "0", "१": "1", "२": "2", "३": "3", "४": "4",
  "५": "5", "६": "6", "७": "7", "८": "8", "९": "9",
  "౦": "0", "౧": "1", "౨": "2", "౩": "3", "౪": "4",
  "౫": "5", "౬": "6", "౭": "7", "౮": "8", "౯": "9",
};

/** Indic text to a rough Latin spelling, inherent vowels and all. */
export function toLatin(input: string): string {
  const chars = Array.from(input.normalize("NFC"));
  let out = "";

  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];

    const consonant = CONSONANTS[ch];
    if (consonant !== undefined) {
      out += consonant;
      const next = chars[i + 1];
      if (next !== undefined && VIRAMA.test(next)) {
        i += 1; // the halant kills the inherent vowel
      } else if (next === undefined || MATRAS[next] === undefined) {
        out += "a";
      }
      continue;
    }

    const matra = MATRAS[ch];
    if (matra !== undefined) {
      out += matra;
      continue;
    }

    const vowel = VOWELS[ch];
    if (vowel !== undefined) {
      out += vowel;
      continue;
    }

    const sign = SIGNS[ch];
    if (sign !== undefined) {
      out += sign;
      continue;
    }

    const digit = DIGITS[ch];
    if (digit !== undefined) {
      out += digit;
      continue;
    }

    if (VIRAMA.test(ch)) continue; // a stray halant

    out += ch; // Latin, spaces, punctuation — left as they are
  }

  return out;
}

/**
 * Collapse a Latin spelling to its search key, so the spellings people
 * actually type all land on one string.
 */
function fold(latin: string): string {
  let s = latin.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  // Long vowels that Latin input writes as doubled letters: Geeta, Anoop.
  s = s.replace(/ee/g, "i").replace(/oo/g, "u");

  // Aspirates and digraphs, longest first.
  s = s
    .replace(/chh/g, "c")
    .replace(/ch/g, "c")
    .replace(/sh/g, "s")
    .replace(/kh/g, "k")
    .replace(/gh/g, "g")
    .replace(/jh/g, "j")
    .replace(/th/g, "t")
    .replace(/dh/g, "d")
    .replace(/ph/g, "f")
    .replace(/bh/g, "b")
    .replace(/rh/g, "r")
    .replace(/ng/g, "n")
    .replace(/ny/g, "n");

  // Letters that stand in for one another across romanisations.
  s = s
    .replace(/w/g, "v")
    .replace(/z/g, "j")
    .replace(/f/g, "p")
    .replace(/q/g, "k")
    .replace(/x/g, "ks")
    .replace(/y/g, "i");

  // Anything that is not a letter or digit cannot help a name search.
  s = s.replace(/[^a-z0-9]/g, "");

  // Drop every "a". Hindi deletes medial schwas in speech but not in script,
  // so कमला is typed "Kamla" as often as "Kamala", and रामप्रसाद comes out
  // "Ramprasad". Matching on what is left makes every spelling work. The
  // other vowels stay, so Mohan and Mohini remain distinct. An initial vowel
  // is never dropped in speech either, so it is kept: Anita is not Sunita.
  s = s.replace(/(?!^)a/g, "");

  // Doubled letters carry no information once folded this far.
  s = s.replace(/(.)\1+/g, "$1");

  return s;
}

/** The key a value is matched on, whatever script it is written in. */
export function searchKey(value: string): string {
  return fold(toLatin(value));
}

/**
 * True when `query` should be considered a match for `value`.
 *
 * The raw text is tried first, so typing in the same script as the roll stays
 * exact and fast; the cross-script key is the fallback.
 */
export function matchesQuery(value: string | null | undefined, query: string): boolean {
  if (!query.trim()) return true;
  if (!value) return false;

  const v = value.toLowerCase();
  const q = query.toLowerCase().trim();
  if (v.includes(q)) return true;

  const key = searchKey(q);
  if (!key) return true; // the query folded away to nothing — do not hide rows
  return searchKey(value).includes(key);
}

/* ------------------------------------------------------- display rendering */

/**
 * Roll names are held in the script the roll was printed in. These render
 * one in the script the user picked, so a Telugu speaker is not asked to
 * read Devanagari. Distinct from `searchKey` above, which is lossy on
 * purpose; these aim to be *readable*.
 */

/** Devanagari letters that have no Telugu counterpart at the +0x300 offset. */
const DEVA_TO_TELUGU_SPECIAL: Record<string, string> = {
  "ऑ": "ఆ", "ॉ": "ా", // no Telugu short o; the long vowel is the closest
  "क़": "క", "ख़": "ఖ", "ग़": "గ", "ज़": "జ", "ड़": "డ", "ढ़": "ఢ", "फ़": "ఫ",
  "ङ": "ఙ", "ऋ": "ఋ", "ॠ": "ౠ",
};

/**
 * Devanagari to Telugu.
 *
 * The two blocks are laid out in the same Brahmic order — क U+0915 against
 * క U+0C15 — so all but a handful of letters are a fixed +0x300 apart.
 */
export function toTelugu(input: string): string {
  let out = "";
  for (const ch of input.normalize("NFC")) {
    const special = DEVA_TO_TELUGU_SPECIAL[ch];
    if (special) {
      out += special;
      continue;
    }
    const code = ch.codePointAt(0)!;
    // 0x0901 so the anusvara and visarga come along too: संतोष needs its ं.
    if (code >= 0x0901 && code <= 0x094d) {
      out += String.fromCodePoint(code + 0x300);
      continue;
    }
    out += ch; // Latin, spaces, digits, and anything already Telugu
  }
  return out;
}

/**
 * Indic text to a Latin spelling a person would actually write.
 *
 * Unlike `toLatin`, this tracks which "a"s came from a consonant's inherent
 * vowel rather than from a matra, and drops the one at the end of a word:
 * रमेश is "Ramesh", not "Ramesha", while कमला keeps its final matra and
 * stays "Kamala".
 */
export function toReadableLatin(input: string): string {
  const chars = Array.from(input.normalize("NFC"));
  /** Marks an inherent vowel, so it can be dropped at a word boundary. */
  const SCHWA = "\u0001";
  let out = "";

  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];

    const consonant = CONSONANTS[ch];
    if (consonant !== undefined) {
      out += consonant;
      const next = chars[i + 1];
      if (next !== undefined && VIRAMA.test(next)) {
        i += 1;
      } else if (next === undefined || MATRAS[next] === undefined) {
        out += SCHWA;
      }
      continue;
    }

    const matra = MATRAS[ch];
    if (matra !== undefined) {
      out += matra;
      continue;
    }
    const vowel = VOWELS[ch];
    if (vowel !== undefined) {
      out += vowel;
      continue;
    }
    const sign = SIGNS[ch];
    if (sign !== undefined) {
      out += sign;
      continue;
    }
    const digit = DIGITS[ch];
    if (digit !== undefined) {
      out += digit;
      continue;
    }
    if (VIRAMA.test(ch)) continue;
    out += ch;
  }

  const dropped = out
    // A schwa at the end of a word is written by nobody: Ramesh, not Ramesha.
    .replace(new RegExp(`${SCHWA}(?=\\s|$)`, "g"), "")
    .replace(new RegExp(SCHWA, "g"), "a");

  // Long vowels are not doubled in everyday spelling: Sita, not Siitaa.
  const spelled = dropped.replace(/aa/g, "a").replace(/ii/g, "i").replace(/uu/g, "u");

  return spelled.replace(/(^|\s)(\p{L})/gu, (_m, lead: string, letter: string) =>
    lead + letter.toUpperCase(),
  );
}

const DEVANAGARI = /[\u0900-\u097F]/;
const TELUGU = /[\u0C00-\u0C7F]/;

/**
 * Render a name from the roll in the language the user chose.
 *
 * Only transliteration — the name is never translated, because a name is
 * not a word. Text already in the target script is returned untouched, and
 * so is anything with no Indic letters in it.
 */
export function localizeName(value: string, locale: "hi" | "en" | "te"): string {
  if (!value) return value;

  if (locale === "en") {
    if (!DEVANAGARI.test(value) && !TELUGU.test(value)) return value;
    return toReadableLatin(value);
  }

  if (locale === "te") {
    if (TELUGU.test(value)) return value;
    if (!DEVANAGARI.test(value)) return value; // Latin stays Latin
    return toTelugu(value);
  }

  return value; // Hindi: the rolls in this demo are already Devanagari
}
