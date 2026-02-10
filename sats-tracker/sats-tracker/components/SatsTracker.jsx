import { Component, useState, useEffect, useCallback, useRef, useMemo } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, Cell,
  AreaChart, Area
} from "recharts";
import * as Papa from "papaparse";

/* ═══════════════════════════════════════════════════════
   STATIC DATA
   ═══════════════════════════════════════════════════════ */

const FALLBACK_PRICES = {
  "2013-01":13,"2013-02":24,"2013-03":40,"2013-04":135,"2013-05":122,"2013-06":108,
  "2013-07":85,"2013-08":108,"2013-09":133,"2013-10":170,"2013-11":570,"2013-12":870,
  "2014-01":820,"2014-02":660,"2014-03":590,"2014-04":460,"2014-05":460,"2014-06":590,
  "2014-07":630,"2014-08":530,"2014-09":420,"2014-10":355,"2014-11":360,"2014-12":345,
  "2015-01":260,"2015-02":225,"2015-03":260,"2015-04":240,"2015-05":237,"2015-06":245,
  "2015-07":275,"2015-08":260,"2015-09":235,"2015-10":262,"2015-11":330,"2015-12":395,
  "2016-01":415,"2016-02":395,"2016-03":415,"2016-04":425,"2016-05":455,"2016-06":590,
  "2016-07":640,"2016-08":580,"2016-09":605,"2016-10":645,"2016-11":720,"2016-12":875,
  "2017-01":960,"2017-02":1030,"2017-03":1100,"2017-04":1230,"2017-05":1700,"2017-06":2500,
  "2017-07":2500,"2017-08":3700,"2017-09":4050,"2017-10":5300,"2017-11":8500,"2017-12":14500,
  "2018-01":12500,"2018-02":9500,"2018-03":8500,"2018-04":7600,"2018-05":7500,"2018-06":6700,
  "2018-07":7100,"2018-08":6800,"2018-09":6500,"2018-10":6300,"2018-11":5000,"2018-12":3700,
  "2019-01":3640,"2019-02":3500,"2019-03":3900,"2019-04":5100,"2019-05":7300,"2019-06":9500,
  "2019-07":10800,"2019-08":10400,"2019-09":8900,"2019-10":8300,"2019-11":8000,"2019-12":7200,
  "2020-01":8200,"2020-02":9300,"2020-03":6800,"2020-04":7500,"2020-05":8700,"2020-06":9300,
  "2020-07":9800,"2020-08":11400,"2020-09":10600,"2020-10":12400,"2020-11":16400,"2020-12":24500,
  "2021-01":33500,"2021-02":40000,"2021-03":51000,"2021-04":56500,"2021-05":42500,"2021-06":35000,
  "2021-07":33500,"2021-08":44000,"2021-09":44500,"2021-10":53000,"2021-11":59000,"2021-12":47700,
  "2022-01":40000,"2022-02":40500,"2022-03":42000,"2022-04":39500,"2022-05":33000,"2022-06":25000,
  "2022-07":21500,"2022-08":21500,"2022-09":20100,"2022-10":19500,"2022-11":18500,"2022-12":16800,
  "2023-01":20200,"2023-02":22400,"2023-03":24200,"2023-04":28200,"2023-05":27700,"2023-06":27500,
  "2023-07":29300,"2023-08":28500,"2023-09":26200,"2023-10":28800,"2023-11":35800,"2023-12":41200,
  "2024-01":42400,"2024-02":51900,"2024-03":66300,"2024-04":66000,"2024-05":64100,"2024-06":65100,
  "2024-07":63600,"2024-08":61800,"2024-09":61100,"2024-10":66800,"2024-11":83300,"2024-12":95000,
  "2025-01":97900,"2025-02":93400,"2025-03":83500,"2025-04":88400,"2025-05":99400,
  "2025-06":105900,"2025-07":111500,"2025-08":112000,"2025-09":111100,"2025-10":111800,
  "2025-11":102000,"2025-12":93000,"2026-01":88000,"2026-02":70000
};

const DEFAULT_WASTEFUL = ["Fast Food","Entertainment","Impulse","Convenience","Snacks","Alcohol","Gambling"];

const COLORS = {
  Groceries:"#22c55e", Coffee:"#f59e0b", Tech:"#3b82f6", Transportation:"#06b6d4",
  Subscriptions:"#a855f7", "Fast Food":"#ef4444", Entertainment:"#ec4899",
  Education:"#14b8a6", Shopping:"#f97316", Impulse:"#dc2626", Snacks:"#eab308",
  Alcohol:"#be123c", Gambling:"#9f1239", Convenience:"#d97706", Uncategorized:"#64748b",
  Health:"#10b981", Dining:"#f43f5e", Utilities:"#6366f1", Rent:"#8b5cf6", Travel:"#0ea5e9"
};

const catColor = c => COLORS[c] || "#64748b";

const uid = () => typeof crypto !== "undefined" && crypto.randomUUID
  ? crypto.randomUUID()
  : `${Date.now()}-${Math.random().toString(36).slice(2,9)}`;

const SAMPLE = [
  { date:"2024-10-02",vendor:"Whole Foods",description:"Weekly groceries",amount:134.52,category:"Groceries" },
  { date:"2024-10-05",vendor:"Starbucks",description:"Cold brew & muffin",amount:11.25,category:"Coffee" },
  { date:"2024-10-07",vendor:"Amazon",description:"USB-C hub for desk",amount:34.99,category:"Tech" },
  { date:"2024-10-09",vendor:"Shell Gas",description:"Fill up truck",amount:62.40,category:"Transportation" },
  { date:"2024-10-11",vendor:"Chipotle",description:"Burrito bowl lunch",amount:14.85,category:"Fast Food" },
  { date:"2024-10-14",vendor:"Netflix",description:"Monthly subscription",amount:15.99,category:"Subscriptions" },
  { date:"2024-10-16",vendor:"Trader Joe's",description:"Groceries & snacks",amount:87.63,category:"Groceries" },
  { date:"2024-10-19",vendor:"Uber",description:"Ride to airport",amount:38.50,category:"Transportation" },
  { date:"2024-10-25",vendor:"AMC Theaters",description:"Movie night tickets",amount:32.00,category:"Entertainment" },
  { date:"2024-10-30",vendor:"Target",description:"Random impulse buy",amount:47.82,category:"Impulse" },
  { date:"2024-11-01",vendor:"Whole Foods",description:"Weekly groceries",amount:141.30,category:"Groceries" },
  { date:"2024-11-05",vendor:"Amazon",description:"Mechanical keyboard",amount:89.99,category:"Tech" },
  { date:"2024-11-07",vendor:"McDonald's",description:"Drive-thru breakfast",amount:12.47,category:"Fast Food" },
  { date:"2024-11-12",vendor:"Trader Joe's",description:"Snacks & frozen meals",amount:65.41,category:"Groceries" },
  { date:"2024-11-17",vendor:"Whole Foods",description:"Thanksgiving prep",amount:212.87,category:"Groceries" },
  { date:"2024-11-24",vendor:"Amazon",description:"Books — macro econ",amount:52.30,category:"Education" },
  { date:"2024-11-30",vendor:"GameStop",description:"PS5 game on sale",amount:39.99,category:"Entertainment" },
  { date:"2024-12-07",vendor:"Amazon",description:"Christmas gifts",amount:247.50,category:"Shopping" },
  { date:"2024-12-18",vendor:"Whole Foods",description:"Holiday dinner supplies",amount:189.33,category:"Groceries" },
  { date:"2024-12-25",vendor:"DoorDash",description:"Christmas takeout",amount:67.30,category:"Fast Food" },
  { date:"2024-12-30",vendor:"Liquor Store",description:"NYE champagne",amount:45.00,category:"Alcohol" },
  { date:"2025-01-02",vendor:"Whole Foods",description:"New year groceries",amount:152.60,category:"Groceries" },
  { date:"2025-01-08",vendor:"Amazon",description:"Standing desk mat",amount:42.99,category:"Tech" },
  { date:"2025-01-20",vendor:"Amazon",description:"Nostr relay hosting book",amount:29.99,category:"Education" },
  { date:"2025-01-28",vendor:"Wawa",description:"Late night snacks",amount:18.45,category:"Snacks" },
  { date:"2025-02-05",vendor:"Amazon",description:"Bitcoin hardware wallet",amount:79.00,category:"Tech" },
  { date:"2025-02-07",vendor:"Whole Foods",description:"Super Bowl snacks",amount:167.42,category:"Groceries" },
].map(t => ({ ...t, id: uid() }));

/* ═══════════════════════════════════════════════════════
   PRICE ENGINE
   ═══════════════════════════════════════════════════════ */

const PRICE_CACHE_KEY = "sats-btc-prices-v5";
const HISTORY_KEY = "sats-btc-history-v5";
const TODAY = new Date().toISOString().slice(0, 10);

function loadPriceCache() {
  try { const r = localStorage.getItem(PRICE_CACHE_KEY); return r ? JSON.parse(r) : {}; }
  catch { return {}; }
}

function savePriceCache(cache) {
  try { localStorage.setItem(PRICE_CACHE_KEY, JSON.stringify(cache)); } catch {}
}

async function fetchCoinbaseSpot(dateStr) {
  const url = `https://api.coinbase.com/v2/prices/BTC-USD/spot?date=${dateStr}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Coinbase ${res.status}`);
  const data = await res.json();
  const price = Math.round(parseFloat(data.data.amount));
  if (!price || price <= 0) throw new Error("Invalid price");
  return price;
}

async function fetchPricesFromCoinbase(dates) {
  const result = {};
  const batches = [];
  for (let i = 0; i < dates.length; i += 5) batches.push(dates.slice(i, i + 5));
  for (let bi = 0; bi < batches.length; bi++) {
    const settled = await Promise.allSettled(
      batches[bi].map(async d => ({ date: d, price: await fetchCoinbaseSpot(d) }))
    );
    settled.forEach(s => { if (s.status === "fulfilled") result[s.value.date] = s.value.price; });
    if (bi < batches.length - 1) await new Promise(r => setTimeout(r, 300));
  }
  return result;
}

async function fetchCurrentPrice() {
  try {
    const res = await fetch("https://api.coinbase.com/v2/prices/BTC-USD/spot");
    if (!res.ok) throw new Error(`${res.status}`);
    const data = await res.json();
    return Math.round(parseFloat(data.data.amount));
  } catch { return FALLBACK_PRICES["2026-02"] || 70000; }
}

async function fetchMempoolHistory() {
  const res = await fetch("https://mempool.space/api/v1/historical-price?currency=USD");
  if (!res.ok) throw new Error(`Mempool ${res.status}`);
  const data = await res.json();
  return data.prices || [];
}

function priceFromCache(cache, dateStr) {
  if (cache[dateStr] && cache[dateStr] > 0) return cache[dateStr];
  const target = new Date(dateStr).getTime();
  let best = null, bestDist = Infinity;
  for (const [d, p] of Object.entries(cache)) {
    if (p <= 0) continue;
    const dist = Math.abs(new Date(d).getTime() - target);
    if (dist < bestDist) { bestDist = dist; best = p; }
  }
  if (best && bestDist < 7 * 86400000) return best;
  const mk = dateStr.slice(0, 7);
  return FALLBACK_PRICES[mk] || 70000;
}

function monthlyPricesFromCache(cache) {
  const months = {};
  for (const [d, p] of Object.entries(cache)) {
    if (p <= 0) continue;
    const m = d.slice(0, 7);
    if (!months[m]) months[m] = { sum: 0, count: 0 };
    months[m].sum += p; months[m].count += 1;
  }
  const result = {};
  for (const [m, v] of Object.entries(months)) result[m] = Math.round(v.sum / v.count);
  return result;
}

function usePriceEngine() {
  const [prices, setPrices] = useState({});
  const [historyPrices, setHistoryPrices] = useState([]);
  const [currentPrice, setCurrentPrice] = useState(FALLBACK_PRICES["2026-02"] || 70000);
  const [pricesLoading, setPricesLoading] = useState(false);
  const [priceMsg, setPriceMsg] = useState("");

  const buildHistory = useCallback((priceMap) => {
    const months = Object.keys(priceMap).filter(k => k >= "2020-01").sort();
    return months.map((k, i) => {
      const p = priceMap[k];
      const satsPerDollar = p > 0 ? Math.round((1 / p) * 1e8) : 0;
      const prevP = i > 0 ? priceMap[months[i - 1]] : null;
      const prevSats = prevP && prevP > 0 ? Math.round((1 / prevP) * 1e8) : null;
      return {
        month: new Date(k + "-15").toLocaleDateString("en-US", { month: "short", year: "2-digit" }),
        key: k, satsPerDollar, btcPrice: Math.round(p),
        cheaper: prevSats !== null ? satsPerDollar < prevSats : null
      };
    });
  }, []);

  useEffect(() => {
    setHistoryPrices(buildHistory(FALLBACK_PRICES));
    (async () => {
      try {
        const cached = { value: localStorage.getItem(HISTORY_KEY) };
        if (cached?.value) {
          const parsed = JSON.parse(cached.value);
          if (parsed.ts && parsed.data?.length > 50) {
            setHistoryPrices(parsed.data);
            if (Date.now() - parsed.ts < 86400000) return;
          }
        }
      } catch {}
      try {
        const raw = await fetchMempoolHistory();
        const months = {};
        raw.forEach(({ time, USD }) => {
          if (!USD || USD <= 0) return;
          const d = new Date(time * 1000);
          const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
          if (!months[k]) months[k] = { sum: 0, count: 0 };
          months[k].sum += USD; months[k].count += 1;
        });
        const avgMap = {};
        for (const [k, v] of Object.entries(months)) avgMap[k] = v.sum / v.count;
        const history = buildHistory(avgMap);
        if (history.length > 50) {
          setHistoryPrices(history);
          try { localStorage.setItem(HISTORY_KEY, JSON.stringify({ ts: Date.now(), data: history })); } catch {}
        }
      } catch (e) { console.warn("Mempool history failed:", e); }
    })();
  }, [buildHistory]);

  useEffect(() => {
    fetchCurrentPrice().then(p => { if (p > 0) setCurrentPrice(p); });
    const iv = setInterval(() => { fetchCurrentPrice().then(p => { if (p > 0) setCurrentPrice(p); }); }, 60000);
    return () => clearInterval(iv);
  }, []);

  const fetchMissingPrices = useCallback(async (dates) => {
    if (!dates.length) return;
    const cached = loadPriceCache();
    const missing = dates.filter(d => d === TODAY ? true : !cached[d]);
    if (!missing.length) { setPrices(cached); return; }
    setPricesLoading(true);
    setPriceMsg(`Fetching prices (${missing.length} dates)...`);
    try {
      const fetched = await fetchPricesFromCoinbase(missing);
      const toCache = { ...cached };
      for (const [d, p] of Object.entries(fetched)) { if (d !== TODAY) toCache[d] = p; }
      savePriceCache(toCache);
      setPrices({ ...toCache, ...fetched });
      setPriceMsg(`Fetched ${Object.keys(fetched).length} prices`);
    } catch (e) {
      console.warn("Coinbase fetch failed:", e);
      setPriceMsg("Using cached/fallback prices");
      setPrices(cached);
    }
    setPricesLoading(false);
    setTimeout(() => setPriceMsg(""), 4000);
  }, []);

  return { prices, historyPrices, currentPrice, pricesLoading, priceMsg, fetchMissingPrices };
}

/* ═══════════════════════════════════════════════════════
   UTILITIES
   ═══════════════════════════════════════════════════════ */

const toSats = (usd, price) => price > 0 ? Math.round((usd / price) * 1e8) : 0;
const fmtSats = (s) => {
  if (!Number.isFinite(s)) return "0";
  return s >= 1e6 ? (s/1e6).toFixed(2)+"M" : s >= 1e3 ? (s/1e3).toFixed(1)+"k" : s.toLocaleString();
};
const fmtUsd = (n) => "$" + (Number.isFinite(n) ? n : 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtUsdShort = (n) => {
  if (!Number.isFinite(n)) return "$0";
  if (Math.abs(n) >= 1e6) return "$" + (n/1e6).toFixed(1) + "M";
  if (Math.abs(n) >= 1e3) return "$" + (n/1e3).toFixed(1) + "k";
  return "$" + n.toFixed(0);
};

function enrichTx(tx, cache, wastefulSet) {
  const p = priceFromCache(cache, tx.date);
  return { ...tx, sats: toSats(tx.amount, p), btcPriceUsed: p, wasteful: wastefulSet.has(tx.category) };
}

function txSignature(t) { return `${t.date}|${t.vendor}|${t.amount.toFixed(2)}`; }

/* ═══════════════════════════════════════════════════════
   SMART CSV PARSING
   ═══════════════════════════════════════════════════════ */

// Parse MM/DD/YYYY, M/D/YY, YYYY-MM-DD, DD-MM-YYYY, etc → YYYY-MM-DD
function parseFlexDate(raw) {
  if (!raw) return null;
  const s = raw.trim();
  // Already YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  // MM/DD/YYYY or M/D/YYYY
  const slash = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
  if (slash) {
    let [, m, d, y] = slash;
    if (y.length === 2) y = (parseInt(y) > 50 ? "19" : "20") + y;
    return `${y}-${m.padStart(2,"0")}-${d.padStart(2,"0")}`;
  }
  // Try native parse as last resort
  const p = new Date(s);
  if (!isNaN(p.getTime())) return p.toISOString().slice(0, 10);
  return null;
}

// Clean raw merchant names from credit card exports
function cleanVendor(raw) {
  if (!raw) return "Unknown";
  let v = raw;
  // Strip common prefixes
  v = v.replace(/^(AplPay|ApplePay|APPLE PAY|SQ\s?\*|TST\*?\s?|PP\*|PAYPAL\s?\*|VENMO\s?\*|ZELLE\s?\*|CKE\*|LS\s)\s*/i, "");
  // Strip phone numbers: 972-769-3100, (877)263-9300, 718-217-5477
  v = v.replace(/\(?\d{3}\)?[\-\s]?\d{3}[\-\s]?\d{4}/g, "");
  // Strip URLs and email-like: g.co, helppay#, squareup.com
  v = v.replace(/\s*(https?:\/\/)?[\w]+\.(com|co|io|net|org)\S*/gi, "");
  v = v.replace(/helppay#?\s*/gi, "");
  // Strip location/state jammed onto end
  v = v.replace(/\s{2,}[A-Z]{2}\s*$/, "");
  // Strip known city names that get jammed on
  v = v.replace(/(NEW YORK|COMMACK|SMITHTOWN|BAY SHORE|LEAWOOD|SAN FRANCISCO|EAST NORTHPOR|BEAVERTON|DEER PARK|GO G)\s*$/i, "");
  // Strip trailing 2-letter state codes preceded by city
  v = v.replace(/[A-Z][a-z]+\s{2,}[A-Z]{2}\s*$/, "");
  // Strip store numbers: "CHIPOTLE 3323" "DUNKIN #34663" "AMC 9640 ONLI" "AMC 0555 HUNT"
  v = v.replace(/\s+#?\d{4,}\S*$/g, "");
  v = v.replace(/\s+\d{3,}\s+\w+$/g, ""); // "AMC 9640 ONLI"
  v = v.replace(/\s+\d{3,}$/g, "");
  // Strip POS_US, GDP=, ETIX TIC, STO, CORPORATI(on), truncated suffixes
  v = v.replace(/[\s_]?POS_US\b/gi, "");
  v = v.replace(/\bGDP='?/gi, "");
  v = v.replace(/\bETIX\s*TIC\b/gi, "");
  v = v.replace(/\bCORPORATI\w*$/i, "");
  v = v.replace(/\bSTO\b$/i, "");
  v = v.replace(/\bONLI\w*$/i, "");
  v = v.replace(/\bSUBSCRIPTI\w*$/i, "");
  v = v.replace(/\bAMERIC\w*$/i, "");
  v = v.replace(/\bCLEANI\w*$/i, "");
  v = v.replace(/\bATH\b$/i, ""); // Lululemon ATH(letics)
  // Strip numbers glued to words: "St2281" → "St", "CMK#10" → "CMK"
  v = v.replace(/(\D)\d{2,}$/g, "$1");
  v = v.replace(/#\d*$/g, "");
  // Strip trailing "00" or standalone small numbers
  v = v.replace(/\s+\d{1,2}$/g, "");
  // Strip asterisks and clean google prefix
  v = v.replace(/\*+/g, " ");
  v = v.replace(/^Google\s+Google\s+/i, "Google ");
  // Clean up multiple spaces
  v = v.replace(/\s+/g, " ").trim();
  // Remove trailing punctuation: & - – and dash+location like "- CO"
  v = v.replace(/[\-–]\s*[A-Z]{0,2}\s*$/, "").trim();
  v = v.replace(/&\s*$/, "").trim();
  // Remove trailing partial words (1-2 chars)
  v = v.replace(/\s+[A-Za-z]{1,2}$/, "").trim();
  if (!v) return "Unknown";
  // Known merchant name corrections
  const KNOWN = {
    "wholefds": "Whole Foods", "whole fds": "Whole Foods", "wholefds cmk": "Whole Foods",
    "trader joe": "Trader Joe's", "nyct paygo": "NYCT Metro",
    "deer park sta": "Deer Park Station", "quick chek": "Quick Chek",
  };
  const vLower = v.toLowerCase();
  for (const [abbr, full] of Object.entries(KNOWN)) {
    if (vLower.startsWith(abbr)) { v = full; break; }
  }
  // Smart title case
  const KEEP_UPPER = new Set(["AMC","CVS","LIRR","NYCT","NYC","ATM","LLC","INC","USA","TST","LS","ONE","DRY"]);
  return v.split(" ").map(w => {
    if (!w) return "";
    const up = w.toUpperCase();
    // Keep known acronyms uppercase
    if (KEEP_UPPER.has(up) && w.length <= 5) return up;
    // Keep short words that are already uppercase (likely acronyms)
    if (w.length <= 3 && w === w.toUpperCase()) return w;
    // Already mixed case (O'Hanlon's, McDonald's) — keep it
    if (w !== w.toUpperCase() && w !== w.toLowerCase()) return w;
    // Title case
    return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
  }).join(" ");
}

// Map bank/credit card categories to our simple categories
const CATEGORY_MAP = {
  // Restaurant
  "restaurant-restaurant": "Dining",
  "restaurant-bar & café": "Coffee",
  "restaurant-bar & cafe": "Coffee",
  "restaurant-fast food": "Fast Food",
  // Merchandise
  "merchandise & supplies-groceries": "Groceries",
  "merchandise & supplies-computer supplies": "Tech",
  "merchandise & supplies-internet purchase": "Shopping",
  "merchandise & supplies-clothing stores": "Shopping",
  "merchandise & supplies-book stores": "Education",
  "merchandise & supplies-pharmacies": "Health",
  "merchandise & supplies-sporting goods stores": "Shopping",
  "merchandise & supplies-wholesale stores": "Groceries",
  "merchandise & supplies-department stores": "Shopping",
  "merchandise & supplies-electronics": "Tech",
  // Transportation
  "transportation-fuel": "Transportation",
  "transportation-rail services": "Transportation",
  "transportation-auto services": "Transportation",
  "transportation-parking": "Transportation",
  "transportation-tolls": "Transportation",
  "transportation-taxi/rideshare": "Transportation",
  // Services
  "business services-health care services": "Health",
  "business services-internet services": "Subscriptions",
  "business services-other services": "Subscriptions",
  "business services-insurance": "Utilities",
  // Communications
  "communications-telephone comm": "Utilities",
  "communications-cable/satellite": "Subscriptions",
  // Entertainment
  "entertainment-theatrical events": "Entertainment",
  "entertainment-amusement": "Entertainment",
  "entertainment-music": "Entertainment",
  "entertainment-recreation": "Entertainment",
  // Fees
  "fees & adjustments-fees & adjustments": "Subscriptions",
  "fees & adjustments-finance charges": "Subscriptions",
  // Common bank categories
  "food & drink": "Dining",
  "groceries": "Groceries",
  "gas": "Transportation",
  "travel": "Travel",
  "shopping": "Shopping",
  "entertainment": "Entertainment",
  "health & wellness": "Health",
  "education": "Education",
  "bills & utilities": "Utilities",
  "personal": "Shopping",
};

// Keyword-based fallback for vendor name matching
const VENDOR_HINTS = [
  [/chipotle|mcdonald|wendy|burger|taco bell|five guys|chick-fil-a|popeye|subway|domino|papa john|raising cane|shake shack|panera/i, "Fast Food"],
  [/starbucks|dunkin|peet'?s?\b|tim horton|blue\s?bottle/i, "Coffee"],
  [/uber(?!\s*eats)|lyft|taxi|metro|mta|paygo|rail|train|amtrak|lirr/i, "Transportation"],
  [/uber\s*eats|doordash|grubhub|seamless|postmates/i, "Fast Food"],
  [/amazon|ebay|etsy|target|walmart|costco|adidas|nike|lululemon|onequince|quince/i, "Shopping"],
  [/whole\s?f(oo)?ds|trader joe|aldi|kroger|publix|stop.?shop|shoprite|safeway|wegman|deer park sta|lenz.?s food/i, "Groceries"],
  [/netflix|spotify|hulu|disney|hbo|apple\s?(tv|music)|youtube|subscri|membership fee|commitment/i, "Subscriptions"],
  [/cvs|walgreens|pharmacy|rite aid|sightmd|doctor|dental|medical|health/i, "Health"],
  [/shell|exxon|mobil|sunoco|bp\b|wawa|quick chek|speedway|gas\b|fuel/i, "Transportation"],
  [/amc\b|regal|movie|cinema|theater|theatre|ticket/i, "Entertainment"],
  [/at&t|verizon|t-mobile|sprint|cellular|comcast|xfinity|internet|google one/i, "Utilities"],
  [/book|barnes|audible|kindle|hudson st/i, "Education"],
  [/claude\.ai|anthropic|openai|chatgpt/i, "Tech"],
  [/bar\b|grill|pub\b|tavern|brewery|beer|wine|liquor|brass monkey|o'hanlon|tracks bar|solas\b/i, "Dining"],
  [/pizza|bistro|grammer|restaurant|cafe\b|café|ice cream|social|blake.*todd|everythin|milk\s?n|keste|lunetta|uncle guss|essen\b|blue bell/i, "Dining"],
  [/dry clean|laundry|sweet sun/i, "Utilities"],
  [/venmo|zelle|cashapp|paypal|transfer|mobile payment/i, "Uncategorized"],
];

function mapCategory(rawCat, vendor) {
  // Vendor-based hints take priority — bank categories are often wrong
  for (const [pattern, cat] of VENDOR_HINTS) {
    if (pattern.test(vendor)) return cat;
  }
  const key = rawCat.toLowerCase().trim();
  // Direct map from bank category
  if (CATEGORY_MAP[key]) return CATEGORY_MAP[key];
  // Partial match on bank category
  for (const [mapKey, cat] of Object.entries(CATEGORY_MAP)) {
    if (key.includes(mapKey) || mapKey.includes(key)) return cat;
  }
  return "Uncategorized";
}

/* ═══════════════════════════════════════════════════════
   ERROR BOUNDARY
   ═══════════════════════════════════════════════════════ */

class ErrorBoundary extends Component {
  state = { hasError: false, error: null };
  static getDerivedStateFromError(error) { return { hasError: true, error }; }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: 20, margin: "16px 0", background: "rgba(239,68,68,0.05)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 12, color: "#ef4444", fontSize: 13 }}>
          <div style={{ fontWeight: 700, marginBottom: 6 }}>Something broke in this section</div>
          <div style={{ fontSize: 11, color: "#94a3b8", fontFamily: "monospace" }}>{this.state.error?.message}</div>
          <button onClick={() => this.setState({ hasError: false, error: null })} style={{
            marginTop: 10, padding: "5px 12px", borderRadius: 6, border: "1px solid rgba(239,68,68,0.3)",
            background: "transparent", color: "#ef4444", fontSize: 11, cursor: "pointer"
          }}>Try again</button>
        </div>
      );
    }
    return this.props.children;
  }
}

/* ═══════════════════════════════════════════════════════
   STYLES
   ═══════════════════════════════════════════════════════ */

const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=DM+Sans:ital,opsz,wght@0,9..40,100..1000;1,9..40,100..1000&display=swap');

  :root {
    --bg: #06080c; --surface: #0c1017; --surface2: #111820;
    --border: #1a2030; --border-h: #252e40;
    --text: #e2e8f0; --text2: #94a3b8; --text3: #475569;
    --orange: #f7931a; --orange2: #fbb03b;
    --red: #ef4444; --green: #22c55e;
  }

  .st * { box-sizing: border-box; margin: 0; padding: 0; }
  .st {
    font-family: 'DM Sans', -apple-system, sans-serif;
    background: var(--bg); color: var(--text);
    min-height: 100vh; -webkit-font-smoothing: antialiased;
  }
  .st .mono { font-family: 'Space Mono', monospace; }

  .st::before {
    content: ''; position: fixed; inset: 0; opacity: 0.018; pointer-events: none; z-index: 0;
    background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
  }

  .st ::-webkit-scrollbar { width: 5px; }
  .st ::-webkit-scrollbar-track { background: transparent; }
  .st ::-webkit-scrollbar-thumb { background: var(--border); border-radius: 3px; }

  @keyframes heroNum { from { opacity:0; transform: translateY(40px) scale(0.95); filter: blur(8px); } to { opacity:1; transform: translateY(0) scale(1); filter: blur(0); } }
  @keyframes fadeUp { from { opacity:0; transform: translateY(16px); } to { opacity:1; transform: translateY(0); } }
  @keyframes glowPulse {
    0%, 100% { text-shadow: 0 0 50px rgba(247,147,26,0.12), 0 0 100px rgba(247,147,26,0.04); }
    50% { text-shadow: 0 0 70px rgba(247,147,26,0.25), 0 0 140px rgba(247,147,26,0.08); }
  }
  @keyframes barGrow { from { transform: scaleX(0); } to { transform: scaleX(1); } }
  @keyframes dropPulse {
    0%, 100% { border-color: var(--orange); box-shadow: 0 0 30px rgba(247,147,26,0.12); }
    50% { border-color: var(--orange2); box-shadow: 0 0 50px rgba(247,147,26,0.2); }
  }
  @keyframes lineReveal { from { opacity: 0; transform: translateX(-6px); } to { opacity: 1; transform: translateX(0); } }
  @keyframes pulse { 0%,100% { opacity:1; } 50% { opacity:0.5; } }

  .hero-num { animation: heroNum 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.1s both; }
  .fade { animation: fadeUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) both; }
  .glow { animation: glowPulse 5s ease-in-out infinite; }

  .card {
    background: var(--surface); border: 1px solid var(--border);
    border-radius: 14px; transition: border-color 0.2s;
  }
  .card:hover { border-color: var(--border-h); }

  .dz {
    border: 1.5px dashed var(--border); border-radius: 14px;
    transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1); cursor: pointer;
  }
  .dz:hover { border-color: var(--text3); background: rgba(255,255,255,0.008); }
  .dz.hot { border-style: solid; animation: dropPulse 1.5s ease-in-out infinite; background: rgba(247,147,26,0.025); }

  .tbl { width: 100%; border-collapse: separate; border-spacing: 0; }
  .tbl th {
    padding: 8px 14px; text-align: left; font-size: 10px; font-weight: 700;
    text-transform: uppercase; letter-spacing: 0.1em; color: var(--text3);
    border-bottom: 1px solid var(--border); position: sticky; top: 0; background: var(--surface); z-index: 2;
  }
  .tbl td { padding: 10px 14px; font-size: 13px; border-bottom: 1px solid rgba(26,32,48,0.4); color: var(--text2); }
  .tbl tr { transition: background 0.12s; }
  .tbl tr:hover td { background: rgba(247,147,26,0.015); }

  .toggle {
    display: inline-flex; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; overflow: hidden;
  }
  .toggle button {
    padding: 6px 16px; border: none; cursor: pointer; font-size: 12px; font-weight: 700;
    font-family: 'DM Sans', sans-serif; transition: all 0.2s; background: transparent; color: var(--text3);
  }
  .toggle button.on { background: var(--orange); color: var(--bg); }

  .filter-btn {
    padding: 4px 12px; border-radius: 6px; border: 1px solid var(--border);
    background: transparent; color: var(--text3); font-size: 11px; font-weight: 600;
    cursor: pointer; font-family: 'DM Sans', sans-serif; transition: all 0.15s;
  }
  .filter-btn:hover { border-color: var(--border-h); color: var(--text2); }
  .filter-btn.active { background: rgba(247,147,26,0.08); border-color: var(--orange); color: var(--orange); }

  .del-btn {
    opacity: 0; width: 22px; height: 22px; border-radius: 5px; border: none;
    background: rgba(239,68,68,0.08); color: var(--red); font-size: 12px;
    cursor: pointer; transition: all 0.15s; display: inline-flex; align-items: center; justify-content: center;
  }
  .tbl tr:hover .del-btn { opacity: 1; }
  .del-btn:hover { background: rgba(239,68,68,0.18); }

  .cat-menu {
    position: absolute; z-index: 100; background: var(--surface2); border: 1px solid var(--border-h);
    border-radius: 10px; padding: 4px; min-width: 150px; box-shadow: 0 14px 44px rgba(0,0,0,0.65);
    max-height: 240px; overflow-y: auto;
  }
  .cat-menu button {
    display: flex; align-items: center; gap: 8px; width: 100%; padding: 7px 10px; border: none;
    background: transparent; color: var(--text2); font-size: 12px; border-radius: 6px;
    cursor: pointer; font-family: 'DM Sans', sans-serif; text-align: left; transition: background 0.1s;
  }
  .cat-menu button:hover { background: rgba(247,147,26,0.06); }

  .tx-card {
    background: var(--surface); border: 1px solid var(--border); border-radius: 12px;
    padding: 14px; display: none; flex-direction: column; gap: 8px;
  }

  @media (max-width: 640px) {
    .tx-desktop { display: none !important; }
    .tx-card { display: flex !important; }
    .hero-pills { flex-direction: column !important; align-items: stretch !important; }
    .hero-pills > div { width: 100% !important; }
  }
`;

/* ═══════════════════════════════════════════════════════
   SUB-COMPONENTS
   ═══════════════════════════════════════════════════════ */

function ChartTip({ active, payload, label, unit }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: "var(--surface2)", border: "1px solid var(--border-h)", borderRadius: 10, padding: "10px 14px", boxShadow: "0 14px 44px rgba(0,0,0,0.65)" }}>
      <div style={{ fontSize: 11, color: "var(--text3)", marginBottom: 5, fontWeight: 600 }}>{label}</div>
      {payload.filter(p => p.value > 0).map((p, i) => (
        <div key={i} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, lineHeight: 1.7 }}>
          <div style={{ width: 7, height: 7, borderRadius: "50%", background: p.color, flexShrink: 0 }} />
          <span style={{ color: "var(--text2)" }}>{p.name}:</span>
          <span className="mono" style={{ color: "var(--text)", fontWeight: 700 }}>
            {unit === "sats" ? fmtSats(p.value) + " sats" : fmtUsd(p.value)}
          </span>
        </div>
      ))}
    </div>
  );
}

const PPTip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  const d = payload[0]?.payload;
  return (
    <div style={{ background: "var(--surface2)", border: "1px solid var(--border-h)", borderRadius: 10, padding: "10px 14px", boxShadow: "0 14px 44px rgba(0,0,0,0.65)" }}>
      <div style={{ fontSize: 11, color: "var(--text3)", marginBottom: 4, fontWeight: 600 }}>{label}</div>
      <div className="mono" style={{ fontSize: 14, color: "var(--orange)", fontWeight: 700 }}>{d?.satsPerDollar?.toLocaleString()} sats / $1</div>
      <div className="mono" style={{ fontSize: 11, color: "var(--text3)", marginTop: 2 }}>BTC @ {fmtUsd(d?.btcPrice || 0)}</div>
      {d?.cheaper !== null && (
        <div style={{ fontSize: 11, color: d?.cheaper ? "var(--green)" : "var(--red)", marginTop: 3, fontWeight: 600 }}>
          {d?.cheaper ? "↓ Cheaper than prior month" : "↑ More expensive"}
        </div>
      )}
    </div>
  );
};

function Badge({ children, color }) {
  return (
    <span style={{
      display: "inline-block", padding: "2px 9px", borderRadius: 6,
      fontSize: 10, fontWeight: 700, letterSpacing: "0.04em",
      background: color + "14", color, border: `1px solid ${color}20`
    }}>{children}</span>
  );
}

function CategoryPicker({ current, onSelect, onClose }) {
  const allCats = Object.keys(COLORS);
  return (
    <div className="cat-menu" onClick={e => e.stopPropagation()}>
      {allCats.map(cat => (
        <button key={cat} onClick={() => { onSelect(cat); onClose(); }}>
          <div style={{ width: 7, height: 7, borderRadius: 2, background: catColor(cat), flexShrink: 0 }} />
          {cat}
          {cat === current && <span style={{ marginLeft: "auto", fontSize: 10, color: "var(--orange)" }}>✓</span>}
        </button>
      ))}
    </div>
  );
}

function DateFilter({ value, onChange }) {
  const opts = [
    { key: "all", label: "All" },
    { key: "1m", label: "1M" },
    { key: "3m", label: "3M" },
    { key: "6m", label: "6M" },
    { key: "1y", label: "1Y" },
  ];
  return (
    <div style={{ display: "flex", gap: 4 }} role="group" aria-label="Date range filter">
      {opts.map(o => (
        <button key={o.key} className={`filter-btn ${value === o.key ? "active" : ""}`} onClick={() => onChange(o.key)}
          aria-pressed={value === o.key} aria-label={`Filter to ${o.label}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════
   MAIN COMPONENT
   ═══════════════════════════════════════════════════════ */

export default function SatsTracker() {
  const [rawTxs, setRawTxs] = useState([]);
  const [wastefulCats, setWastefulCats] = useState(new Set(DEFAULT_WASTEFUL));
  const [unit, setUnit] = useState("sats");
  const [dragActive, setDragActive] = useState(false);
  const [msg, setMsg] = useState("");
  const [showUp, setShowUp] = useState(false);
  const [dateFilter, setDateFilter] = useState("all");
  const [editingCat, setEditingCat] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const fileRef = useRef(null);
  const isSample = useRef(false);

  const { prices, historyPrices, currentPrice, pricesLoading, priceMsg, fetchMissingPrices } = usePriceEngine();

  // Load wasteful categories
  useEffect(() => {
    (async () => {
      try {
        const s = { value: localStorage.getItem("sats-wasteful-v1") };
        if (s?.value) { const arr = JSON.parse(s.value); if (Array.isArray(arr)) setWastefulCats(new Set(arr)); }
      } catch {}
    })();
  }, []);

  const saveWasteful = useCallback((newSet) => {
    setWastefulCats(newSet);
    try { localStorage.setItem("sats-wasteful-v1", JSON.stringify([...newSet])); } catch {}
  }, []);

  // Load transactions
  useEffect(() => {
    (async () => {
      let txData;
      try {
        const s = { value: localStorage.getItem("sats-v4") };
        if (s?.value) { const p = JSON.parse(s.value); if (p.length) { txData = p; isSample.current = false; } }
      } catch {}
      if (!txData) { txData = []; isSample.current = false; }
      txData = txData.map(t => t.id ? t : { ...t, id: uid() });
      setRawTxs(txData);
      if (txData.length) fetchMissingPrices([...new Set(txData.map(t => t.date))]);
      else setShowUp(true); // auto-open upload when empty
    })();
  }, [fetchMissingPrices]);

  // Explicit save — no auto-save useEffect (fixes race condition)
  const saveTxs = useCallback((txs) => {
    if (isSample.current) return;
    const clean = txs.map(({ sats, wasteful, btcPriceUsed, ifStackedNow, ...r }) => r);
    try { localStorage.setItem("sats-v4", JSON.stringify(clean)); } catch {}
  }, []);

  const addTxs = useCallback((newTxs) => {
    setRawTxs(prev => {
      const existingSigs = new Set(prev.map(txSignature));
      const deduped = newTxs.filter(t => !existingSigs.has(txSignature(t)));
      if (!deduped.length) {
        setMsg("All rows already exist (duplicates skipped)");
        setTimeout(() => setMsg(""), 3000);
        return prev;
      }
      const merged = [...prev, ...deduped];
      isSample.current = false;
      saveTxs(merged);
      return merged;
    });
  }, [saveTxs]);

  const deleteTx = useCallback((id) => {
    setRawTxs(prev => {
      const next = prev.filter(t => t.id !== id);
      saveTxs(next);
      return next;
    });
    setConfirmDelete(null);
  }, [saveTxs]);

  const updateTxCategory = useCallback((id, newCat) => {
    setRawTxs(prev => {
      const next = prev.map(t => t.id === id ? { ...t, category: newCat } : t);
      saveTxs(next);
      return next;
    });
    setEditingCat(null);
  }, [saveTxs]);

  const resetSample = useCallback(() => {
    isSample.current = true;
    setRawTxs([...SAMPLE]);
    try { localStorage.removeItem("sats-v4"); } catch {}
    fetchMissingPrices([...new Set(SAMPLE.map(t => t.date))]);
    setMsg("Reset to sample data");
    setTimeout(() => setMsg(""), 2000);
  }, [fetchMissingPrices]);

  const clearAll = useCallback(() => {
    isSample.current = false;
    setRawTxs([]);
    try { localStorage.removeItem("sats-v4"); } catch {}
  }, []);

  // Enrich with prices + opportunity cost
  const txs = useMemo(() =>
    rawTxs.map(tx => {
      const enriched = enrichTx(tx, prices, wastefulCats);
      const ifStackedNow = currentPrice > 0 ? (enriched.sats / 1e8) * currentPrice : 0;
      return { ...enriched, ifStackedNow };
    })
  , [rawTxs, prices, wastefulCats, currentPrice]);

  // Date filtering
  const filteredTxs = useMemo(() => {
    if (dateFilter === "all") return txs;
    const now = new Date();
    let cutoff;
    if (dateFilter === "1m") cutoff = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
    else if (dateFilter === "3m") cutoff = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate());
    else if (dateFilter === "6m") cutoff = new Date(now.getFullYear(), now.getMonth() - 6, now.getDate());
    else if (dateFilter === "1y") cutoff = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
    else return txs;
    const cs = cutoff.toISOString().slice(0, 10);
    return txs.filter(t => t.date >= cs);
  }, [txs, dateFilter]);

  const totalUsd = useMemo(() => filteredTxs.reduce((s, t) => s + t.amount, 0), [filteredTxs]);
  const totalSats = useMemo(() => filteredTxs.reduce((s, t) => s + t.sats, 0), [filteredTxs]);
  const wastedUsd = useMemo(() => filteredTxs.filter(t => t.wasteful).reduce((s, t) => s + t.amount, 0), [filteredTxs]);
  const wastedSats = useMemo(() => filteredTxs.filter(t => t.wasteful).reduce((s, t) => s + t.sats, 0), [filteredTxs]);
  const ifStackedTotal = useMemo(() => filteredTxs.reduce((s, t) => s + (t.ifStackedNow || 0), 0), [filteredTxs]);

  const periodComparison = useMemo(() => {
    const now = new Date();
    const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const pm = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prevMonth = `${pm.getFullYear()}-${String(pm.getMonth() + 1).padStart(2, "0")}`;
    const thisMonthSats = txs.filter(t => t.date.startsWith(thisMonth)).reduce((s, t) => s + t.sats, 0);
    const prevMonthSats = txs.filter(t => t.date.startsWith(prevMonth)).reduce((s, t) => s + t.sats, 0);
    if (!prevMonthSats) return null;
    const pctChange = ((thisMonthSats - prevMonthSats) / prevMonthSats * 100);
    return { pctChange: Math.abs(pctChange).toFixed(0), more: pctChange > 0, thisMonthSats, prevMonthSats };
  }, [txs]);

  const monthlyPricesMap = useMemo(() => monthlyPricesFromCache(prices), [prices]);

  const monthly = useMemo(() => {
    const g = {};
    filteredTxs.forEach(t => {
      const k = t.date.slice(0, 7);
      if (!g[k]) g[k] = { usd: 0, sats: 0, waste: 0, wasteSats: 0, count: 0, key: k };
      g[k].usd += t.amount; g[k].sats += t.sats; g[k].count += 1;
      if (t.wasteful) { g[k].waste += t.amount; g[k].wasteSats += t.sats; }
    });
    const sorted = Object.entries(g).sort(([a],[b]) => a.localeCompare(b));
    return sorted.map(([k, v], i) => {
      const mp = monthlyPricesMap[k] || FALLBACK_PRICES[k] || 70000;
      const satsPerDollar = mp > 0 ? Math.round(toSats(1, mp)) : 0;
      const prevKey = i > 0 ? sorted[i-1][0] : null;
      const prevMp = prevKey ? (monthlyPricesMap[prevKey] || FALLBACK_PRICES[prevKey] || 70000) : null;
      const prev = prevMp && prevMp > 0 ? Math.round(toSats(1, prevMp)) : null;
      return {
        month: new Date(k + "-15").toLocaleDateString("en-US", { month: "short", year: "2-digit" }),
        satsPerDollar, cheaper: prev !== null ? satsPerDollar < prev : null, ...v
      };
    });
  }, [filteredTxs, monthlyPricesMap]);

  const deflation = useMemo(() => {
    if (historyPrices.length < 2) return null;
    const first = historyPrices[0], last = historyPrices[historyPrices.length - 1];
    const pctChange = ((last.satsPerDollar - first.satsPerDollar) / first.satsPerDollar * 100);
    return {
      pct: Math.abs(pctChange).toFixed(1), cheaper: pctChange < 0,
      firstMonth: first.month, lastMonth: last.month,
      firstSats: first.satsPerDollar, lastSats: last.satsPerDollar,
      firstYear: first.key?.slice(0, 4), lastYear: last.key?.slice(0, 4)
    };
  }, [historyPrices]);

  const categories = useMemo(() => {
    const g = {};
    filteredTxs.forEach(t => {
      if (!g[t.category]) g[t.category] = { usd: 0, sats: 0, count: 0 };
      g[t.category].usd += t.amount; g[t.category].sats += t.sats; g[t.category].count += 1;
    });
    return Object.entries(g).map(([cat, v]) => ({ cat, ...v })).sort((a, b) => b.usd - a.usd);
  }, [filteredTxs]);

  const sortedTxs = useMemo(() =>
    filteredTxs.slice().sort((a, b) => b.date.localeCompare(a.date))
  , [filteredTxs]);

  const handleFile = useCallback((file) => {
    if (!file) return;
    Papa.parse(file, {
      header: true, skipEmptyLines: true,
      complete: (res) => {
        const n = res.data.map(r => {
          // Flexible date extraction
          const rawDate = (r.date || r.Date || r["Transaction Date"] || r["Trans Date"] || "").trim();
          const date = parseFlexDate(rawDate);
          // Flexible vendor: prefer vendor/Vendor column, fall back to Description
          const rawVendor = (r.vendor || r.Vendor || r.Description || r.description || r.Merchant || r.Name || "").trim();
          const vendor = cleanVendor(rawVendor);
          // Description: use description column if separate from vendor, else use cleaned vendor
          const rawDesc = r.vendor ? (r.description || r.Description || "") : (r["Extended Details"] || r["Appears On Your Statement As"] || "");
          const description = rawDesc.trim().slice(0, 80) || vendor;
          // Amount
          const rawAmt = r.amount || r.Amount || r.Debit || r["Amount (USD)"] || "0";
          const amount = parseFloat(String(rawAmt).replace(/[,$]/g, ""));
          // Category: map bank categories to ours
          const rawCat = (r.category || r.Category || r.Type || "Uncategorized").trim();
          const category = mapCategory(rawCat, vendor);
          if (!date || isNaN(amount) || amount <= 0) return null;
          return { date, vendor, description, amount, category, id: uid() };
        }).filter(Boolean);
        if (!n.length) { setMsg("No valid rows found"); return; }
        addTxs(n);
        fetchMissingPrices([...new Set(n.map(t => t.date))]);
        setMsg(`${n.length} transactions imported`);
        setTimeout(() => setMsg(""), 4000);
      }
    });
  }, [addTxs, fetchMissingPrices]);

  const exportCSV = useCallback(() => {
    const rows = sortedTxs.map(t => ({
      date: t.date, vendor: t.vendor, description: t.description,
      category: t.category, amount_usd: t.amount.toFixed(2),
      btc_price: t.btcPriceUsed, sats: t.sats,
      if_stacked_value_usd: t.ifStackedNow?.toFixed(2) || "",
      wasteful: t.wasteful ? "yes" : "no"
    }));
    const csv = Papa.unparse(rows);
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `sats-tracker-${TODAY}.csv`; a.click();
    URL.revokeObjectURL(url);
    setMsg("Exported CSV"); setTimeout(() => setMsg(""), 2000);
  }, [sortedTxs]);

  const onDrop = useCallback(e => { e.preventDefault(); setDragActive(false); handleFile(e.dataTransfer.files[0]); }, [handleFile]);
  const maxCatVal = categories.length ? (unit === "sats" ? categories[0].sats : categories[0].usd) : 1;
  const topCat = categories[0];
  const purchasingPower = historyPrices;

  useEffect(() => {
    const handler = () => { setEditingCat(null); setConfirmDelete(null); };
    document.addEventListener("click", handler);
    return () => document.removeEventListener("click", handler);
  }, []);

  return (
    <div className="st" style={{ position: "relative", zIndex: 1 }}>
      <style>{CSS}</style>
      <div style={{ maxWidth: 920, margin: "0 auto", padding: "0 20px" }}>

        {/* HEADER */}
        <header style={{ padding: "18px 0", display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid var(--border)", flexWrap: "wrap", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{
              width: 30, height: 30, borderRadius: 7,
              background: "linear-gradient(135deg, var(--orange), var(--orange2))",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 15, fontWeight: 900, color: "var(--bg)"
            }}>₿</div>
            <span style={{ fontSize: 15, fontWeight: 700, letterSpacing: "-0.04em" }}>
              sats<span style={{ color: "var(--orange)" }}>tracker</span>
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div className="mono" style={{ fontSize: 12, color: "var(--text3)", display: "flex", alignItems: "center", gap: 6 }} aria-label={`Current BTC price ${fmtUsdShort(currentPrice)}`}>
              <div style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--green)", animation: "pulse 2s ease infinite" }} />
              BTC {fmtUsdShort(currentPrice)}
            </div>
            <button onClick={() => setShowUp(!showUp)} style={{
              padding: "6px 14px", borderRadius: 8, border: "1px solid var(--border)",
              background: showUp ? "rgba(247,147,26,0.08)" : "transparent",
              color: showUp ? "var(--orange)" : "var(--text3)",
              fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "'DM Sans', sans-serif", transition: "all 0.2s"
            }} aria-label={showUp ? "Close upload panel" : "Upload CSV"}>
              {showUp ? "✕ Close" : "⬆ Upload CSV"}
            </button>
          </div>
        </header>

        {/* UPLOAD */}
        {showUp && (
          <div className="fade" style={{ padding: "18px 0 8px" }}>
            <div
              className={`dz ${dragActive ? "hot" : ""}`}
              style={{ padding: "32px 20px", textAlign: "center" }}
              onDragOver={e => { e.preventDefault(); setDragActive(true); }}
              onDragLeave={() => setDragActive(false)}
              onDrop={onDrop}
              onClick={() => fileRef.current?.click()}
              role="button" aria-label="Upload CSV file" tabIndex={0}
            >
              <input ref={fileRef} type="file" accept=".csv" style={{ display: "none" }}
                onChange={e => { handleFile(e.target.files[0]); e.target.value = ""; }} aria-label="File input" />
              <div style={{ fontSize: 24, marginBottom: 6, opacity: 0.2 }}>{dragActive ? "↓" : "⬆"}</div>
              <div style={{ fontSize: 14, fontWeight: 600, color: dragActive ? "var(--orange)" : "var(--text)" }}>
                {dragActive ? "Drop it" : "Drag CSV or click to browse"}
              </div>
              <div className="mono" style={{ fontSize: 10, color: "var(--text3)", marginTop: 4 }}>date, vendor, description, amount, category</div>
              <div style={{ fontSize: 10, color: "var(--text3)", marginTop: 6, opacity: 0.6 }}>Duplicates auto-detected and skipped</div>
            </div>
            {(msg || priceMsg) && (
              <div className="fade" style={{ marginTop: 8, padding: "8px 14px", borderRadius: 8, background: "rgba(34,197,94,0.05)", border: "1px solid rgba(34,197,94,0.12)", fontSize: 12, color: "var(--green)" }}>
                ✓ {msg || priceMsg}
              </div>
            )}
            <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
              <button onClick={resetSample} style={{
                padding: "5px 12px", borderRadius: 7, border: "1px solid var(--border)", background: "transparent",
                color: "var(--text3)", fontSize: 11, cursor: "pointer", fontFamily: "'DM Sans', sans-serif"
              }}>Reset Sample</button>
              <button onClick={clearAll} style={{
                padding: "5px 12px", borderRadius: 7, border: "1px solid rgba(239,68,68,0.2)", background: "transparent",
                color: "var(--red)", fontSize: 11, cursor: "pointer", fontFamily: "'DM Sans', sans-serif"
              }}>Clear All</button>
              {sortedTxs.length > 0 && (
                <button onClick={exportCSV} style={{
                  padding: "5px 12px", borderRadius: 7, border: "1px solid var(--border)", background: "transparent",
                  color: "var(--text3)", fontSize: 11, cursor: "pointer", fontFamily: "'DM Sans', sans-serif", marginLeft: "auto"
                }}>⬇ Export CSV</button>
              )}
            </div>
          </div>
        )}

        {/* HERO */}
        <section style={{ padding: "56px 0 44px", textAlign: "center" }}>
          <div className="fade" style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.18em", color: "var(--text3)", marginBottom: 18 }}>
            Total sats burned
          </div>
          <div className="mono hero-num glow" style={{
            fontSize: "clamp(44px, 9vw, 78px)", fontWeight: 700, color: "var(--orange)",
            lineHeight: 1, marginBottom: 12, letterSpacing: "-0.03em"
          }} aria-label={`${totalSats.toLocaleString()} satoshis burned`}>
            {totalSats.toLocaleString()}
          </div>
          <div className="fade" style={{ fontSize: 13, color: "var(--text3)", marginBottom: 10, animationDelay: "0.3s", display: "flex", justifyContent: "center", gap: 6, flexWrap: "wrap" }}>
            <span className="mono" style={{ color: "var(--text2)" }}>{(totalSats / 1e8).toFixed(6)} BTC</span>
            <span style={{ opacity: 0.25 }}>·</span>
            <span className="mono" style={{ color: "var(--text2)" }}>{fmtUsd(totalUsd)}</span>
            <span style={{ opacity: 0.25 }}>·</span>
            <span>{filteredTxs.length} transactions</span>
          </div>

          {/* IF STACKED */}
          {ifStackedTotal > 0 && (
            <div className="fade" style={{ marginBottom: 28, animationDelay: "0.35s" }}>
              <div style={{ display: "inline-block", padding: "10px 20px", borderRadius: 10, background: ifStackedTotal >= totalUsd ? "rgba(34,197,94,0.04)" : "rgba(239,68,68,0.04)", border: `1px solid ${ifStackedTotal >= totalUsd ? "rgba(34,197,94,0.12)" : "rgba(239,68,68,0.12)"}` }}>
                <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: "var(--text3)", marginBottom: 4 }}>
                  If you'd stacked instead
                </div>
                <span className="mono" style={{ fontSize: 20, fontWeight: 700, color: ifStackedTotal >= totalUsd ? "var(--green)" : "var(--red)" }}>
                  {fmtUsd(ifStackedTotal)}
                </span>
                <span style={{ fontSize: 12, color: "var(--text3)", marginLeft: 8 }}>
                  {ifStackedTotal >= totalUsd ? "+" : ""}{fmtUsd(ifStackedTotal - totalUsd)} {ifStackedTotal >= totalUsd ? "gain" : "loss"}
                </span>
              </div>
            </div>
          )}

          {/* DATE FILTER */}
          <div className="fade" style={{ marginBottom: 20, animationDelay: "0.36s", display: "flex", justifyContent: "center" }}>
            <DateFilter value={dateFilter} onChange={setDateFilter} />
          </div>

          {/* STAT PILLS */}
          <div className="hero-pills" style={{ display: "flex", justifyContent: "center", gap: 10, flexWrap: "wrap" }}>
            <div className="card fade" style={{ padding: "11px 18px", display: "flex", alignItems: "center", gap: 10, animationDelay: "0.15s" }}>
              <div style={{ width: 7, height: 7, borderRadius: "50%", background: "var(--red)" }} />
              <div style={{ textAlign: "left" }}>
                <div style={{ fontSize: 9, color: "var(--text3)", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em" }}>Wasted</div>
                <div className="mono" style={{ fontSize: 14, fontWeight: 700, color: "var(--red)" }}>
                  {fmtSats(wastedSats)} <span style={{ fontSize: 10, fontWeight: 400, color: "var(--text3)" }}>({fmtUsd(wastedUsd)})</span>
                </div>
              </div>
            </div>
            <div className="card fade" style={{ padding: "11px 18px", display: "flex", alignItems: "center", gap: 10, animationDelay: "0.25s" }}>
              <div style={{ width: 7, height: 7, borderRadius: "50%", background: "var(--orange)" }} />
              <div style={{ textAlign: "left" }}>
                <div style={{ fontSize: 9, color: "var(--text3)", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em" }}>Avg / tx</div>
                <div className="mono" style={{ fontSize: 14, fontWeight: 700 }}>
                  {fmtSats(filteredTxs.length ? Math.round(totalSats / filteredTxs.length) : 0)} <span style={{ fontSize: 10, fontWeight: 400, color: "var(--text3)" }}>sats</span>
                </div>
              </div>
            </div>
            {topCat && (
              <div className="card fade" style={{ padding: "11px 18px", display: "flex", alignItems: "center", gap: 10, animationDelay: "0.35s" }}>
                <div style={{ width: 7, height: 7, borderRadius: "50%", background: catColor(topCat.cat) }} />
                <div style={{ textAlign: "left" }}>
                  <div style={{ fontSize: 9, color: "var(--text3)", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em" }}>Biggest leak</div>
                  <div style={{ fontSize: 14, fontWeight: 700 }}>
                    {topCat.cat} <span className="mono" style={{ fontSize: 11, fontWeight: 500, color: "var(--text3)" }}>{totalUsd > 0 ? (topCat.usd / totalUsd * 100).toFixed(0) : 0}%</span>
                  </div>
                </div>
              </div>
            )}
            {periodComparison && (
              <div className="card fade" style={{ padding: "11px 18px", display: "flex", alignItems: "center", gap: 10, animationDelay: "0.4s" }}>
                <div style={{ width: 7, height: 7, borderRadius: "50%", background: periodComparison.more ? "var(--red)" : "var(--green)" }} />
                <div style={{ textAlign: "left" }}>
                  <div style={{ fontSize: 9, color: "var(--text3)", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em" }}>vs last month</div>
                  <div className="mono" style={{ fontSize: 14, fontWeight: 700, color: periodComparison.more ? "var(--red)" : "var(--green)" }}>
                    {periodComparison.more ? "↑" : "↓"} {periodComparison.pctChange}% <span style={{ fontSize: 10, fontWeight: 500, color: "var(--text3)" }}>{periodComparison.more ? "more" : "fewer"} sats</span>
                  </div>
                </div>
              </div>
            )}
            {deflation && (
              <div className="card fade" style={{ padding: "11px 18px", display: "flex", alignItems: "center", gap: 10, animationDelay: "0.45s" }}>
                <div style={{ width: 7, height: 7, borderRadius: "50%", background: deflation.cheaper ? "var(--green)" : "var(--red)" }} />
                <div style={{ textAlign: "left" }}>
                  <div style={{ fontSize: 9, color: "var(--text3)", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em" }}>Since {deflation.firstMonth}</div>
                  <div className="mono" style={{ fontSize: 14, fontWeight: 700, color: deflation.cheaper ? "var(--green)" : "var(--red)" }}>
                    {deflation.cheaper ? "↓" : "↑"} {deflation.pct}% <span style={{ fontSize: 10, fontWeight: 500, color: "var(--text3)" }}>{deflation.cheaper ? "cheaper" : "pricier"}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* PURCHASING POWER */}
        <ErrorBoundary>
        <section className="card fade" style={{ padding: "22px 18px", marginBottom: 18, animationDelay: "0.38s" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4, flexWrap: "wrap", gap: 6 }}>
            <span style={{ fontSize: 14, fontWeight: 700, letterSpacing: "-0.02em" }}>Cost of $1 in sats</span>
            {deflation && (
              <span className="mono" style={{ fontSize: 11, color: deflation.cheaper ? "var(--green)" : "var(--red)", fontWeight: 700 }}>
                {deflation.firstSats.toLocaleString()} → {deflation.lastSats.toLocaleString()} sats ({deflation.firstYear}–{deflation.lastYear})
              </span>
            )}
          </div>
          <div style={{ fontSize: 12, color: "var(--text3)", marginBottom: 14, lineHeight: 1.5 }}>
            {deflation && deflation.cheaper
              ? `Since ${deflation.firstMonth}, $1 costs ${deflation.pct}% fewer sats. Life is getting cheaper in Bitcoin terms.`
              : deflation
                ? `Since ${deflation.firstMonth}, $1 costs ${deflation.pct}% more sats. Bitcoin's purchasing power dropped.`
                : purchasingPower.length === 0 ? "Loading price history..." : ""}
          </div>
          <div style={{ fontSize: 10, color: "var(--text3)", marginBottom: 8, textAlign: "right" }}>Jan 2020 → present</div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={purchasingPower} margin={{ top: 5, right: 16, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="ppGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f7931a" stopOpacity={0.15} />
                  <stop offset="100%" stopColor="#f7931a" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: "#475569", fontSize: 9, fontFamily: "'Space Mono', monospace" }}
                axisLine={false} tickLine={false}
                interval={purchasingPower.length > 48 ? 3 : purchasingPower.length > 24 ? 2 : 0}
                angle={-45} textAnchor="end" height={40} />
              <YAxis tick={{ fill: "#475569", fontSize: 10, fontFamily: "'Space Mono', monospace" }}
                axisLine={false} tickLine={false}
                tickFormatter={v => fmtSats(v)} width={55}
                scale="log" domain={['auto', 'auto']} />
              <Tooltip content={<PPTip />} />
              <Area type="monotone" dataKey="satsPerDollar" stroke="#f7931a" strokeWidth={2}
                fill="url(#ppGrad)" name="Sats per $1" dot={false}
                activeDot={{ r: 4, fill: "#f7931a", stroke: "var(--surface)", strokeWidth: 2 }} />
            </AreaChart>
          </ResponsiveContainer>
          <div style={{ display: "flex", gap: 16, justifyContent: "center", marginTop: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 10, color: "var(--text3)" }}>
              <span style={{ color: "var(--text2)", fontWeight: 600 }}>↓ Falling</span> = cheaper
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 10, color: "var(--text3)" }}>
              <span style={{ color: "var(--text2)", fontWeight: 600 }}>↑ Rising</span> = pricier
            </div>
          </div>
        </section>
        </ErrorBoundary>

        {/* MONTHLY */}
        <ErrorBoundary>
        <section className="card fade" style={{ padding: "22px 18px", marginBottom: 18, animationDelay: "0.4s" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <span style={{ fontSize: 14, fontWeight: 700, letterSpacing: "-0.02em" }}>Monthly</span>
            <div className="toggle" role="group" aria-label="Unit toggle">
              <button className={unit === "sats" ? "on" : ""} onClick={() => setUnit("sats")} aria-pressed={unit === "sats"}>Sats</button>
              <button className={unit === "usd" ? "on" : ""} onClick={() => setUnit("usd")} aria-pressed={unit === "usd"}>USD</button>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={210}>
            <BarChart data={monthly} barGap={2}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: "#475569", fontSize: 11, fontFamily: "'Space Mono', monospace" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#475569", fontSize: 10, fontFamily: "'Space Mono', monospace" }} axisLine={false} tickLine={false}
                tickFormatter={v => unit === "sats" ? fmtSats(v) : fmtUsdShort(v)} width={60} />
              <Tooltip content={<ChartTip unit={unit} />} cursor={{ fill: "rgba(247,147,26,0.03)" }} />
              <Bar dataKey={unit === "sats" ? "sats" : "usd"} radius={[5, 5, 0, 0]} name="Spent" barSize={28}>
                {monthly.map((m, i) => (
                  <Cell key={i} fill={unit === "sats" ? (m.cheaper === true ? "#22c55e" : m.cheaper === false ? "#ef4444" : "var(--orange)") : "var(--orange)"} fillOpacity={0.85} />
                ))}
              </Bar>
              <Bar dataKey={unit === "sats" ? "wasteSats" : "waste"} radius={[5, 5, 0, 0]} name="Wasteful" fill="var(--red)" fillOpacity={0.45} barSize={28} />
            </BarChart>
          </ResponsiveContainer>
          {unit === "sats" && (
            <div style={{ display: "flex", gap: 14, justifyContent: "center", marginTop: 10, flexWrap: "wrap" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 10, color: "var(--text3)" }}>
                <div style={{ width: 10, height: 6, borderRadius: 2, background: "#22c55e" }} /> Fewer sats/$1
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 10, color: "var(--text3)" }}>
                <div style={{ width: 10, height: 6, borderRadius: 2, background: "#ef4444" }} /> More sats/$1
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 10, color: "var(--text3)" }}>
                <div style={{ width: 10, height: 6, borderRadius: 2, background: "var(--orange)" }} /> First month
              </div>
            </div>
          )}
        </section>
        </ErrorBoundary>

        {/* CATEGORIES */}
        <ErrorBoundary>
        <section className="card fade" style={{ padding: "22px 18px", marginBottom: 18, animationDelay: "0.5s" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <span style={{ fontSize: 14, fontWeight: 700, letterSpacing: "-0.02em" }}>Where it goes</span>
            <span style={{ fontSize: 10, color: "var(--text3)" }}>Click ⚑ to toggle wasteful</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }} role="list" aria-label="Spending categories">
            {categories.map((c, i) => {
              const val = unit === "sats" ? c.sats : c.usd;
              const pct = maxCatVal ? val / maxCatVal : 0;
              const isW = wastefulCats.has(c.cat);
              return (
                <div key={c.cat} className="fade" style={{ animationDelay: `${0.55 + i * 0.035}s` }} role="listitem">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <div style={{ width: 7, height: 7, borderRadius: 2, background: catColor(c.cat), flexShrink: 0 }} />
                      <span style={{ fontSize: 13, fontWeight: 600 }}>{c.cat}</span>
                      <button onClick={() => {
                          const next = new Set(wastefulCats);
                          if (next.has(c.cat)) next.delete(c.cat); else next.add(c.cat);
                          saveWasteful(next);
                        }}
                        style={{
                          fontSize: 9, fontWeight: 800, color: isW ? "var(--red)" : "var(--text3)",
                          textTransform: "uppercase", letterSpacing: "0.12em", cursor: "pointer",
                          background: "none", border: "none", opacity: isW ? 1 : 0.4, transition: "all 0.15s",
                          padding: "2px 4px", borderRadius: 3,
                        }}
                        title={isW ? "Click to unmark wasteful" : "Click to mark wasteful"}
                        aria-label={`${isW ? "Unmark" : "Mark"} ${c.cat} as wasteful`}
                      >⚑ {isW ? "wasteful" : "ok"}</button>
                      <span style={{ fontSize: 10, color: "var(--text3)" }}>{c.count}</span>
                    </div>
                    <span className="mono" style={{ fontSize: 12.5, fontWeight: 700, color: isW ? "var(--red)" : "var(--text)" }}>
                      {unit === "sats" ? fmtSats(c.sats) : fmtUsd(c.usd)}
                    </span>
                  </div>
                  <div style={{ height: 5, background: "var(--surface2)", borderRadius: 3, overflow: "hidden" }}>
                    <div style={{
                      height: "100%", borderRadius: 3,
                      width: `${Math.max(2, pct * 100)}%`,
                      background: isW ? `linear-gradient(90deg, var(--red), #f87171)` : `linear-gradient(90deg, ${catColor(c.cat)}, ${catColor(c.cat)}99)`,
                      transformOrigin: "left",
                      animation: `barGrow 0.6s cubic-bezier(0.16, 1, 0.3, 1) ${0.6 + i * 0.035}s both`
                    }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
        </ErrorBoundary>

        {/* TRANSACTIONS */}
        <ErrorBoundary>
        <section className="card fade" style={{ padding: "22px 0", marginBottom: 40, animationDelay: "0.6s" }}>
          <div style={{ padding: "0 18px 12px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
            <span style={{ fontSize: 14, fontWeight: 700, letterSpacing: "-0.02em" }}>All transactions</span>
            <span style={{ fontSize: 11, color: "var(--text3)" }}>
              {filteredTxs.length}{dateFilter !== "all" ? ` of ${txs.length}` : ""} · click category to edit
            </span>
          </div>

          {/* Desktop table */}
          <div className="tx-desktop" style={{ overflowX: "auto", maxHeight: 520 }}>
            <table className="tbl" role="table" aria-label="Transaction history">
              <thead><tr>
                <th style={{paddingLeft:18, width: 28}}></th>
                <th>Date</th>
                <th>Vendor</th>
                <th>Description</th>
                <th>Category</th>
                <th style={{textAlign:"right"}}>USD</th>
                <th style={{textAlign:"right"}}>BTC Price</th>
                <th style={{textAlign:"right"}}>Sats</th>
                <th style={{textAlign:"right", paddingRight:18}}>If Stacked</th>
              </tr></thead>
              <tbody>
                {sortedTxs.map((t, i) => (
                  <tr key={t.id}>
                    <td style={{ paddingLeft: 18, width: 28, position: "relative" }}>
                      {confirmDelete === t.id ? (
                        <div style={{ display: "flex", gap: 4 }} onClick={e => e.stopPropagation()}>
                          <button onClick={() => deleteTx(t.id)} style={{
                            fontSize: 9, padding: "2px 6px", borderRadius: 4, border: "1px solid var(--red)",
                            background: "rgba(239,68,68,0.1)", color: "var(--red)", cursor: "pointer", fontWeight: 700
                          }}>Yes</button>
                          <button onClick={() => setConfirmDelete(null)} style={{
                            fontSize: 9, padding: "2px 6px", borderRadius: 4, border: "1px solid var(--border)",
                            background: "transparent", color: "var(--text3)", cursor: "pointer"
                          }}>No</button>
                        </div>
                      ) : (
                        <button className="del-btn" onClick={e => { e.stopPropagation(); setConfirmDelete(t.id); }}
                          aria-label={`Delete ${t.vendor} ${t.date}`}>✕</button>
                      )}
                    </td>
                    <td className="mono" style={{ fontSize: 11, color: "var(--text3)", whiteSpace: "nowrap" }}>{t.date}</td>
                    <td style={{ fontWeight: 600, color: "var(--text)", whiteSpace: "nowrap" }}>{t.vendor}</td>
                    <td style={{ maxWidth: 180, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.description}</td>
                    <td style={{ position: "relative" }}>
                      <span onClick={e => { e.stopPropagation(); setEditingCat(editingCat === t.id ? null : t.id); }} style={{ cursor: "pointer" }}
                        role="button" aria-label={`Change category for ${t.vendor}`}>
                        <Badge color={t.wasteful ? "var(--red)" : catColor(t.category)}>{t.wasteful ? "⚑ " : ""}{t.category}</Badge>
                      </span>
                      {editingCat === t.id && (
                        <div style={{ position: "absolute", top: "100%", left: 0, zIndex: 100 }} onClick={e => e.stopPropagation()}>
                          <CategoryPicker current={t.category} onSelect={cat => updateTxCategory(t.id, cat)} onClose={() => setEditingCat(null)} />
                        </div>
                      )}
                    </td>
                    <td className="mono" style={{ textAlign: "right", fontWeight: 600, color: "var(--text)", fontSize: 12.5 }}>{fmtUsd(t.amount)}</td>
                    <td className="mono" style={{ textAlign: "right", fontSize: 11, color: "var(--text3)" }}>${t.btcPriceUsed?.toLocaleString()}</td>
                    <td className="mono" style={{ textAlign: "right", color: "var(--orange)", fontWeight: 700, fontSize: 12.5 }}>{fmtSats(t.sats)}</td>
                    <td className="mono" style={{ textAlign: "right", paddingRight: 18, fontSize: 11, color: (t.ifStackedNow || 0) >= t.amount ? "var(--green)" : "var(--red)" }}>
                      {fmtUsd(t.ifStackedNow || 0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div style={{ padding: "0 14px", display: "flex", flexDirection: "column", gap: 8, maxHeight: 520, overflowY: "auto" }}>
            {sortedTxs.map(t => (
              <div key={t.id + "-m"} className="tx-card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14, color: "var(--text)" }}>{t.vendor}</div>
                    <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 2 }}>{t.description}</div>
                  </div>
                  <button onClick={() => deleteTx(t.id)}
                    style={{ fontSize: 11, background: "none", border: "none", color: "var(--text3)", cursor: "pointer", padding: 4 }}
                    aria-label={`Delete ${t.vendor}`}>✕</button>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span className="mono" style={{ fontSize: 11, color: "var(--text3)" }}>{t.date}</span>
                  <Badge color={t.wasteful ? "var(--red)" : catColor(t.category)}>{t.wasteful ? "⚑ " : ""}{t.category}</Badge>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", borderTop: "1px solid var(--border)", paddingTop: 8 }}>
                  <div>
                    <div className="mono" style={{ fontSize: 14, fontWeight: 700, color: "var(--text)" }}>{fmtUsd(t.amount)}</div>
                    <div className="mono" style={{ fontSize: 10, color: "var(--text3)" }}>BTC @ ${t.btcPriceUsed?.toLocaleString()}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div className="mono" style={{ fontSize: 14, fontWeight: 700, color: "var(--orange)" }}>{fmtSats(t.sats)} <span style={{ fontSize: 10, fontWeight: 400 }}>sats</span></div>
                    <div className="mono" style={{ fontSize: 10, color: (t.ifStackedNow || 0) >= t.amount ? "var(--green)" : "var(--red)" }}>
                      Stacked: {fmtUsd(t.ifStackedNow || 0)}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
        </ErrorBoundary>

        {/* FOOTER */}
        <footer style={{ textAlign: "center", padding: "20px 0 36px", fontSize: 12, color: "var(--text3)", letterSpacing: "0.02em" }} role="contentinfo">
          Every dollar is sats you didn't stack.
          <div style={{ marginTop: 4, fontSize: 10, opacity: 0.5 }}>
            Prices via{" "}
            <a href="https://www.coinbase.com/" target="_blank" rel="noopener noreferrer" style={{ color: "var(--text3)", textDecoration: "underline" }}>Coinbase</a>
            {" "}· History via{" "}
            <a href="https://mempool.space/" target="_blank" rel="noopener noreferrer" style={{ color: "var(--text3)", textDecoration: "underline" }}>mempool.space</a>
            {pricesLoading && " · fetching..."}
            {!pricesLoading && Object.keys(prices).length > 0 && ` · ${Object.keys(prices).length} prices cached`}
          </div>
        </footer>

      </div>
    </div>
  );
}
