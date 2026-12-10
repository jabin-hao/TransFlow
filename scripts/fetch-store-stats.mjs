import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const STATS_DIR = path.join(ROOT_DIR, 'stats');
const STORE_STATS_PATH = path.join(STATS_DIR, 'store-stats.json');

const REQUEST_TIMEOUT_MS = 12000;

const STORES = {
  chrome: {
    id: 'acpaanppcbiahihaijlomhmjegfahbnn',
    url: 'https://chromewebstore.google.com/detail/transflow-multi-engine-we/acpaanppcbiahihaijlomhmjegfahbnn',
  },
  edge: {
    id: 'ipankmalhplljfamhajnppdplhjkapbh',
    url: 'https://microsoftedge.microsoft.com/addons/detail/ipankmalhplljfamhajnppdplhjkapbh',
  },
  firefox: {
    slug: 'transflow',
    url: 'https://addons.mozilla.org/firefox/addon/transflow/',
  },
};

function parseValidCount(value) {
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? Math.round(num) : null;
}

function parseShieldsCount(raw) {
  if (typeof raw !== 'string') {
    return null;
  }
  const text = raw.trim().toLowerCase().replace(/,/g, '').replace(/\+$/, '');
  if (!text || text === 'not found' || text === 'invalid' || text === 'inaccessible') {
    return null;
  }
  const match = /^(\d+(?:\.\d+)?)([km]?)$/.exec(text);
  if (!match) {
    return null;
  }
  const base = Number(match[1]);
  const suffix = match[2];
  const multiplier = suffix === 'm' ? 1_000_000 : suffix === 'k' ? 1_000 : 1;
  return parseValidCount(base * multiplier);
}

function formatBadgeCount(value) {
  return typeof value === 'number' ? value.toLocaleString('en-US') : '—';
}

async function readPreviousStats() {
  try {
    const raw = await fs.readFile(STORE_STATS_PATH, 'utf8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function fetchEdgeUsers() {
  try {
    const res = await fetch(
      `https://microsoftedge.microsoft.com/addons/getproductdetailsbycrxid/${STORES.edge.id}`,
      {
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        headers: { Accept: 'application/json' },
      }
    );
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = await res.json();
    return parseValidCount(data?.activeInstallCount);
  } catch (error) {
    console.warn(`[stats] Edge fetch failed: ${error?.message || error}`);
    return null;
  }
}

async function fetchFirefoxUsers() {
  try {
    const res = await fetch(
      `https://addons.mozilla.org/api/v5/addons/addon/${STORES.firefox.slug}/`,
      {
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        headers: { Accept: 'application/json' },
      }
    );
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = await res.json();
    return parseValidCount(data?.average_daily_users);
  } catch (error) {
    console.warn(`[stats] Firefox fetch failed: ${error?.message || error}`);
    return null;
  }
}

async function fetchChromeUsers() {
  try {
    const res = await fetch(`${STORES.chrome.url}?hl=en`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });
    if (res.ok) {
      const html = await res.text();
      const spanMatch = />([0-9][0-9,]*)\+?<\/span>\s*<span[^>]*>\s*users?\s*<\/span>/i.exec(html);
      const plainMatch = /([0-9][0-9,]*)\+?\s+users?\b/i.exec(html);
      const rawCount = spanMatch?.[1] || plainMatch?.[1];
      if (rawCount) {
        const parsed = parseValidCount(rawCount.replace(/,/g, ''));
        if (parsed !== null) {
          return parsed;
        }
      }
    }
  } catch (error) {
    console.warn(`[stats] Chrome HTML fetch failed: ${error?.message || error}`);
  }

  try {
    const res = await fetch(
      `https://img.shields.io/chrome-web-store/users/${STORES.chrome.id}.json`,
      {
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        headers: { Accept: 'application/json' },
      }
    );
    if (res.ok) {
      const data = await res.json();
      return parseShieldsCount(data?.message);
    }
  } catch (error) {
    console.warn(`[stats] Chrome Shields fallback failed: ${error?.message || error}`);
  }

  return null;
}

async function writeJson(filePath, payload) {
  await fs.writeFile(filePath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
}

async function main() {
  const previous = await readPreviousStats();
  const [freshChrome, freshEdge, freshFirefox] = await Promise.all([
    fetchChromeUsers(),
    fetchEdgeUsers(),
    fetchFirefoxUsers(),
  ]);

  const chromeUsers = freshChrome ?? parseValidCount(previous?.stores?.chrome?.users);
  const edgeUsers = freshEdge ?? parseValidCount(previous?.stores?.edge?.users);
  const firefoxUsers = freshFirefox ?? parseValidCount(previous?.stores?.firefox?.users);

  const totalUsers = [chromeUsers, edgeUsers, firefoxUsers].reduce(
    (sum, value) => sum + (typeof value === 'number' ? value : 0),
    0
  );

  const statsPayload = {
    updatedAt: new Date().toISOString(),
    totalUsers,
    stores: {
      chrome: {
        users: chromeUsers,
        url: STORES.chrome.url,
      },
      edge: {
        users: edgeUsers,
        url: STORES.edge.url,
      },
      firefox: {
        users: firefoxUsers,
        url: STORES.firefox.url,
      },
    },
  };

  await fs.mkdir(STATS_DIR, { recursive: true });
  await Promise.all([
    writeJson(STORE_STATS_PATH, statsPayload),
    writeJson(path.join(STATS_DIR, 'badge-total.json'), {
      schemaVersion: 1,
      label: 'Total Users',
      message: formatBadgeCount(totalUsers),
      color: '1D6FE8',
    }),
    writeJson(path.join(STATS_DIR, 'badge-chrome.json'), {
      schemaVersion: 1,
      label: 'Chrome Users',
      message: formatBadgeCount(chromeUsers),
      color: '4285F4',
    }),
    writeJson(path.join(STATS_DIR, 'badge-edge.json'), {
      schemaVersion: 1,
      label: 'Edge Users',
      message: formatBadgeCount(edgeUsers),
      color: '0078D7',
    }),
    writeJson(path.join(STATS_DIR, 'badge-firefox.json'), {
      schemaVersion: 1,
      label: 'Firefox Users',
      message: formatBadgeCount(firefoxUsers),
      color: 'FF7139',
    }),
  ]);

  console.log(
    `[stats] Updated store stats: total=${totalUsers}, chrome=${chromeUsers ?? 'null'}, edge=${edgeUsers ?? 'null'}, firefox=${firefoxUsers ?? 'null'}`
  );
}

await main();
