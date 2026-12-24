/**
 * Checks the cross-script name matcher. Run with `npm run check:translit`.
 * Kept out of src/ so the app build never sees the .ts import specifier.
 */
import { localizeName, matchesQuery, searchKey } from "../src/lib/translit.ts";

const cases: [string, string, boolean][] = [
  ["रमेश", "Ramesh", true],
  ["रमेश", "ramesh", true],
  ["रमेश", "रमे", true],
  ["सीता", "Sita", true],
  ["सीता", "Seeta", true],
  ["गीता", "Geeta", true],
  ["गीता", "Gita", true],
  ["गीता", "Geetha", true],
  ["मोहन", "Mohan", true],
  ["मोहन", "Mohana", true],
  ["कमला", "Kamla", true],
  ["कमला", "Kamala", true],
  ["सुरेश", "Suresh", true],
  ["श्याम लाल", "Shyam Lal", true],
  ["श्याम लाल", "shyamlal", true],
  ["रामप्रसाद", "Ramprasad", true],
  ["भगवान दास", "Bhagwan Das", true],
  ["ఓటరు", "otaru", true],
  ["రమేష్", "Ramesh", true],
  ["రమేష్", "रमेश", true],
  ["प्रकाश", "Prakash", true],
  ["अनिता", "Anita", true],
  ["विनोद", "Vinod", true],
  ["उषा", "Usha", true],
  ["हरीश", "Harish", true],
  // must NOT match
  ["रमेश", "Suresh", false],
  ["सीता", "Mohan", false],
  ["गीता", "zzz", false],
];

let bad = 0;
for (const [value, query, want] of cases) {
  const got = matchesQuery(value, query);
  const mark = got === want ? "ok  " : "FAIL";
  if (got !== want) bad += 1;
  if (got !== want) console.log(`${mark} ${value} ~ ${query}  key(${searchKey(value)}) vs key(${searchKey(query)})`);
}
console.log(bad === 0 ? `all ${cases.length} match cases passed` : `${bad} of ${cases.length} FAILED`);
let failures = bad;

const GIVEN = ["रमेश","सीता","मोहन","गीता","कमला","सुरेश","अनिता","राजेश","सुनीता","विनोद","पूजा","दिनेश","रेखा","अजय","मीना","संतोष","किरण","हरीश","शारदा","प्रकाश","ललिता","मनोज","सरिता","अशोक","उषा"];
const keys2 = new Map<string,string[]>();
for (const n of GIVEN) { const k = searchKey(n); keys2.set(k, [...(keys2.get(k)??[]), n]); }
console.log("distinct keys:", keys2.size, "of", GIVEN.length);
for (const [k, ns] of keys2) if (ns.length > 1) console.log("  COLLISION", k, ns.join(" / "));
// a Latin query must hit exactly the one intended name
const probes: [string,string][] = [["Ramesh","रमेश"],["Rajesh","राजेश"],["Suresh","सुरेश"],["Dinesh","दिनेश"],["Harish","हरीश"],["Sunita","सुनीता"],["Anita","अनिता"],["Sarita","सरिता"],["Lalita","ललिता"],["Manoj","मनोज"],["Ashok","अशोक"],["Kiran","किरण"],["Pooja","पूजा"],["Rekha","रेखा"],["Meena","मीना"],["Santosh","संतोष"],["Prakash","प्रकाश"],["Sharda","शारदा"],["Vinod","विनोद"],["Usha","उषा"],["Ajay","अजय"]];
let bad2=0;
for (const [q, want] of probes) {
  const hits = GIVEN.filter(n => matchesQuery(n, q));
  const ok = hits.length === 1 && hits[0] === want;
  if (!ok) { bad2++; console.log(`  ${q} -> [${hits.join(", ")}] expected only ${want}`); }
}
console.log(bad2 === 0 ? `all ${probes.length} Latin probes hit exactly one name` : `${bad2} probes ambiguous`);

failures += bad2 + (keys2.size === GIVEN.length ? 0 : 1);
/*
 * Round trip: whatever a name is rendered as on screen must find it again.
 * A worker reading "Ramesh" off the list and typing it back has to get a
 * hit, in every language the list can be shown in.
 */
let bad3 = 0;
for (const n of GIVEN) {
  for (const loc of ["en", "te", "hi"] as const) {
    const shown = localizeName(n, loc);
    if (!matchesQuery(n, shown)) {
      bad3 += 1;
      console.log(`  ${loc}: typing "${shown}" does not find ${n}`);
    }
  }
}
console.log(bad3 === 0 ? `all ${GIVEN.length * 3} displayed forms search back` : `${bad3} round trips FAILED`);

failures += bad3;
if (failures > 0) process.exit(1);
