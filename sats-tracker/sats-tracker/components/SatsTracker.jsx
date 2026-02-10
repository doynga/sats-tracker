import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, Cell,
  AreaChart, Area
} from "recharts";
import * as Papa from "papaparse";

/* ═══════════════════════════════════════════════════════
   CONFIG
   ═══════════════════════════════════════════════════════ */

// Monthly avg BTC prices (USD) — computed from (month open + close) / 2 using verified market data
// Sources: StatMuse/CoinMarketCap/in2013dollars. Only used when Coinbase API unavailable.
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

const WASTEFUL = new Set([
  "Fast Food", "Entertainment", "Impulse", "Convenience", "Snacks", "Alcohol", "Gambling"
]);

const COLORS = {
  Groceries: "#22c55e", Coffee: "#f59e0b", Tech: "#3b82f6", Transportation: "#06b6d4",
  Subscriptions: "#a855f7", "Fast Food": "#ef4444", Entertainment: "#ec4899",
  Education: "#14b8a6", Shopping: "#f97316", Impulse: "#dc2626", Snacks: "#eab308",
  Alcohol: "#be123c", Uncategorized: "#64748b"
};

const catColor = (cat) => COLORS[cat] || "#64748b";

const SAMPLE = [
  { date:"2024-10-02", vendor:"Whole Foods", description:"Weekly groceries", amount:134.52, category:"Groceries" },
  { date:"2024-10-05", vendor:"Starbucks", description:"Cold brew & muffin", amount:11.25, category:"Coffee" },
  { date:"2024-10-07", vendor:"Amazon", description:"USB-C hub for desk", amount:34.99, category:"Tech" },
  { date:"2024-10-09", vendor:"Shell Gas", description:"Fill up truck", amount:62.40, category:"Transportation" },
  { date:"2024-10-11", vendor:"Chipotle", description:"Burrito bowl lunch", amount:14.85, category:"Fast Food" },
  { date:"2024-10-14", vendor:"Netflix", description:"Monthly subscription", amount:15.99, category:"Subscriptions" },
  { date:"2024-10-16", vendor:"Trader Joe's", description:"Groceries & snacks", amount:87.63, category:"Groceries" },
  { date:"2024-10-19", vendor:"Uber", description:"Ride to airport", amount:38.50, category:"Transportation" },
  { date:"2024-10-22", vendor:"Whole Foods", description:"Meal prep ingredients", amount:96.21, category:"Groceries" },
  { date:"2024-10-25", vendor:"AMC Theaters", description:"Movie night tickets", amount:32.00, category:"Entertainment" },
  { date:"2024-10-28", vendor:"Spotify", description:"Premium monthly", amount:10.99, category:"Subscriptions" },
  { date:"2024-10-30", vendor:"Target", description:"Random impulse buy", amount:47.82, category:"Impulse" },
  { date:"2024-11-01", vendor:"Whole Foods", description:"Weekly groceries", amount:141.30, category:"Groceries" },
  { date:"2024-11-03", vendor:"Starbucks", description:"Oat milk latte x2", amount:14.50, category:"Coffee" },
  { date:"2024-11-05", vendor:"Amazon", description:"Mechanical keyboard", amount:89.99, category:"Tech" },
  { date:"2024-11-07", vendor:"McDonald's", description:"Drive-thru breakfast", amount:12.47, category:"Fast Food" },
  { date:"2024-11-10", vendor:"Shell Gas", description:"Gas fill up", amount:58.90, category:"Transportation" },
  { date:"2024-11-12", vendor:"Trader Joe's", description:"Snacks & frozen meals", amount:65.41, category:"Groceries" },
  { date:"2024-11-14", vendor:"Netflix", description:"Monthly subscription", amount:15.99, category:"Subscriptions" },
  { date:"2024-11-17", vendor:"Whole Foods", description:"Thanksgiving prep", amount:212.87, category:"Groceries" },
  { date:"2024-11-19", vendor:"Best Buy", description:"AirPods replacement", amount:129.00, category:"Tech" },
  { date:"2024-11-21", vendor:"Uber Eats", description:"Late night Thai food", amount:38.75, category:"Fast Food" },
  { date:"2024-11-24", vendor:"Amazon", description:"Books — macro econ", amount:52.30, category:"Education" },
  { date:"2024-11-26", vendor:"Starbucks", description:"Coffee run", amount:7.45, category:"Coffee" },
  { date:"2024-11-28", vendor:"Spotify", description:"Premium monthly", amount:10.99, category:"Subscriptions" },
  { date:"2024-11-30", vendor:"GameStop", description:"PS5 game on sale", amount:39.99, category:"Entertainment" },
  { date:"2024-12-01", vendor:"Whole Foods", description:"Weekly groceries", amount:118.94, category:"Groceries" },
  { date:"2024-12-03", vendor:"Shell Gas", description:"Gas fill up", amount:55.20, category:"Transportation" },
  { date:"2024-12-05", vendor:"Starbucks", description:"Peppermint mocha", amount:8.95, category:"Coffee" },
  { date:"2024-12-07", vendor:"Amazon", description:"Christmas gifts", amount:247.50, category:"Shopping" },
  { date:"2024-12-09", vendor:"Chipotle", description:"Lunch with team", amount:16.40, category:"Fast Food" },
  { date:"2024-12-11", vendor:"Trader Joe's", description:"Party snacks", amount:73.82, category:"Groceries" },
  { date:"2024-12-14", vendor:"Netflix", description:"Monthly subscription", amount:15.99, category:"Subscriptions" },
  { date:"2024-12-16", vendor:"Target", description:"Wrapping paper & stuff", amount:28.45, category:"Shopping" },
  { date:"2024-12-18", vendor:"Whole Foods", description:"Holiday dinner supplies", amount:189.33, category:"Groceries" },
  { date:"2024-12-20", vendor:"Uber", description:"Ride to dinner party", amount:22.00, category:"Transportation" },
  { date:"2024-12-22", vendor:"Amazon", description:"Last minute gifts", amount:156.80, category:"Shopping" },
  { date:"2024-12-25", vendor:"DoorDash", description:"Christmas takeout", amount:67.30, category:"Fast Food" },
  { date:"2024-12-28", vendor:"Spotify", description:"Premium monthly", amount:10.99, category:"Subscriptions" },
  { date:"2024-12-30", vendor:"Liquor Store", description:"NYE champagne", amount:45.00, category:"Alcohol" },
  { date:"2025-01-02", vendor:"Whole Foods", description:"New year groceries", amount:152.60, category:"Groceries" },
  { date:"2025-01-04", vendor:"Starbucks", description:"Back to work coffee", amount:12.30, category:"Coffee" },
  { date:"2025-01-06", vendor:"Shell Gas", description:"Gas fill up", amount:59.80, category:"Transportation" },
  { date:"2025-01-08", vendor:"Amazon", description:"Standing desk mat", amount:42.99, category:"Tech" },
  { date:"2025-01-10", vendor:"Chipotle", description:"Burrito bowl", amount:15.20, category:"Fast Food" },
  { date:"2025-01-12", vendor:"Trader Joe's", description:"Weekly groceries", amount:91.44, category:"Groceries" },
  { date:"2025-01-14", vendor:"Netflix", description:"Monthly subscription", amount:15.99, category:"Subscriptions" },
  { date:"2025-01-16", vendor:"Uber", description:"Airport pickup", amount:44.50, category:"Transportation" },
  { date:"2025-01-18", vendor:"Whole Foods", description:"Meal prep Sunday", amount:108.73, category:"Groceries" },
  { date:"2025-01-20", vendor:"Amazon", description:"Nostr relay hosting book", amount:29.99, category:"Education" },
  { date:"2025-01-22", vendor:"Starbucks", description:"Team coffee run", amount:36.50, category:"Coffee" },
  { date:"2025-01-24", vendor:"Target", description:"Impulse home decor", amount:63.20, category:"Impulse" },
  { date:"2025-01-26", vendor:"Spotify", description:"Premium monthly", amount:10.99, category:"Subscriptions" },
  { date:"2025-01-28", vendor:"Wawa", description:"Late night snacks", amount:18.45, category:"Snacks" },
  { date:"2025-01-30", vendor:"Whole Foods", description:"End of month restock", amount:123.88, category:"Groceries" },
  { date:"2025-02-01", vendor:"Shell Gas", description:"Gas fill up", amount:61.50, category:"Transportation" },
  { date:"2025-02-03", vendor:"Starbucks", description:"Monday motivation", amount:9.75, category:"Coffee" },
  { date:"2025-02-05", vendor:"Amazon", description:"Bitcoin hardware wallet", amount:79.00, category:"Tech" },
  { date:"2025-02-07", vendor:"Whole Foods", description:"Super Bowl snacks", amount:167.42, category:"Groceries" },
];

/* ═══════════════════════════════════════════════════════
   PRICE ENGINE — Coinbase spot + mempool.space history
   ═══════════════════════════════════════════════════════ */

const PRICE_CACHE_KEY = "sats-btc-prices";

function loadPriceCache() {
  try {
    const raw = localStorage.getItem(PRICE_CACHE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch { return {}; }
}

function savePriceCache(cache) {
  try { localStorage.setItem(PRICE_CACHE_KEY, JSON.stringify(cache)); } catch {}
}

// Fetch BTC spot price from Coinbase for a single date (no auth required)
async function fetchCoinbaseSpot(dateStr) {
  const url = `https://api.coinbase.com/v2/prices/BTC-USD/spot?date=${dateStr}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Coinbase ${res.status}`);
  const data = await res.json();
  return Math.round(parseFloat(data.data.amount));
}

// Fetch BTC spot prices for multiple dates via Coinbase (batched, 5 at a time)
async function fetchPricesFromCoinbase(dates) {
  const result = {};
  const batches = [];
  for (let i = 0; i < dates.length; i += 5) batches.push(dates.slice(i, i + 5));

  for (const batch of batches) {
    const settled = await Promise.allSettled(
      batch.map(async d => ({ date: d, price: await fetchCoinbaseSpot(d) }))
    );
    settled.forEach(s => {
      if (s.status === "fulfilled") result[s.value.date] = s.value.price;
    });
    if (batches.indexOf(batch) < batches.length - 1) {
      await new Promise(r => setTimeout(r, 300)); // rate limit buffer
    }
  }
  return result;
}

// Fetch full BTC price history from mempool.space (single call, no auth)
async function fetchMempoolHistory() {
  const url = "https://mempool.space/api/v1/historical-price?currency=USD";
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Mempool ${res.status}`);
  const data = await res.json();
  return data.prices || []; // [{ time: unixSec, USD: price }, ...]
}

// Get price for a date from cache, with nearest-date fallback
function priceFromCache(cache, dateStr) {
  if (cache[dateStr]) return cache[dateStr];

  const target = new Date(dateStr).getTime();
  let best = null, bestDist = Infinity;
  for (const [d, p] of Object.entries(cache)) {
    const dist = Math.abs(new Date(d).getTime() - target);
    if (dist < bestDist) { bestDist = dist; best = p; }
  }
  if (best && bestDist < 7 * 86400 * 1000) return best;

  const monthKey = dateStr.slice(0, 7);
  if (FALLBACK_PRICES[monthKey]) return FALLBACK_PRICES[monthKey];

  return 70000;
}

// Get monthly average prices from cache
function monthlyPricesFromCache(cache) {
  const months = {};
  for (const [d, p] of Object.entries(cache)) {
    const m = d.slice(0, 7);
    if (!months[m]) months[m] = { sum: 0, count: 0 };
    months[m].sum += p;
    months[m].count += 1;
  }
  const result = {};
  for (const [m, v] of Object.entries(months)) {
    result[m] = Math.round(v.sum / v.count);
  }
  return result;
}

/* ═══════════════════════════════════════════════════════
   UTILITIES
   ═══════════════════════════════════════════════════════ */

const toSats = (usd, price) => Math.round((usd / price) * 1e8);
const fmtSats = (s) => s >= 1e6 ? (s/1e6).toFixed(2) + "M" : s >= 1e3 ? (s/1e3).toFixed(1) + "k" : s.toLocaleString();
const fmtUsd = (n) => "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function enrichWithPrices(tx, cache) {
  const p = priceFromCache(cache, tx.date);
  return { ...tx, sats: toSats(tx.amount, p), btcPriceUsed: p, wasteful: WASTEFUL.has(tx.category) };
}

/* ═══════════════════════════════════════════════════════
   STYLES
   ═══════════════════════════════════════════════════════ */

const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=DM+Sans:ital,opsz,wght@0,9..40,100..1000;1,9..40,100..1000&display=swap');

  :root {
    --bg: #06080c;
    --surface: #0c1017;
    --surface2: #111820;
    --border: #1a2030;
    --border-h: #252e40;
    --text: #e2e8f0;
    --text2: #94a3b8;
    --text3: #475569;
    --orange: #f7931a;
    --orange2: #fbb03b;
    --red: #ef4444;
    --green: #22c55e;
  }

  .st * { box-sizing: border-box; margin: 0; padding: 0; }
  .st {
    font-family: 'DM Sans', -apple-system, sans-serif;
    background: var(--bg);
    color: var(--text);
    min-height: 100vh;
    -webkit-font-smoothing: antialiased;
  }
  .st .mono { font-family: 'Space Mono', monospace; }

  .st::before {
    content: '';
    position: fixed; inset: 0;
    opacity: 0.018;
    background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
    pointer-events: none; z-index: 0;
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

  .hero-num { animation: heroNum 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.1s both; }
  .fade { animation: fadeUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) both; }
  .glow { animation: glowPulse 5s ease-in-out infinite; }

  .card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 14px;
    transition: border-color 0.2s;
  }
  .card:hover { border-color: var(--border-h); }

  .dz {
    border: 1.5px dashed var(--border);
    border-radius: 14px;
    transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
    cursor: pointer;
  }
  .dz:hover { border-color: var(--text3); background: rgba(255,255,255,0.008); }
  .dz.hot { border-style: solid; animation: dropPulse 1.5s ease-in-out infinite; background: rgba(247,147,26,0.025); }

  .tbl { width: 100%; border-collapse: separate; border-spacing: 0; }
  .tbl th {
    padding: 8px 14px; text-align: left; font-size: 10px; font-weight: 700;
    text-transform: uppercase; letter-spacing: 0.1em; color: var(--text3);
    border-bottom: 1px solid var(--border); position: sticky; top: 0; background: var(--surface);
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
`;

/* ═══════════════════════════════════════════════════════
   TOOLTIP
   ═══════════════════════════════════════════════════════ */

function Tip({ active, payload, label, unit }) {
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

function Badge({ children, color }) {
  return (
    <span style={{
      display: "inline-block", padding: "2px 9px", borderRadius: 6,
      fontSize: 10, fontWeight: 700, letterSpacing: "0.04em",
      background: color + "14", color, border: `1px solid ${color}20`
    }}>{children}</span>
  );
}

/* ═══════════════════════════════════════════════════════
   MAIN
   ═══════════════════════════════════════════════════════ */

export default function SatsTracker() {
  const [rawTxs, setRawTxs] = useState([]);       // raw transactions (no sats yet)
  const [prices, setPrices] = useState(loadPriceCache); // { "YYYY-MM-DD": price }
  const [historyPrices, setHistoryPrices] = useState([]);
  const [pricesLoading, setPricesLoading] = useState(false);
  const [unit, setUnit] = useState("sats");
  const [dragActive, setDragActive] = useState(false);
  const [msg, setMsg] = useState("");
  const [showUp, setShowUp] = useState(false);
  const fileRef = useRef(null);

  // Build monthly history array from a price map
  const buildHistory = useCallback((priceMap) => {
    const months = Object.keys(priceMap).filter(k => k >= "2020-01").sort();
    return months.map((k, i) => {
      const p = priceMap[k];
      const satsPerDollar = Math.round((1 / p) * 1e8);
      const prevP = i > 0 ? priceMap[months[i - 1]] : null;
      const prevSats = prevP ? Math.round((1 / prevP) * 1e8) : null;
      return {
        month: new Date(k + "-15").toLocaleDateString("en-US", { month: "short", year: "2-digit" }),
        key: k, satsPerDollar, btcPrice: Math.round(p),
        cheaper: prevSats !== null ? satsPerDollar < prevSats : null
      };
    });
  }, []);

  // 1) Load fallback immediately so chart renders instantly
  // 2) Check localStorage for a fresher mempool.space cache
  // 3) Try mempool.space in background to upgrade
  useEffect(() => {
    const HISTORY_KEY = "sats-btc-history-v4";

    // Immediate: use embedded fallback prices
    setHistoryPrices(buildHistory(FALLBACK_PRICES));

    // Check localStorage for cached mempool.space data
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.ts && parsed.data?.length > 50) {
          setHistoryPrices(parsed.data);
          // If cache is fresh (< 24hr), skip network fetch
          if (Date.now() - parsed.ts < 86400000) return;
        }
      }
    } catch {}

    // Background: try mempool.space for live data
    (async () => {
      try {
        const prices = await fetchMempoolHistory();

        // Aggregate daily prices to monthly averages
        const months = {};
        prices.forEach(({ time, USD }) => {
          if (!USD || USD <= 0) return;
          const d = new Date(time * 1000);
          const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
          if (!months[k]) months[k] = { sum: 0, count: 0 };
          months[k].sum += USD;
          months[k].count += 1;
        });
        const avgMap = {};
        for (const [k, v] of Object.entries(months)) avgMap[k] = v.sum / v.count;

        const history = buildHistory(avgMap);
        if (history.length > 50) {
          setHistoryPrices(history);
          localStorage.setItem(HISTORY_KEY, JSON.stringify({ ts: Date.now(), data: history }));
        }
      } catch (e) {
        console.warn("Mempool.space history fetch failed, using fallback:", e);
      }
    })();
  }, [buildHistory]);

  // Fetch prices from Coinbase for any dates not in cache
  const fetchMissingPrices = useCallback(async (dates) => {
    if (!dates.length) return;
    const cached = loadPriceCache();
    const missing = dates.filter(d => !cached[d]);
    if (!missing.length) { setPrices(cached); return; }

    setPricesLoading(true);
    setMsg(`Fetching BTC prices from Coinbase (${missing.length} dates)...`);
    try {
      const fetched = await fetchPricesFromCoinbase(missing);
      const merged = { ...cached, ...fetched };
      savePriceCache(merged);
      setPrices(merged);
      const count = Object.keys(fetched).length;
      setMsg(count ? `Fetched ${count} prices from Coinbase` : "Using cached prices");
    } catch (e) {
      console.warn("Coinbase fetch failed, using fallback prices:", e);
      setMsg("Using cached/fallback prices (Coinbase unavailable)");
      setPrices(cached);
    }
    setPricesLoading(false);
    setTimeout(() => setMsg(""), 4000);
  }, []);

  // Load saved transactions
  useEffect(() => {
    let txData;
    try {
      const s = localStorage.getItem("sats-v3");
      if (s) { const p = JSON.parse(s); if (p.length) { txData = p; } }
    } catch {}
    if (!txData) txData = SAMPLE;
    setRawTxs(txData);
    const dates = [...new Set(txData.map(t => t.date))];
    fetchMissingPrices(dates);
  }, [fetchMissingPrices]);

  // Save raw transactions (without computed fields)
  useEffect(() => {
    if (rawTxs.length && rawTxs !== SAMPLE) {
      const clean = rawTxs.map(({ sats, wasteful, btcPriceUsed, ...r }) => r);
      localStorage.setItem("sats-v3", JSON.stringify(clean));
    }
  }, [rawTxs]);

  // Enriched transactions (with sats computed from price cache)
  const txs = useMemo(() =>
    rawTxs.map(tx => enrichWithPrices(tx, prices))
  , [rawTxs, prices]);

  const totalUsd = useMemo(() => txs.reduce((s, t) => s + t.amount, 0), [txs]);
  const totalSats = useMemo(() => txs.reduce((s, t) => s + t.sats, 0), [txs]);
  const wastedUsd = useMemo(() => txs.filter(t => t.wasteful).reduce((s, t) => s + t.amount, 0), [txs]);
  const wastedSats = useMemo(() => txs.filter(t => t.wasteful).reduce((s, t) => s + t.sats, 0), [txs]);

  // Monthly prices from cache (for purchasing power chart)
  const monthlyPrices = useMemo(() => monthlyPricesFromCache(prices), [prices]);

  const monthly = useMemo(() => {
    const g = {};
    txs.forEach(t => {
      const k = t.date.slice(0, 7);
      if (!g[k]) g[k] = { usd: 0, sats: 0, waste: 0, wasteSats: 0, count: 0, key: k };
      g[k].usd += t.amount; g[k].sats += t.sats; g[k].count += 1;
      if (t.wasteful) { g[k].waste += t.amount; g[k].wasteSats += t.sats; }
    });
    const sorted = Object.entries(g).sort(([a],[b]) => a.localeCompare(b));
    return sorted.map(([k, v], i) => {
      const mp = monthlyPrices[k] || FALLBACK_PRICES[k] || 70000;
      const satsPerDollar = Math.round(toSats(1, mp));
      const prevKey = i > 0 ? sorted[i-1][0] : null;
      const prevMp = prevKey ? (monthlyPrices[prevKey] || FALLBACK_PRICES[prevKey] || 70000) : null;
      const prev = prevMp ? Math.round(toSats(1, prevMp)) : null;
      const cheaper = prev !== null ? satsPerDollar < prev : null;
      return {
        month: new Date(k + "-15").toLocaleDateString("en-US", { month: "short", year: "2-digit" }),
        satsPerDollar,
        cheaper,
        ...v
      };
    });
  }, [txs, monthlyPrices]);

  // Purchasing power: use history data (2020 → now)
  const purchasingPower = historyPrices;

  // Deflation stat: first month vs latest
  const deflation = useMemo(() => {
    if (historyPrices.length < 2) return null;
    const first = historyPrices[0];
    const last = historyPrices[historyPrices.length - 1];
    const pctChange = ((last.satsPerDollar - first.satsPerDollar) / first.satsPerDollar * 100);
    return {
      pct: Math.abs(pctChange).toFixed(1),
      cheaper: pctChange < 0,
      firstMonth: first.month,
      lastMonth: last.month,
      firstSats: first.satsPerDollar,
      lastSats: last.satsPerDollar,
      firstYear: first.key?.slice(0, 4),
      lastYear: last.key?.slice(0, 4)
    };
  }, [historyPrices]);

  const categories = useMemo(() => {
    const g = {};
    txs.forEach(t => {
      if (!g[t.category]) g[t.category] = { usd: 0, sats: 0, count: 0 };
      g[t.category].usd += t.amount; g[t.category].sats += t.sats; g[t.category].count += 1;
    });
    return Object.entries(g).map(([cat, v]) => ({ cat, ...v })).sort((a, b) => b.usd - a.usd);
  }, [txs]);

  const handleFile = useCallback((file) => {
    if (!file) return;
    Papa.parse(file, {
      header: true, skipEmptyLines: true,
      complete: (res) => {
        const n = res.data.map(r => {
          const date = (r.date || r.Date || "").trim();
          const vendor = (r.vendor || r.Vendor || "").trim();
          const description = (r.description || r.Description || r.item || "").trim();
          const amount = parseFloat(r.amount || r.Amount || 0);
          const category = (r.category || r.Category || "Uncategorized").trim();
          if (!date || isNaN(amount)) return null;
          return { date, vendor, description, amount, category };
        }).filter(Boolean);
        if (!n.length) { setMsg("No valid rows"); return; }
        setRawTxs(prev => [...prev, ...n]);
        // Fetch prices for new dates
        const newDates = [...new Set(n.map(t => t.date))];
        fetchMissingPrices(newDates);
        setMsg(`${n.length} transactions imported`);
        setTimeout(() => setMsg(""), 4000);
      }
    });
  }, [fetchMissingPrices]);

  const onDrop = useCallback(e => { e.preventDefault(); setDragActive(false); handleFile(e.dataTransfer.files[0]); }, [handleFile]);
  const maxCatVal = categories.length ? (unit === "sats" ? categories[0].sats : categories[0].usd) : 1;
  const topCat = categories[0];

  return (
    <div className="st" style={{ position: "relative", zIndex: 1 }}>
      <style>{CSS}</style>

      <div style={{ maxWidth: 920, margin: "0 auto", padding: "0 20px" }}>

        {/* ── HEADER ── */}
        <header style={{ padding: "18px 0", display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid var(--border)" }}>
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
          <button onClick={() => setShowUp(!showUp)} style={{
            padding: "6px 14px", borderRadius: 8, border: "1px solid var(--border)",
            background: showUp ? "rgba(247,147,26,0.08)" : "transparent",
            color: showUp ? "var(--orange)" : "var(--text3)",
            fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "'DM Sans', sans-serif",
            transition: "all 0.2s"
          }}>
            {showUp ? "✕ Close" : "⬆ Upload CSV"}
          </button>
        </header>

        {/* ── UPLOAD ── */}
        {showUp && (
          <div className="fade" style={{ padding: "18px 0 8px" }}>
            <div
              className={`dz ${dragActive ? "hot" : ""}`}
              style={{ padding: "32px 20px", textAlign: "center" }}
              onDragOver={e => { e.preventDefault(); setDragActive(true); }}
              onDragLeave={() => setDragActive(false)}
              onDrop={onDrop}
              onClick={() => fileRef.current?.click()}
            >
              <input ref={fileRef} type="file" accept=".csv" style={{ display: "none" }} onChange={e => handleFile(e.target.files[0])} />
              <div style={{ fontSize: 24, marginBottom: 6, opacity: 0.2 }}>{dragActive ? "↓" : "⬆"}</div>
              <div style={{ fontSize: 14, fontWeight: 600, color: dragActive ? "var(--orange)" : "var(--text)" }}>
                {dragActive ? "Drop it" : "Drag CSV or click to browse"}
              </div>
              <div className="mono" style={{ fontSize: 10, color: "var(--text3)", marginTop: 4 }}>date, vendor, description, amount, category</div>
            </div>
            {msg && (
              <div className="fade" style={{ marginTop: 8, padding: "8px 14px", borderRadius: 8, background: "rgba(34,197,94,0.05)", border: "1px solid rgba(34,197,94,0.12)", fontSize: 12, color: "var(--green)" }}>
                ✓ {msg}
              </div>
            )}
            <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
              <button onClick={() => { setRawTxs([...SAMPLE]); localStorage.removeItem("sats-v3"); fetchMissingPrices([...new Set(SAMPLE.map(t => t.date))]); setMsg("Reset"); setTimeout(() => setMsg(""), 2000); }} style={{
                padding: "5px 12px", borderRadius: 7, border: "1px solid var(--border)", background: "transparent", color: "var(--text3)", fontSize: 11, cursor: "pointer", fontFamily: "'DM Sans', sans-serif"
              }}>Reset Sample</button>
              <button onClick={() => { setRawTxs([]); localStorage.removeItem("sats-v3"); }} style={{
                padding: "5px 12px", borderRadius: 7, border: "1px solid rgba(239,68,68,0.2)", background: "transparent", color: "var(--red)", fontSize: 11, cursor: "pointer", fontFamily: "'DM Sans', sans-serif"
              }}>Clear All</button>
            </div>
          </div>
        )}

        {/* ── HERO ── */}
        <section style={{ padding: "56px 0 44px", textAlign: "center" }}>
          <div className="fade" style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.18em", color: "var(--text3)", marginBottom: 18 }}>
            Total sats burned
          </div>
          <div className="mono hero-num glow" style={{
            fontSize: "clamp(44px, 9vw, 78px)", fontWeight: 700, color: "var(--orange)",
            lineHeight: 1, marginBottom: 12, letterSpacing: "-0.03em"
          }}>
            {totalSats.toLocaleString()}
          </div>
          <div className="fade" style={{ fontSize: 13, color: "var(--text3)", marginBottom: 32, animationDelay: "0.3s", display: "flex", justifyContent: "center", gap: 6, flexWrap: "wrap" }}>
            <span className="mono" style={{ color: "var(--text2)" }}>{(totalSats / 1e8).toFixed(6)} BTC</span>
            <span style={{ opacity: 0.25 }}>·</span>
            <span className="mono" style={{ color: "var(--text2)" }}>{fmtUsd(totalUsd)}</span>
            <span style={{ opacity: 0.25 }}>·</span>
            <span>{txs.length} transactions</span>
          </div>

          {/* Pills */}
          <div style={{ display: "flex", justifyContent: "center", gap: 10, flexWrap: "wrap" }}>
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
                  {fmtSats(txs.length ? Math.round(totalSats / txs.length) : 0)} <span style={{ fontSize: 10, fontWeight: 400, color: "var(--text3)" }}>sats</span>
                </div>
              </div>
            </div>
            {topCat && (
              <div className="card fade" style={{ padding: "11px 18px", display: "flex", alignItems: "center", gap: 10, animationDelay: "0.35s" }}>
                <div style={{ width: 7, height: 7, borderRadius: "50%", background: catColor(topCat.cat) }} />
                <div style={{ textAlign: "left" }}>
                  <div style={{ fontSize: 9, color: "var(--text3)", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em" }}>Biggest leak</div>
                  <div style={{ fontSize: 14, fontWeight: 700 }}>
                    {topCat.cat} <span className="mono" style={{ fontSize: 11, fontWeight: 500, color: "var(--text3)" }}>{(topCat.usd / totalUsd * 100).toFixed(0)}%</span>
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

        {/* ── PURCHASING POWER ── */}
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
                ? `Since ${deflation.firstMonth}, $1 costs ${deflation.pct}% more sats. Bitcoin's purchasing power dropped over this window.`
                : historyPrices.length === 0 ? "Loading price history..." : ""}
          </div>
          <div style={{ fontSize: 10, color: "var(--text3)", marginBottom: 8, textAlign: "right" }}>Jan 2020 → present</div>
          <div>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={purchasingPower} margin={{ top: 5, right: 16, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="ppGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f7931a" stopOpacity={0.15} />
                    <stop offset="100%" stopColor="#f7931a" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fill: "#475569", fontSize: 9, fontFamily: "'Space Mono', monospace" }}
                  axisLine={false} tickLine={false}
                  interval={purchasingPower.length > 48 ? 3 : purchasingPower.length > 24 ? 2 : 0}
                  angle={-45} textAnchor="end" height={40}
                />
                <YAxis
                  tick={{ fill: "#475569", fontSize: 10, fontFamily: "'Space Mono', monospace" }}
                  axisLine={false} tickLine={false}
                  tickFormatter={v => fmtSats(v)} width={55}
                  scale="log" domain={['auto', 'auto']}
                />
                <Tooltip content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null;
                  const d = payload[0]?.payload;
                  return (
                    <div style={{ background: "var(--surface2)", border: "1px solid var(--border-h)", borderRadius: 10, padding: "10px 14px", boxShadow: "0 14px 44px rgba(0,0,0,0.65)" }}>
                      <div style={{ fontSize: 11, color: "var(--text3)", marginBottom: 4, fontWeight: 600 }}>{label}</div>
                      <div className="mono" style={{ fontSize: 14, color: "var(--orange)", fontWeight: 700 }}>{d?.satsPerDollar?.toLocaleString()} sats / $1</div>
                      <div className="mono" style={{ fontSize: 11, color: "var(--text3)", marginTop: 2 }}>BTC @ {fmtUsd(d?.btcPrice || 0)}</div>
                      {d?.cheaper !== null && (
                        <div style={{ fontSize: 11, color: d?.cheaper ? "var(--green)" : "var(--red)", marginTop: 3, fontWeight: 600 }}>
                          {d?.cheaper ? "↓ Cheaper than prior month" : "↑ More expensive than prior month"}
                        </div>
                      )}
                    </div>
                  );
                }} />
                <Area
                  type="monotone" dataKey="satsPerDollar"
                  stroke="#f7931a" strokeWidth={2} fill="url(#ppGrad)" name="Sats per $1"
                  dot={false} activeDot={{ r: 4, fill: "#f7931a", stroke: "var(--surface)", strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div style={{ display: "flex", gap: 16, justifyContent: "center", marginTop: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 10, color: "var(--text3)" }}>
              <span style={{ color: "var(--text2)", fontWeight: 600 }}>↓ Line falling</span> = life getting cheaper
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 10, color: "var(--text3)" }}>
              <span style={{ color: "var(--text2)", fontWeight: 600 }}>↑ Line rising</span> = life getting pricier
            </div>
          </div>
        </section>

        {/* ── MONTHLY ── */}
        <section className="card fade" style={{ padding: "22px 18px", marginBottom: 18, animationDelay: "0.4s" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <span style={{ fontSize: 14, fontWeight: 700, letterSpacing: "-0.02em" }}>Monthly</span>
            <div className="toggle">
              <button className={unit === "sats" ? "on" : ""} onClick={() => setUnit("sats")}>Sats</button>
              <button className={unit === "usd" ? "on" : ""} onClick={() => setUnit("usd")}>USD</button>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={210}>
            <BarChart data={monthly} barGap={2}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: "#475569", fontSize: 11, fontFamily: "'Space Mono', monospace" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#475569", fontSize: 10, fontFamily: "'Space Mono', monospace" }} axisLine={false} tickLine={false}
                tickFormatter={v => unit === "sats" ? fmtSats(v) : "$" + (v >= 1000 ? (v/1000).toFixed(0) + "k" : v)} width={60} />
              <Tooltip content={<Tip unit={unit} />} cursor={{ fill: "rgba(247,147,26,0.03)" }} />
              <Bar dataKey={unit === "sats" ? "sats" : "usd"} radius={[5, 5, 0, 0]} name="Spent" barSize={28}>
                {monthly.map((m, i) => (
                  <Cell key={i} fill={unit === "sats" ? (m.cheaper === true ? "#22c55e" : m.cheaper === false ? "#ef4444" : "var(--orange)") : "var(--orange)"} fillOpacity={0.85} />
                ))}
              </Bar>
              <Bar dataKey={unit === "sats" ? "wasteSats" : "waste"} radius={[5, 5, 0, 0]} name="Wasteful" fill="var(--red)" fillOpacity={0.45} barSize={28} />
            </BarChart>
          </ResponsiveContainer>
          {unit === "sats" && (
            <div style={{ display: "flex", gap: 14, justifyContent: "center", marginTop: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 10, color: "var(--text3)" }}>
                <div style={{ width: 10, height: 6, borderRadius: 2, background: "#22c55e" }} /> $1 cost fewer sats
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 10, color: "var(--text3)" }}>
                <div style={{ width: 10, height: 6, borderRadius: 2, background: "#ef4444" }} /> $1 cost more sats
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 10, color: "var(--text3)" }}>
                <div style={{ width: 10, height: 6, borderRadius: 2, background: "var(--orange)" }} /> First month
              </div>
            </div>
          )}
        </section>

        {/* ── CATEGORIES ── */}
        <section className="card fade" style={{ padding: "22px 18px", marginBottom: 18, animationDelay: "0.5s" }}>
          <span style={{ fontSize: 14, fontWeight: 700, letterSpacing: "-0.02em" }}>Where it goes</span>
          <div style={{ marginTop: 16, display: "flex", flexDirection: "column", gap: 10 }}>
            {categories.map((c, i) => {
              const val = unit === "sats" ? c.sats : c.usd;
              const pct = maxCatVal ? val / maxCatVal : 0;
              const isW = WASTEFUL.has(c.cat);
              return (
                <div key={c.cat} className="fade" style={{ animationDelay: `${0.55 + i * 0.035}s` }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <div style={{ width: 7, height: 7, borderRadius: 2, background: catColor(c.cat), flexShrink: 0 }} />
                      <span style={{ fontSize: 13, fontWeight: 600 }}>{c.cat}</span>
                      {isW && <span style={{ fontSize: 8.5, fontWeight: 800, color: "var(--red)", textTransform: "uppercase", letterSpacing: "0.12em" }}>wasteful</span>}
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

        {/* ── TRANSACTIONS ── */}
        <section className="card fade" style={{ padding: "22px 0", marginBottom: 40, animationDelay: "0.6s" }}>
          <div style={{ padding: "0 18px 12px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 14, fontWeight: 700, letterSpacing: "-0.02em" }}>All transactions</span>
            <span style={{ fontSize: 11, color: "var(--text3)" }}>{txs.length}</span>
          </div>
          <div style={{ overflowX: "auto", maxHeight: 520 }}>
            <table className="tbl">
              <thead><tr>
                <th style={{paddingLeft:18}}>Date</th>
                <th>Vendor</th>
                <th>Description</th>
                <th>Category</th>
                <th style={{textAlign:"right"}}>USD</th>
                <th style={{textAlign:"right"}}>BTC Price</th>
                <th style={{textAlign:"right", paddingRight:18}}>Sats</th>
              </tr></thead>
              <tbody>
                {txs.slice().sort((a, b) => b.date.localeCompare(a.date)).map((t, i) => (
                  <tr key={i} style={{ animation: `lineReveal 0.3s ease ${0.65 + i * 0.015}s both` }}>
                    <td className="mono" style={{ fontSize: 11, color: "var(--text3)", paddingLeft: 18, whiteSpace: "nowrap" }}>{t.date}</td>
                    <td style={{ fontWeight: 600, color: "var(--text)", whiteSpace: "nowrap" }}>{t.vendor}</td>
                    <td style={{ maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.description}</td>
                    <td><Badge color={t.wasteful ? "var(--red)" : catColor(t.category)}>{t.wasteful ? "⚑ " : ""}{t.category}</Badge></td>
                    <td className="mono" style={{ textAlign: "right", fontWeight: 600, color: "var(--text)", fontSize: 12.5 }}>{fmtUsd(t.amount)}</td>
                    <td className="mono" style={{ textAlign: "right", fontSize: 11, color: "var(--text3)" }}>${t.btcPriceUsed?.toLocaleString()}</td>
                    <td className="mono" style={{ textAlign: "right", paddingRight: 18, color: "var(--orange)", fontWeight: 700, fontSize: 12.5 }}>{fmtSats(t.sats)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* ── FOOTER ── */}
        <footer style={{ textAlign: "center", padding: "20px 0 36px", fontSize: 12, color: "var(--text3)", letterSpacing: "0.02em" }}>
          Every dollar is sats you didn't stack.
          <div style={{ marginTop: 4, fontSize: 10, opacity: 0.5 }}>
            BTC prices from <a href="https://www.coinbase.com/" target="_blank" rel="noopener" style={{ color: "var(--text3)", textDecoration: "underline" }}>Coinbase</a> · History via <a href="https://mempool.space/" target="_blank" rel="noopener" style={{ color: "var(--text3)", textDecoration: "underline" }}>mempool.space</a>
            {pricesLoading && " · fetching..."}
            {!pricesLoading && Object.keys(prices).length > 0 && ` · ${Object.keys(prices).length} daily prices cached`}
          </div>
        </footer>

      </div>
    </div>
  );
}
