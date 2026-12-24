/**
 * Build the four source images `@capacitor/assets` expects, from the PWA
 * icons the website already ships. Run once; re-run if public/icons changes.
 */
import sharp from "sharp";
import { mkdirSync } from "node:fs";

const NAVY = "#1b2a4b";
mkdirSync("assets", { recursive: true });

const icon = await sharp("public/icons/icon-512.png").resize(1024, 1024).png().toBuffer();
await sharp(icon).toFile("assets/icon.png");

// Adaptive icon: the mark at 62% so Android's circular/squircle masks never
// clip it, over a flat navy plate.
const mark = await sharp("public/icons/maskable-512.png").resize(634, 634).png().toBuffer();
await sharp({
  create: { width: 1024, height: 1024, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
})
  .composite([{ input: mark, gravity: "centre" }])
  .png()
  .toFile("assets/icon-foreground.png");

await sharp({ create: { width: 1024, height: 1024, channels: 4, background: NAVY } })
  .png()
  .toFile("assets/icon-background.png");

// Splash: wordmark centred on navy, square so it survives any orientation.
const wordmark = await sharp("public/logo.png").resize({ width: 1100 }).png().toBuffer();
for (const name of ["splash.png", "splash-dark.png"]) {
  await sharp({ create: { width: 2732, height: 2732, channels: 4, background: NAVY } })
    .composite([{ input: wordmark, gravity: "centre" }])
    .png()
    .toFile(`assets/${name}`);
}

console.log("assets/ written: icon, icon-foreground, icon-background, splash, splash-dark");
