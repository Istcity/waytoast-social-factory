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
    badge: "WAYTOAST · 6-MONTH LIVE RADAR",
    hook1: "STOP PICKING",
    hook2: "DATES BLINDLY",
    locationTag: "Rome, Italy · Cheapest 6-Month Flight Windows",
    cardTitle: "6-Month Fare Radar",
    cardSub: "Verified live GDS airline & agency offers",
    cardTag: "LIVE GDS",
    icon: "plane.webp",
    rows: [
      { left: "Best Booking Window", right: "18–45 DAYS OUT", icon: "agenda.webp", highlight: true },
      { left: "Cheapest Departure Days", right: "TUE · WED (-20%)", icon: "plane.webp" },
      { left: "Zero Markup Redirect", right: "100% DIRECT", icon: "route.webp" },
    ],
    cta: "Scan 6 Months Free → waytoast.com",
    caption:
      "Stop picking flight dates blindly ✈️🇮🇹\n\nWaytoast scans 6 months of live GDS fares side by side so you spot the lowest travel window in seconds — zero markup, 10 languages, 16 currencies.\n\n🔍 Try free: https://waytoast.com\n⚡ Daily fare drops on Telegram: @waytoast\n\n#waytoast #rome #cheapflights #flightdeals #travelhacks #smarttravel",
    postCaption:
      "6 months of live flight prices on one screen 📅✈️\n\nDiscover the cheapest month to fly to Rome, Barcelona, Tokyo & 5,300+ airports worldwide.\n\n🔍 Scan free: https://waytoast.com\n⚡ Telegram radar: @waytoast\n\n#waytoast #cheapflights #italytravel #flightdeals",
  },
  tuesday: {
    id: "tuesday-paris-rail",
    resortImage: "tuesday-paris.jpg",
    badge: "WAYTOAST · FLIGHT VS RAIL",
    hook1: "FLIGHT OR",
    hook2: "HIGH-SPEED TRAIN?",
    locationTag: "Paris, France · True Door-to-Door Comparison",
    cardTitle: "Multimodal Smart Compare",
    cardSub: "Includes airport transit & security buffers",
    cardTag: "DOOR-TO-DOOR",
    icon: "train.webp",
    rows: [
      { left: "High-Speed Rail (<700 km)", right: "2h 15m · -81% CO2", icon: "train.webp", highlight: true },
      { left: "Direct Flight (Total Time)", right: "~3h 30m DOOR-DOOR", icon: "plane.webp" },
      { left: "Coach, Ferry & Transfer", right: "ALL IN ONE VIEW", icon: "bus.webp" },
    ],
    cta: "Compare All Modes → waytoast.com",
    caption:
      "Flight vs. High-Speed Train in Europe: which actually wins door-to-door? ✈️🚄\n\nOnce you include airport transit and security, rail often beats flying under 700 km. Waytoast compares flights, trains, buses, ferries & transfers side by side.\n\n🔍 Check your route: https://waytoast.com\n⚡ Telegram: @waytoast\n\n#waytoast #paris #flightvstrain #europetravel #smarttravel",
    postCaption:
      "Under 700 km, high-speed rail often beats flying door-to-door 🚄✈️\n\nCompare real total travel times across planes, trains, buses & ferries on Waytoast.\n\n🔍 Compare free: https://waytoast.com\n⚡ Telegram: @waytoast\n\n#waytoast #europetravel #traintravel #paris",
  },
  wednesday: {
    id: "wednesday-amalfi-airport",
    resortImage: "wednesday-amalfi.jpg",
    badge: "WAYTOAST · NEAREST AIRPORT",
    hook1: "DREAM RESORT,",
    hook2: "NO AIRPORT?",
    locationTag: "Amalfi Coast, Italy · Instant Airport Distance Finder",
    cardTitle: "Nearest Commercial Hubs",
    cardSub: "Type any town, island, or coast worldwide",
    cardTag: "5,300+ IATA",
    icon: "route.webp",
    rows: [
      { left: "Amalfi Coast / Positano", right: "NAPLES (NAP) · 55 KM", icon: "plane.webp", highlight: true },
      { left: "Lake Como / Bellagio", right: "MILAN (MXP) · 60 KM", icon: "car.webp" },
      { left: "Hallstatt & Chamonix", right: "SZG 55 KM · GVA 85 KM", icon: "transfer.webp" },
    ],
    cta: "Find Closest Airport → waytoast.com",
    caption:
      "Heading to Amalfi Coast, Lake Como, Hallstatt, or Cappadocia? 📍🌊\n\nType any beach, island, or mountain town into Waytoast — it automatically resolves the closest active commercial airports with exact km distances + live flights.\n\n🔍 Try free: https://waytoast.com\n⚡ Telegram: @waytoast\n\n#waytoast #amalficoast #positano #travelhacks #europetravel",
    postCaption:
      "No airport? No problem 📍✈️\n\nType any resort town into Waytoast to get the closest commercial airports, live flights, car rentals & fixed transfers.\n\n🔍 Explore: https://waytoast.com/guides/nearest-airport-guide\n⚡ Telegram: @waytoast\n\n#waytoast #amalficoast #travelguide #smarttravel",
  },
  thursday: {
    id: "thursday-santorini-escapes",
    resortImage: "thursday-santorini.jpg",
    badge: "WAYTOAST · EASY ESCAPES",
    hook1: "SUNNY ESCAPES",
    hook2: "FOR LESS",
    locationTag: "Santorini, Greece · Shoulder-Season Fare Drops",
    cardTitle: "Smart Seasonal Escape",
    cardSub: "Spot off-peak island & visa-free drops",
    cardTag: "UP TO -35%",
    icon: "ferry.webp",
    rows: [
      { left: "Flights + Island Ferries", right: "COMBINED VIEW", icon: "ferry.webp", highlight: true },
      { left: "Live City & Coast Hotels", right: "INTERACTIVE MAP", icon: "hotel.webp" },
      { left: "Instant Arrival eSIM", right: "NO ROAMING FEES", icon: "phone.webp" },
    ],
    cta: "Explore Deals Free → waytoast.com",
    caption:
      "Dreaming of the Aegean, Tbilisi, Belgrade, or Bangkok for less? 🌊✈️\n\nWaytoast scans 6 months of shoulder-season drops and pairs live flights with ferries, interactive hotel maps, and instant eSIMs.\n\n🔍 Find your dates: https://waytoast.com\n⚡ Telegram: @waytoast\n\n#waytoast #santorini #greece #cheapflights #budgettravel",
    postCaption:
      "Skip peak-season prices on sunny island & visa-free escapes 🌊✈️\n\nScan 6 months of live fares and pair flights, ferries, hotels & eSIM on one screen.\n\n🔍 Try free: https://waytoast.com\n⚡ Telegram: @waytoast\n\n#waytoast #santorini #flightdeals #smarttravel",
  },
  friday: {
    id: "friday-barcelona-ecosystem",
    resortImage: "friday-barcelona.jpg",
    badge: "WAYTOAST · ALL-IN-ONE TRIP",
    hook1: "FLIGHT, HOTEL",
    hook2: "& VIP TRANSFER",
    locationTag: "Barcelona, Spain · Pre-Filled Arrival Ecosystem",
    cardTitle: "Complete Arrival Stack",
    cardSub: "Your dates & airport pre-filled automatically",
    cardTag: "ONE SCREEN",
    icon: "transfer.webp",
    rows: [
      { left: "Fixed Airport Transfer", right: "WELCOME · KIWITAXI", icon: "transfer.webp", highlight: true },
      { left: "Airport Car Rental", right: "GETRENTACAR LIVE", icon: "car.webp" },
      { left: "Live Hotel Price Map", right: "BOOKING · STAY22", icon: "hotel.webp" },
    ],
    cta: "Plan Your Trip → waytoast.com",
    caption:
      "Why open 8 tabs to plan one trip? ✈️🏨🚐\n\nSearch once on Waytoast: live GDS flights, interactive hotel maps, fixed-price airport transfers (Welcome Pickups & Kiwitaxi), rental cars, and arrival eSIM — all pre-filled with your exact dates.\n\n🔍 Plan free: https://waytoast.com\n⚡ Telegram: @waytoast\n\n#waytoast #barcelona #airporttransfer #travelplanning #smarttravel",
    postCaption:
      "One search → Live Flights + Hotel Map + VIP Airport Transfer + Rental Car + eSIM ✈️🚐\n\nZero markup, pre-filled dates, 10 languages & 16 currencies.\n\n🔍 Try free: https://waytoast.com\n⚡ Telegram: @waytoast\n\n#waytoast #barcelona #travelapp #smarttravel",
  },
  saturday: {
    id: "saturday-tropical-baggage",
    resortImage: "saturday-tropical.jpg",
    badge: "WAYTOAST · ZERO HIDDEN FEES",
    hook1: "CHEAP TICKET",
    hook2: "BAGGAGE TRAP?",
    locationTag: "Tropical Getaways · True All-In Fare Filters",
    cardTitle: "Live GDS Smart Filters",
    cardSub: "Compare real total prices in one tap",
    cardTag: "ALL-IN FARE",
    icon: "plane.webp",
    rows: [
      { left: "With Checked Baggage", right: "1-TAP FILTER", icon: "hotel.webp", highlight: true },
      { left: "Direct Flights Only", right: "NO 12h LAYOVERS", icon: "plane.webp" },
      { left: "Share Live Deal Link", right: "1-TAP WHATSAPP/TG", icon: "phone.webp" },
    ],
    cta: "Check Real Fares → waytoast.com",
    caption:
      "That ultra-cheap ticket isn't always cheapest once you add a suitcase 🧳🌴\n\nToggle 'Direct Only' and 'With Baggage' on Waytoast to compare true all-in airline & agency fares with zero hidden surprises.\n\n🔍 Compare now: https://waytoast.com\n⚡ Telegram: @waytoast\n\n#waytoast #travelhacks #cheapflights #beachvacation #flighttips",
    postCaption:
      "Never get caught by hidden baggage fees again 🧳✈️\n\nOne tap for 'Direct Only' and 'With Baggage' on Waytoast's live GDS flight scanner.\n\n🔍 Check real prices: https://waytoast.com\n⚡ Telegram: @waytoast\n\n#waytoast #flightdeals #traveltips #vacation",
  },
  sunday: {
    id: "sunday-cappadocia-radar",
    resortImage: "sunday-cappadocia.jpg",
    badge: "WAYTOAST · GLOBAL FARE RADAR",
    hook1: "FIND YOUR",
    hook2: "TIME TO GO.",
    locationTag: "Cappadocia · 5,300+ Global Airports Live",
    cardTitle: "Weekly Global Radar",
    cardSub: "10 Languages · 16 Currencies · Zero Fees",
    cardTag: "WORLDWIDE",
    icon: "plane.webp",
    rows: [
      { left: "6-Month Cheapest Wave", right: "LIVE VERIFIED", icon: "agenda.webp", highlight: true },
      { left: "Planes, Trains & Ferries", right: "MULTIMODAL", icon: "train.webp" },
      { left: "Daily Fare Drops", right: "TELEGRAM @WAYTOAST", icon: "phone.webp" },
    ],
    cta: "Start Planning Free → waytoast.com",
    caption:
      "Sunday wanderlust made effortless 🎈✈️\n\nFind the cheapest month to fly across 5,300+ global airports, compare door-to-door rail & transfers, and book directly with zero markup.\n\n🔍 Explore free: https://waytoast.com\n⚡ Daily fare drops on Telegram: @waytoast\n\n#waytoast #cappadocia #wanderlust #cheapflights #flightdeals #travel",
    postCaption:
      "Find your time to go 🌍🎈\n\nScan 6 months of live flights, trains, hotels & transfers across 5,300+ airports — completely free.\n\n🔍 Explore: https://waytoast.com\n⚡ Telegram: @waytoast\n\n#waytoast #cappadocia #smarttravel #cheapflights",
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
  // Reels: 12s smooth Ken Burns zoom-in on HD resort photo + 3D typography overlay + animated progress bar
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
    "[0:v]zoompan=z='min(zoom+0.00045,1.15)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=360:s=1080x1920:fps=30[bg];[bg][1:v]overlay=0:0:shortest=1,drawbox=x=0:y=1910:w='iw*t/12.0':h=10:color=#29B6A5@0.95:t=fill[outv]",
    "-map", "[outv]",
    "-map", "2:a",
    "-t", "12",
    "-c:v", "libx264",
    "-profile:v", "high",
    "-level", "4.0",
    "-pix_fmt", "yuv420p",
    "-crf", "20",
    "-preset", "medium",
    "-c:a", "aac",
    "-b:a", "128k",
    "-movflags", "+faststart",
    outReel,
  ]);

  // Story: 9s smooth Ken Burns zoom-in + Story 3D overlay (bottom sticker-safe)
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
    "[0:v]zoompan=z='min(zoom+0.0005,1.13)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=270:s=1080x1920:fps=30[bg];[bg][1:v]overlay=0:0:shortest=1[outv]",
    "-map", "[outv]",
    "-map", "2:a",
    "-t", "9",
    "-c:v", "libx264",
    "-profile:v", "high",
    "-level", "4.0",
    "-pix_fmt", "yuv420p",
    "-crf", "21",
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
