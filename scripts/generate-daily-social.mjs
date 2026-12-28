#!/usr/bin/env node
/**
 * Waytoast 7-Day Global Web-to-Social Content Factory
 * Records LIVE interactions on https://waytoast.com/?lang=en using Playwright Chromium,
 * composites 9:16 Reels (MP4), 9:16 Story (MP4), and 4:5 Feed Post (JPG) via Python PIL + FFmpeg,
 * and optionally uploads them to Cloudflare Worker MEDIA_KV (`--upload`).
 *
 * Usage:
 *   node scripts/generate-daily-social.mjs                  # auto-selects today's weekday scenario
 *   node scripts/generate-daily-social.mjs --day=wednesday  # override scenario
 *   node scripts/generate-daily-social.mjs --upload         # upload to waytoast-agents MEDIA_KV
 */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright-core");

const SCRIPT_DIR = path.dirname(new URL(import.meta.url).pathname);
const OVERLAY_PY = path.join(SCRIPT_DIR, "render-social-overlays.py");
const OUT_DIR = path.join(SCRIPT_DIR, "..", "out-social");
const WORKER_URL = (process.env.WORKER_PUBLIC_URL || "https://waytoast-agents.snnnrgz.workers.dev").replace(/\/+$/, "");

const DAY_NAMES = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

const SCENARIOS = {
  monday: {
    id: "monday-6month-radar",
    badge: "WAYTOAST · 6-MONTH LIVE RADAR",
    hook1: "Stop picking flight dates",
    hook2: "blindly.",
    sub: "Scan 6 months of live GDS fares in 5 seconds",
    cta: "Try it free at waytoast.com",
    url: "https://waytoast.com/?lang=en&from=LON&to=ROM",
    scrollSteps: [340, 420, 420],
    caption:
      "Stop picking travel dates blindly ✈️🌍\n\nWaytoast scans 6 months of live GDS fares side by side — so you immediately see the cheapest month and exact live tickets with zero markup.\n\n🔍 Try it free: https://waytoast.com\n⚡ Daily fare drops on Telegram: @waytoast\n\n#waytoast #cheapflights #flightdeals #travelhacks #smarttravel #europe",
    postCaption:
      "6 months of live flight prices on one screen 📅✈️\n\nInstead of guessing dates one by one, Waytoast verifies live GDS fares across every month so you lock in the real lowest window.\n\n🔍 Scan your route: https://waytoast.com\n⚡ Telegram radar: @waytoast\n\n#waytoast #cheapflights #flightdeals #travelplanning",
  },
  tuesday: {
    id: "tuesday-flight-vs-train",
    badge: "WAYTOAST · FLIGHT VS RAIL",
    hook1: "London to Paris:",
    hook2: "Flight or High-Speed Train?",
    sub: "Real door-to-door time compared side by side",
    cta: "Compare routes at waytoast.com",
    url: "https://waytoast.com/?lang=en&from=LON&to=PAR",
    scrollSteps: [520, 480, 360],
    caption:
      "Flight vs. High-Speed Train: which actually wins door-to-door? ✈️🚄\n\nOnce you add airport transit and security, rail often beats flying under 700 km. Waytoast compares flights, trains, buses, ferries & transfers on one screen.\n\n🔍 Check your route: https://waytoast.com\n⚡ Daily drops on Telegram: @waytoast\n\n#waytoast #flightvstrain #europetravel #smarttravel #traveltips",
    postCaption:
      "Under 700 km, a 1-hour flight actually takes ~3.5 hours door-to-door 🚄✈️\n\nWaytoast compares real flight, train, bus, ferry, and transfer options side by side.\n\n🔍 Compare now: https://waytoast.com\n⚡ Telegram: @waytoast\n\n#waytoast #europetravel #traintravel #smarttravel",
  },
  wednesday: {
    id: "wednesday-nearest-airport",
    badge: "WAYTOAST · NEAREST AIRPORT FINDER",
    hook1: "Dream destination with",
    hook2: "no airport?",
    sub: "Type any town or island — get closest airports + km",
    cta: "Search any place at waytoast.com",
    url: "https://waytoast.com/?lang=en&from=LON&to=NAP",
    typeDestination: "Amalfi",
    scrollSteps: [280, 380, 360],
    caption:
      "Visiting Amalfi, Lake Como, Hallstatt, or Cappadocia? 📍✈️\n\nJust type any town, beach, or island into Waytoast — it automatically finds the closest commercial airports with exact km distances and live flights.\n\n🔍 Try it free: https://waytoast.com\n⚡ Telegram deals: @waytoast\n\n#waytoast #amalficoast #travelhacks #cheapflights #europetravel",
    postCaption:
      "No airport? No problem 📍✈️\n\nWaytoast resolves 5,300+ global airports and shows exact distances for iconic regions without their own runway.\n\n🔍 Explore now: https://waytoast.com/guides/nearest-airport-guide\n⚡ Telegram: @waytoast\n\n#waytoast #travelguide #amalfi #smarttravel",
  },
  thursday: {
    id: "thursday-visa-free-deals",
    badge: "WAYTOAST · VISA-FREE ESCAPES",
    hook1: "Cheapest visa-free",
    hook2: "city breaks this season.",
    sub: "Live 6-month scan for Tbilisi, Belgrade, Bangkok & more",
    cta: "Explore deals at waytoast.com",
    url: "https://waytoast.com/?lang=en&from=BER&to=BEG",
    scrollSteps: [340, 420, 380],
    caption:
      "Skip the visa paperwork and fly for less 🌍✈️\n\nScan 6 months of live fares to top high-value visa-free & easy-entry hubs like Belgrade, Tbilisi, Bangkok, and Tokyo — all verified in real time.\n\n🔍 Find your window: https://waytoast.com\n⚡ Daily fare drops: @waytoast\n\n#waytoast #visafreetravel #cheapflights #budgettravel #flightdeals",
    postCaption:
      "High-value visa-free escapes verified with live GDS fares 🌍✈️\n\nSee the cheapest months, live hotel maps, and instant eSIM options in one place.\n\n🔍 Try free: https://waytoast.com\n⚡ Telegram: @waytoast\n\n#waytoast #visafree #cheapflights #smarttravel",
  },
  friday: {
    id: "friday-full-ecosystem",
    badge: "WAYTOAST · ALL-IN-ONE TRIP",
    hook1: "Flight, Hotel, Transfer",
    hook2: "& eSIM — one screen.",
    sub: "Pre-filled dates across live hotels, Kiwitaxi & Welcome Pickups",
    cta: "Plan smarter at waytoast.com",
    url: "https://waytoast.com/?lang=en&from=PAR&to=BCN",
    scrollSteps: [620, 520, 440],
    caption:
      "Why open 8 tabs to plan one trip? ✈️🏨🚐\n\nSearch once on Waytoast: compare 6-month live flights, live hotel maps, fixed-price airport transfers (Welcome Pickups & Kiwitaxi), rental cars, and arrival eSIM with dates pre-filled.\n\n🔍 Plan free: https://waytoast.com\n⚡ Telegram: @waytoast\n\n#waytoast #travelplanning #airporttransfer #smarttravel #cheapflights",
    postCaption:
      "One search → Flights + Live Hotel Map + Fixed-Price Airport Transfer + Car Rental + eSIM ✈️🚐\n\nZero markup, pre-filled dates, 10 languages & 16 currencies.\n\n🔍 Try free: https://waytoast.com\n⚡ Telegram: @waytoast\n\n#waytoast #travelapp #smarttravel #flightdeals",
  },
  saturday: {
    id: "saturday-baggage-filter",
    badge: "WAYTOAST · ZERO HIDDEN FEES",
    hook1: "Cheap ticket trap?",
    hook2: "Check With Baggage.",
    sub: "Filter Direct Only & Checked Baggage in one tap",
    cta: "Compare real fares at waytoast.com",
    url: "https://waytoast.com/?lang=en&from=LON&to=BCN",
    scrollSteps: [480, 480, 420],
    caption:
      "That €29 ticket isn't always cheapest once you add a suitcase 🧳✈️\n\nWaytoast's live GDS filters let you toggle Direct Only and With Baggage in one tap — so you compare true all-in airline & agency fares.\n\n🔍 Check real prices: https://waytoast.com\n⚡ Telegram: @waytoast\n\n#waytoast #travelhacks #cheapflights #baggage #flighttips",
    postCaption:
      "Never get caught by hidden baggage fees again 🧳✈️\n\nToggle 'Direct Only' and 'With Baggage' on Waytoast to see true all-in fares across airlines and licensed agencies.\n\n🔍 Compare now: https://waytoast.com\n⚡ Telegram: @waytoast\n\n#waytoast #flightdeals #traveltips #smarttravel",
  },
  sunday: {
    id: "sunday-global-radar",
    badge: "WAYTOAST · WEEKLY FARE RADAR",
    hook1: "Where will your next",
    hook2: "cheapest flight go?",
    sub: "5,300+ airports · 10 languages · 16 currencies",
    cta: "Scan 6 months free at waytoast.com",
    url: "https://waytoast.com/?lang=en&from=PAR&to=FCO",
    scrollSteps: [320, 420, 420],
    caption:
      "Sunday planning made effortless 🌍✈️\n\nWatch your route come alive across 5,300+ global airports and uncover the lowest round-trip dates across the next 6 months in seconds.\n\n🔍 Start free: https://waytoast.com\n⚡ Daily fare drops on Telegram: @waytoast\n\n#waytoast #sundaytravel #cheapflights #flightdeals #wanderlust",
    postCaption:
      "Your weekly global flight radar is live 🌍✈️\n\nCompare 6 months of flexible dates, live GDS tickets, and door-to-door transport across 5,300+ airports.\n\n🔍 Try free: https://waytoast.com\n⚡ Telegram: @waytoast\n\n#waytoast #cheapflights #travelradar #smarttravel",
  },
};

function runCmd(cmd, args) {
  execFileSync(cmd, args, { stdio: "inherit" });
}

async function uploadToKv(key, filePath, token) {
  const buf = fs.readFileSync(filePath);
  const res = await fetch(`${WORKER_URL}/media/upload?key=${encodeURIComponent(key)}`, {
    method: "POST",
    headers: {
      "X-Admin-Token": token,
      "Content-Type": "application/octet-stream",
    },
    body: buf,
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Upload failed for ${key} (${res.status}): ${text}`);
  }
  console.log(`  ✔ Uploaded ${key} (${Math.round(buf.byteLength / 1024)} KB)`);
  return JSON.parse(text);
}

async function main() {
  const dayArg = process.argv.find((a) => a.startsWith("--day="))?.split("=")[1];
  const shouldUpload = process.argv.includes("--upload");
  const todayKey = dayArg && SCENARIOS[dayArg] ? dayArg : DAY_NAMES[new Date().getUTCDay()];
  const scenario = SCENARIOS[todayKey] || SCENARIOS.monday;
  const dateStr = new Date().toISOString().slice(0, 10);
  const workDir = path.join(OUT_DIR, `${dateStr}-${scenario.id}`);
  fs.mkdirSync(workDir, { recursive: true });

  const rawVideoDir = path.join(workDir, "raw");
  fs.mkdirSync(rawVideoDir, { recursive: true });

  console.log(`[1/4] Recording LIVE waytoast.com (${todayKey}: ${scenario.id})...`);
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 410, height: 620 },
    deviceScaleFactor: 1,
    locale: "en-US",
    recordVideo: {
      dir: rawVideoDir,
      size: { width: 410, height: 620 },
    },
  });

  await context.addInitScript(() => {
    try {
      localStorage.setItem("wt_cookie_consent", "accepted");
      localStorage.setItem(
        "waytoast_cookie_consent_v1",
        JSON.stringify({ essential: true, analytics: true, ads: false, ts: Date.now() })
      );
      localStorage.setItem("wt_pwa_dismissed", "1");
      localStorage.setItem("wt_theme", "light");
      localStorage.setItem("waytoast_locale_v1", "en");
      localStorage.setItem("waytoast_currency_v1", "EUR");
      localStorage.setItem("wt_currency", "EUR");
    } catch {}
  });

  const page = await context.newPage();
  await page.goto(scenario.url, { waitUntil: "load", timeout: 45000 });
  await page.waitForTimeout(1200);

  // Dismiss cookie banner if visible
  const acceptBtn = page.getByRole("button", { name: /Accept All/i });
  if (await acceptBtn.isVisible().catch(() => false)) {
    await acceptBtn.click().catch(() => {});
    await page.waitForTimeout(400);
  }

  // Force EUR currency so global viewers see € instead of local Mac IP currency
  const currSelect = page.locator("select").first();
  if (await currSelect.isVisible().catch(() => false)) {
    await currSelect.selectOption("EUR").catch(() => {});
    await page.waitForTimeout(600);
  }

  // Trigger search
  const searchBtn = page.locator("button[type='submit']").first();
  if (await searchBtn.isVisible().catch(() => false)) {
    await searchBtn.click().catch(() => {});
  }

  // Wait for 6-month live cards & animated plane backdrop
  await page.waitForTimeout(3800);

  const [s1, s2, s3] = scenario.scrollSteps;
  const postShotPath = path.join(workDir, "post-shot.png");

  // Scroll to focal section & take crisp Feed Post screenshot
  await page.evaluate((y) => window.scrollBy({ top: y, behavior: "smooth" }), s1);
  await page.waitForTimeout(1800);
  await page.screenshot({ path: postShotPath, fullPage: false });

  // Continue smooth cinematic scroll through results
  await page.evaluate((y) => window.scrollBy({ top: y, behavior: "smooth" }), s2);
  await page.waitForTimeout(2600);
  await page.evaluate((y) => window.scrollBy({ top: y, behavior: "smooth" }), s3);
  await page.waitForTimeout(2600);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
  await page.waitForTimeout(2000);

  const videoPath = await page.video().path();
  await context.close();
  await browser.close();

  console.log(`[2/4] Rendering studio overlays & 4:5 Feed Post...`);
  const reelOverlay = path.join(workDir, "reel-overlay.png");
  const storyOverlay = path.join(workDir, "story-overlay.png");
  const outPost = path.join(workDir, `post-${dateStr}.jpg`);

  runCmd("python3", [
    OVERLAY_PY,
    "--mode", "video-overlays",
    "--out-reel-overlay", reelOverlay,
    "--out-story-overlay", storyOverlay,
    "--badge", scenario.badge,
    "--hook1", scenario.hook1,
    "--hook2", scenario.hook2,
    "--sub", scenario.sub,
    "--cta", scenario.cta,
  ]);

  runCmd("python3", [
    OVERLAY_PY,
    "--mode", "feed-post",
    "--screenshot", postShotPath,
    "--out-post", outPost,
    "--badge", scenario.badge,
    "--hook1", scenario.hook1,
    "--hook2", scenario.hook2,
    "--cta", scenario.cta,
  ]);

  console.log(`[3/4] Compositing 1080x1920 Reels (MP4) + Story (MP4) via FFmpeg...`);
  const outReel = path.join(workDir, `reel-${dateStr}.mp4`);
  const outStory = path.join(workDir, `story-${dateStr}.mp4`);

  runCmd("ffmpeg", [
    "-y",
    "-ss", "3.2",
    "-t", "13.0",
    "-i", videoPath,
    "-loop", "1",
    "-i", reelOverlay,
    "-f", "lavfi",
    "-t", "13.0",
    "-i", "aevalsrc='0.04*sin(2*PI*220*t)*exp(-mod(t,2.2)*0.9)+0.03*sin(2*PI*330*t)*exp(-mod(t+0.5,2.2)*0.9)+0.025*sin(2*PI*440*t)*exp(-mod(t+1.1,2.2)*1.1)':s=44100:c=stereo",
    "-filter_complex",
    "[0:v]scale=820:1240:flags=lanczos,fps=30[vid];color=c=#0B1622:s=1080x1920:r=30:d=13.0[bg];[bg][vid]overlay=130:365:shortest=1[comp];[comp][1:v]overlay=0:0:shortest=1,drawbox=x=0:y=1910:w='iw*t/13.0':h=10:color=#29B6A5@0.95:t=fill[outv]",
    "-map", "[outv]",
    "-map", "2:a",
    "-c:v", "libx264",
    "-profile:v", "high",
    "-level", "4.0",
    "-pix_fmt", "yuv420p",
    "-crf", "20",
    "-preset", "medium",
    "-c:a", "aac",
    "-b:a", "128k",
    "-movflags", "+faststart",
    "-shortest",
    outReel,
  ]);

  runCmd("ffmpeg", [
    "-y",
    "-ss", "3.6",
    "-t", "9.5",
    "-i", videoPath,
    "-loop", "1",
    "-i", storyOverlay,
    "-f", "lavfi",
    "-t", "9.5",
    "-i", "aevalsrc='0.04*sin(2*PI*220*t)*exp(-mod(t,2.2)*0.9)+0.03*sin(2*PI*330*t)*exp(-mod(t+0.5,2.2)*0.9)':s=44100:c=stereo",
    "-filter_complex",
    "[0:v]scale=820:1240:flags=lanczos,fps=30[vid];color=c=#0B1622:s=1080x1920:r=30:d=9.5[bg];[bg][vid]overlay=130:365:shortest=1[comp];[comp][1:v]overlay=0:0:shortest=1[outv]",
    "-map", "[outv]",
    "-map", "2:a",
    "-c:v", "libx264",
    "-profile:v", "high",
    "-level", "4.0",
    "-pix_fmt", "yuv420p",
    "-crf", "21",
    "-preset", "medium",
    "-c:a", "aac",
    "-b:a", "128k",
    "-movflags", "+faststart",
    "-shortest",
    outStory,
  ]);

  const metaObj = {
    dateStr,
    day: todayKey,
    scenarioId: scenario.id,
    badge: scenario.badge,
    hook: `${scenario.hook1} ${scenario.hook2}`,
    reelCaption: scenario.caption,
    postCaption: scenario.postCaption,
    ytTitle: `${scenario.hook1} ${scenario.hook2} — Waytoast ✈️ #shorts #cheapflights`.slice(0, 95),
    tiktokCaption: `${scenario.hook1} ${scenario.hook2} ✈️🌍 Try free at waytoast.com ⚡ Telegram: @waytoast #cheapflights #travelhacks #waytoast`,
  };
  const outMeta = path.join(workDir, `meta-${dateStr}.json`);
  fs.writeFileSync(outMeta, JSON.stringify(metaObj, null, 2), "utf8");
  fs.writeFileSync(path.join(workDir, "caption.txt"), scenario.caption, "utf8");

  console.log("\n[4/4] Generated daily global pack:");
  console.log("  REEL :", outReel, `(${Math.round(fs.statSync(outReel).size / 1024)} KB)`);
  console.log("  STORY:", outStory, `(${Math.round(fs.statSync(outStory).size / 1024)} KB)`);
  console.log("  POST :", outPost, `(${Math.round(fs.statSync(outPost).size / 1024)} KB)`);

  if (shouldUpload) {
    const token = process.env.ADMIN_API_TOKEN;
    if (!token) {
      throw new Error("ADMIN_API_TOKEN env var is required when using --upload");
    }
    console.log("\n[UPLOAD] Uploading daily pack to waytoast-agents MEDIA_KV...");
    await uploadToKv(`daily-${dateStr}.mp4`, outReel, token);
    await uploadToKv(`daily-reel-${dateStr}.mp4`, outReel, token);
    await uploadToKv(`daily-story-${dateStr}.mp4`, outStory, token);
    await uploadToKv(`daily-post-${dateStr}.jpg`, outPost, token);
    await uploadToKv(`daily-meta-${dateStr}.json`, outMeta, token);
    console.log("[UPLOAD] All 5 KV keys uploaded cleanly (7-day auto-expiry).");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
