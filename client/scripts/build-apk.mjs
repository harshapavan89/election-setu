/**
 * Build the Android package with the Gradle wrapper that `cap add android`
 * generated, and copy the result somewhere findable.
 *
 * Usage: node scripts/build-apk.mjs [debug|release]
 *
 * Needs a JDK 21 and the Android SDK. If either is missing this prints what
 * to install rather than letting Gradle fail with a stack trace.
 */
import { spawnSync } from "node:child_process";
import { statSync, existsSync, mkdirSync, copyFileSync, readdirSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const androidDir = join(root, "android");
const variant = (process.argv[2] ?? "debug").toLowerCase();

if (!["debug", "release"].includes(variant)) {
  console.error(`Unknown variant "${variant}". Use debug or release.`);
  process.exit(1);
}

if (!existsSync(androidDir)) {
  console.error("No android/ folder. Run:  npx cap add android");
  process.exit(1);
}

const sdk = process.env.ANDROID_HOME ?? process.env.ANDROID_SDK_ROOT;
if (!sdk || !existsSync(sdk)) {
  console.error(
    [
      "Android SDK not found.",
      "",
      "Set ANDROID_HOME to the SDK folder, or install the command-line tools:",
      "  https://developer.android.com/studio#command-line-tools-only",
      "",
      "Then:  sdkmanager \"platform-tools\" \"platforms;android-35\" \"build-tools;35.0.0\"",
    ].join("\n"),
  );
  process.exit(1);
}

/*
 * This script only drives Gradle. The web bundle is built and copied by
 * `npm run sync:android`, which `npm run apk:*` runs first — invoking this
 * file on its own packages whatever was synced last, which looks like a
 * successful build and ships stale screens. Warn rather than guess, since
 * packaging an already-synced tree is a legitimate thing to want.
 */
const synced = join(androidDir, "app", "src", "main", "assets", "public", "index.html");
if (existsSync(synced)) {
  const ageMinutes = (Date.now() - statSync(synced).mtimeMs) / 60000;
  if (ageMinutes > 10) {
    console.warn(
      `\n! assets/public was synced ${Math.round(ageMinutes)} minutes ago.\n` +
        "  This step does not rebuild it. For current code run: npm run apk:" +
        `${variant}\n`,
    );
  }
} else {
  console.error(
    "\nNo web bundle at android/app/src/main/assets/public.\n" +
      `Run: npm run apk:${variant}\n`,
  );
  process.exit(1);
}

const isWindows = process.platform === "win32";
const gradlew = join(androidDir, isWindows ? "gradlew.bat" : "gradlew");
const task = variant === "debug" ? "assembleDebug" : "assembleRelease";

console.log(`\n> ${gradlew} ${task}\n`);
const result = spawnSync(gradlew, [task, "--no-daemon"], {
  cwd: androidDir,
  stdio: "inherit",
  shell: isWindows,
});

if (result.status !== 0) process.exit(result.status ?? 1);

const outDir = join(androidDir, "app", "build", "outputs", "apk", variant);
const apks = existsSync(outDir) ? readdirSync(outDir).filter((f) => f.endsWith(".apk")) : [];

if (apks.length === 0) {
  console.error(`Gradle succeeded but no .apk was found in ${outDir}`);
  process.exit(1);
}

const dist = join(root, "dist-apk");
mkdirSync(dist, { recursive: true });

for (const apk of apks) {
  const target = join(dist, `ElectionSetu-${variant}.apk`);
  copyFileSync(join(outDir, apk), target);
  console.log(`\nAPK: ${target}`);
}
