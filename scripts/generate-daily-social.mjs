#!/usr/bin/env node
/**
 * Waytoast 7-Day Global Resort-Backdrop + 3D-Typography Social Factory
 * 100% CAPTCHA-free (zero headless browser scraping of Cloudflare-protected pages!).
 * Generates daily 1080x1920 Reels (MP4), 1080x1920 Story (MP4), and 1080x1350 Feed Post (JPG)
 * featuring HD vacation/resort backdrops with cinematic Ken Burns motion, 3D extruded typography,
 * official Waytoast 3D icons, and integrity-checked upload to Cloudflare Worker MEDIA_KV.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const SCRIPT_DIR = path.dirname(new URL(import.meta.url).pathname);
const RENDER_PY = path.join(SCRIPT_DIR, "render-social-overlays.py");
const OUT_DIR = path.join(SCRIPT_DIR, "..", "out-social");
const WORKER_URL = (process.env.WORKER_PUBLIC_URL || "https://waytoast-agents.snnnrgz.workers.dev").replace(/\/+$/, "");

const DAY_NAMES = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

const SCENARIOS = {
  monday: {
    id: "monday-rome-6month",
    resortImage: "monday-rome.jpg",
    badge: "WAYTOAST · 6-MONTH FLIGHT RADAR",
    hook1: "STOP OVERPAYING",
    hook2: "FOR FLIGHTS",
    locationTag: "Rome, Italy · Cheapest 6-Month Live Flight Windows",
    cardTitle: "6-Month Flight Scanner",
    cardSub: "Real live GDS airline & agency fares",
    cardTag: "LIVE FLIGHTS",
    icon: "plane.webp",
    rows: [
      { left: "Cheapest Flight Month", right: "LIVE VERIFIED", icon: "plane.webp", highlight: true },
      { left: "Best Booking Window", right: "18–45 DAYS OUT", icon: "agenda.webp" },
      { left: "Zero Markup Booking", right: "DIRECT AIRLINE", icon: "route.webp" },
    ],
    cta: "Find Cheap Flights → waytoast.com",
    caption:
      "Stop overpaying for flights ✈️🇮🇹\n\nWaytoast scans 6 months of live GDS airline & agency fares side by side so you lock in the real cheapest flight dates in seconds — zero markup.\n\n🔍 Search cheap flights: https://waytoast.com\n⚡ Daily flight drops on Telegram: @waytoast\n\n#waytoast #cheapflights #flightdeals #airfare #rome #travelhacks",
    postCaption:
      "6 months of live flight prices on one screen 📅✈️\n\nFind the cheapest month to fly to Rome, Barcelona, Tokyo & 5,300+ airports worldwide with zero markup.\n\n🔍 Scan flights free: https://waytoast.com\n⚡ Telegram flight radar: @waytoast\n\n#waytoast #cheapflights #flightdeals #airfare",
  },
  tuesday: {
    id: "tuesday-paris-midweek",
    resortImage: "tuesday-paris.jpg",
    badge: "WAYTOAST · FLIGHT TIMING",
    hook1: "CHEAPEST DAYS",
    hook2: "TO FLY NOW",
    locationTag: "Paris, France · Save Up to 20% on Midweek Flights",
    cardTitle: "Smart Flight Timing",
    cardSub: "Live GDS fare wave across every weekday",
    cardTag: "SAVE -20%",
    icon: "plane.webp",
    rows: [
      { left: "Tue & Wed Departures", right: "LOWEST AIRFARE", icon: "plane.webp", highlight: true },
      { left: "Fri & Sun Peak Flights", right: "AVOID +25% SURGE", icon: "agenda.webp" },
      { left: "1-Tap Flexible Dates", right: "6-MONTH VIEW", icon: "route.webp" },
    ],
    cta: "Scan Cheap Dates → waytoast.com",
    caption:
      "Shifting your flight by 24–48 hours to Tuesday or Wednesday saves 10–20% on almost every global route ✈️🇫🇷\n\nWaytoast compares 6 months of live GDS flights so you never pay Friday/Sunday peak fares.\n\n🔍 Find cheapest flight days: https://waytoast.com\n⚡ Daily drops on Telegram: @waytoast\n\n#waytoast #cheapflights #flighttips #paris #airfare #travelhacks",
    postCaption:
      "Why pay peak weekend airfare? ✈️📅\n\nTuesday & Wednesday flights average 10–20% less. Compare 6 months of live GDS flights in one click on Waytoast.\n\n🔍 Check your route: https://waytoast.com\n⚡ Telegram: @waytoast\n\n#waytoast #cheapflights #paris #flightdeals",
  },
  wednesday: {
    id: "wednesday-amalfi-flights",
    resortImage: "wednesday-amalfi.jpg",
    badge: "WAYTOAST · COASTAL FLIGHTS",
    hook1: "FLY TO AMALFI",
    hook2: "FOR LESS",
    locationTag: "Amalfi Coast, Italy · Cheapest Flights to Naples (NAP)",
    cardTitle: "Live Flight Route Finder",
    cardSub: "Type any resort — get cheapest nearby flights",
    cardTag: "5,300+ IATA",
    icon: "plane.webp",
    rows: [
      { left: "Amalfi → Naples (NAP)", right: "DIRECT FLIGHTS", icon: "plane.webp", highlight: true },
      { left: "Lake Como → Milan (MXP)", right: "LOWEST 6-MO FARE", icon: "plane.webp" },
      { left: "Direct & Baggage Filter", right: "LIVE GDS PRICES", icon: "agenda.webp" },
    ],
    cta: "Find Resort Flights → waytoast.com",
    caption:
      "Flying to Amalfi Coast, Lake Como, or Hallstatt? ✈️🌊\n\nType any beach, island, or resort town into Waytoast — it finds the closest commercial airports and scans 6 months of live GDS flights automatically.\n\n🔍 Search flights free: https://waytoast.com\n⚡ Telegram flight radar: @waytoast\n\n#waytoast #amalficoast #cheapflights #italyflights #flightdeals",
    postCaption:
      "Dream coast, lowest airfare ✈️🌊\n\nType any resort town into Waytoast to unlock the closest airports and cheapest live flights across the next 6 months.\n\n🔍 Search free: https://waytoast.com\n⚡ Telegram: @waytoast\n\n#waytoast #amalficoast #cheapflights #flightdeals",
  },
  thursday: {
    id: "thursday-santorini-flights",
    resortImage: "thursday-santorini.jpg",
    badge: "WAYTOAST · SHOULDER FLIGHTS",
    hook1: "SUNNY FLIGHTS",
    hook2: "UP TO -35%",
    locationTag: "Santorini & Aegean · Off-Peak Flight Fare Drops",
    cardTitle: "Shoulder-Season Flights",
    cardSub: "Catch live airline price drops before summer",
    cardTag: "UP TO -35%",
    icon: "plane.webp",
    rows: [
      { left: "May–Jun & Sep–Oct", right: "LOWEST AIRFARE", icon: "plane.webp", highlight: true },
      { left: "Visa-Free & Island Hubs", right: "ATH · TBS · BEG", icon: "route.webp" },
      { left: "Live Airline Comparison", right: "ZERO MARKUP", icon: "agenda.webp" },
    ],
    cta: "Catch Flight Drops → waytoast.com",
    caption:
      "Fly to Santorini, Athens, Tbilisi, or Belgrade for up to 35% less ✈️🌊\n\nWaytoast's 6-month live flight wave reveals the exact shoulder-season weeks when airline fares hit rock bottom.\n\n🔍 Scan live flights: https://waytoast.com\n⚡ Daily flight drops: @waytoast\n\n#waytoast #santorini #cheapflights #flightdeals #europetravel",
    postCaption:
      "Skip peak summer airfare ✈️🌊\n\nScan 6 months of live GDS flights to sunny islands and visa-free hubs on one screen.\n\n🔍 Find cheap flights: https://waytoast.com\n⚡ Telegram: @waytoast\n\n#waytoast #santorini #cheapflights #airfare",
  },
  friday: {
    id: "friday-barcelona-weekend",
    resortImage: "friday-barcelona.jpg",
    badge: "WAYTOAST · WEEKEND FLIGHTS",
    hook1: "CHEAP WEEKEND",
    hook2: "FLIGHT DEALS",
    locationTag: "Barcelona, Spain · Live 3–4 Day Round-Trip Flights",
    cardTitle: "Weekend Flight Radar",
    cardSub: "Short nonstop flights with live round-trip fares",
    cardTag: "NONSTOP",
    icon: "plane.webp",
    rows: [
      { left: "Direct Round-Trip Flights", right: "UNDER 3 HOURS", icon: "plane.webp", highlight: true },
      { left: "Compare All Airlines", right: "LIVE GDS FEED", icon: "agenda.webp" },
      { left: "Hotel + Airport Transfer", right: "DATES PRE-FILLED", icon: "transfer.webp" },
    ],
    cta: "View Weekend Flights → waytoast.com",
    caption:
      "Planning a quick 3–4 day escape to Barcelona, Rome, or Lisbon? ✈️🇪🇸\n\nWaytoast scans live round-trip GDS flights across every weekend in the next 6 months — plus pre-fills your arrival hotel & airport transfer.\n\n🔍 Search flights: https://waytoast.com\n⚡ Telegram: @waytoast\n\n#waytoast #barcelona #weekendflights #cheapflights #flightdeals",
    postCaption:
      "Live weekend round-trip flights under 3 hours ✈️🇪🇸\n\nCompare direct airline fares across 6 months on Waytoast with zero booking fees.\n\n🔍 Search free: https://waytoast.com\n⚡ Telegram: @waytoast\n\n#waytoast #barcelona #cheapflights #weekendtrip",
  },
  saturday: {
    id: "saturday-tropical-baggage",
    resortImage: "saturday-tropical.jpg",
    badge: "WAYTOAST · REAL AIRFARE",
    hook1: "REAL FLIGHT",
    hook2: "PRICES ONLY",
    locationTag: "Global Flights · Direct & Checked Baggage Filters",
    cardTitle: "Zero Hidden Flight Fees",
    cardSub: "Filter true all-in airline tickets in one tap",
    cardTag: "ALL-IN FARE",
    icon: "plane.webp",
    rows: [
      { left: "With Checked Baggage", right: "1-TAP FILTER", icon: "plane.webp", highlight: true },
      { left: "Direct Flights Only", right: "NO LONG LAYOVERS", icon: "route.webp" },
      { left: "Share Live Flight Deal", right: "1-TAP WHATSAPP/TG", icon: "phone.webp" },
    ],
    cta: "Compare Real Flights → waytoast.com",
    caption:
      "That ultra-cheap flight isn't always cheapest once you add a suitcase 🧳✈️\n\nToggle 'Direct Only' and 'With Baggage' on Waytoast to compare true all-in airline & agency fares with zero hidden surprises.\n\n🔍 Check real airfare: https://waytoast.com\n⚡ Telegram: @waytoast\n\n#waytoast #cheapflights #flighttips #airfare #travelhacks",
    postCaption:
      "Never get caught by hidden airline baggage fees again 🧳✈️\n\nOne tap for 'Direct Only' and 'With Baggage' on Waytoast's live GDS flight scanner.\n\n🔍 Compare flights: https://waytoast.com\n⚡ Telegram: @waytoast\n\n#waytoast #cheapflights #flightdeals #airfare",
  },
  sunday: {
    id: "sunday-cappadocia-radar",
    resortImage: "sunday-cappadocia.jpg",
    badge: "WAYTOAST · GLOBAL FLIGHTS",
    hook1: "CHEAPEST MONTH",
    hook2: "TO FLY NOW",
    locationTag: "Cappadocia & Worldwide · 5,300+ Airports Live",
    cardTitle: "Global Flight Wave",
    cardSub: "10 Languages · 16 Currencies · Zero Fees",
    cardTag: "WORLDWIDE",
    icon: "plane.webp",
    rows: [
      { left: "6-Month Cheapest Wave", right: "LIVE VERIFIED", icon: "plane.webp", highlight: true },
      { left: "5,300+ Global Airports", right: "INSTANT SEARCH", icon: "route.webp" },
      { left: "Daily Flight Drops", right: "TELEGRAM @WAYTOAST", icon: "phone.webp" },
    ],
    cta: "Search Flights Free → waytoast.com",
    caption:
      "Find the cheapest month to fly across 5,300+ global airports 🎈✈️\n\nWaytoast scans 6 months of live GDS flight fares in 10 languages & 16 currencies — book directly with airlines or licensed agencies at zero markup.\n\n🔍 Start free: https://waytoast.com\n⚡ Daily flight drops on Telegram: @waytoast\n\n#waytoast #cheapflights #flightdeals #cappadocia #airfare #travel",
    postCaption:
      "Find your cheapest month to fly 🌍✈️\n\nScan 6 months of live GDS flight deals across 5,300+ airports — completely free, zero markup.\n\n🔍 Search flights: https://waytoast.com\n⚡ Telegram: @waytoast\n\n#waytoast #cheapflights #flightdeals #cappadocia",
  },
};

function runCmd(cmd, args) {
  execFileSync(cmd, args, { stdio: "inherit" });
}

function assertValidFile(filePath, minBytes, label) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`INTEGRITY_FAIL: Missing ${label} at ${filePath}`);
  }
  const sz = fs.statSync(filePath).size;
  if (sz < minBytes) {
    throw new Error(`INTEGRITY_FAIL: ${label} too small (${sz} bytes < ${minBytes})`);
  }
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

  const specPath = path.join(workDir, "spec.json");
  fs.writeFileSync(specPath, JSON.stringify(scenario, null, 2), "utf8");

  const bgOversampled = path.join(workDir, "bg-kenburns.jpg");
  const reelOverlay = path.join(workDir, "reel-overlay.png");
  const storyOverlay = path.join(workDir, "story-overlay.png");
  const outPost = path.join(workDir, `post-${dateStr}.jpg`);
  const outReel = path.join(workDir, `reel-${dateStr}.mp4`);
  const outStory = path.join(workDir, `story-${dateStr}.mp4`);

  console.log(`[1/3] Rendering Resort Backdrop + 3D Typography + 4:5 Post (${todayKey}: ${scenario.id})...`);
  runCmd("python3", [
    RENDER_PY,
    "--spec-json", specPath,
    "--out-bg", bgOversampled,
    "--out-reel-overlay", reelOverlay,
    "--out-story-overlay", storyOverlay,
    "--out-post", outPost,
  ]);

  console.log(`[2/3] Rendering Ken Burns 1080x1920 Reels (12s MP4) + Story (9s MP4) via FFmpeg...`);
  // Reels: 12s cinema-smooth zero-jitter Ken Burns (3x supersampled input eliminates zoompan integer pixel-stepping!)
  runCmd("ffmpeg", [
    "-y",
    "-loop", "1",
    "-i", bgOversampled,
    "-loop", "1",
    "-i", reelOverlay,
    "-f", "lavfi",
    "-t", "12",
    "-i", "aevalsrc='0.04*sin(2*PI*220*t)*exp(-mod(t,2.0)*0.9)+0.03*sin(2*PI*330*t)*exp(-mod(t+0.5,2.0)*0.9)+0.025*sin(2*PI*440*t)*exp(-mod(t+1.0,2.0)*1.1)':s=44100:c=stereo",
    "-filter_complex",
    "[0:v]scale=3240:5760:flags=bicubic,zoompan=z='1+0.10*on/360':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=360:s=1080x1920:fps=30,format=yuv420p[bg];[bg][1:v]overlay=0:0:shortest=1,drawbox=x=0:y=1910:w='iw*t/12.0':h=10:color=#29B6A5@0.95:t=fill[outv]",
    "-map", "[outv]",
    "-map", "2:a",
    "-t", "12",
    "-c:v", "libx264",
    "-profile:v", "high",
    "-level", "4.0",
    "-pix_fmt", "yuv420p",
    "-crf", "19",
    "-preset", "medium",
    "-c:a", "aac",
    "-b:a", "128k",
    "-movflags", "+faststart",
    outReel,
  ]);

  // Story: 9s cinema-smooth zero-jitter Ken Burns + Story 3D overlay (bottom sticker-safe)
  runCmd("ffmpeg", [
    "-y",
    "-loop", "1",
    "-i", bgOversampled,
    "-loop", "1",
    "-i", storyOverlay,
    "-f", "lavfi",
    "-t", "9",
    "-i", "aevalsrc='0.04*sin(2*PI*220*t)*exp(-mod(t,2.0)*0.9)+0.03*sin(2*PI*330*t)*exp(-mod(t+0.5,2.0)*0.9)':s=44100:c=stereo",
    "-filter_complex",
    "[0:v]scale=3240:5760:flags=bicubic,zoompan=z='1+0.09*on/270':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=270:s=1080x1920:fps=30,format=yuv420p[bg];[bg][1:v]overlay=0:0:shortest=1[outv]",
    "-map", "[outv]",
    "-map", "2:a",
    "-t", "9",
    "-c:v", "libx264",
    "-profile:v", "high",
    "-level", "4.0",
    "-pix_fmt", "yuv420p",
    "-crf", "20",
    "-preset", "medium",
    "-c:a", "aac",
    "-b:a", "128k",
    "-movflags", "+faststart",
    outStory,
  ]);

  // Integrity verification before any upload
  assertValidFile(outReel, 250_000, "Reels MP4");
  assertValidFile(outStory, 200_000, "Story MP4");
  assertValidFile(outPost, 50_000, "Feed Post JPG");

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

  // Save 1 preview frame from Reels
  const previewFrame = path.join(workDir, "reel-preview.jpg");
  runCmd("ffmpeg", ["-y", "-ss", "3", "-i", outReel, "-vframes", "1", "-q:v", "2", previewFrame]);

  console.log("\n[3/3] Generated CAPTCHA-free Resort + 3D Typography pack:");
  console.log("  REEL :", outReel, `(${Math.round(fs.statSync(outReel).size / 1024)} KB)`);
  console.log("  STORY:", outStory, `(${Math.round(fs.statSync(outStory).size / 1024)} KB)`);
  console.log("  POST :", outPost, `(${Math.round(fs.statSync(outPost).size / 1024)} KB)`);

  if (shouldUpload) {
    const token = process.env.ADMIN_API_TOKEN;
    if (!token) throw new Error("ADMIN_API_TOKEN is required when using --upload");
    console.log("\n[UPLOAD] Uploading verified pack to waytoast-agents MEDIA_KV...");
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
