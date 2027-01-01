import express from 'express';
import dns from 'node:dns/promises';
import net from 'node:net';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

function isPrivateOrBlockedIp(ip: string): boolean {
  const family = net.isIP(ip);
  if (family === 4) {
    const parts = ip.split('.').map(Number);
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true; // link-local / cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a >= 224) return true; // multicast / reserved
    if (a === 100 && b >= 64 && b <= 127) return true; // carrier-grade NAT
    return false;
  }
  if (family === 6) {
    const lower = ip.toLowerCase();
    if (lower === '::' || lower === '::1') return true;
    if (lower.startsWith('fc') || lower.startsWith('fd')) return true; // unique local
    if (lower.startsWith('fe80:')) return true; // link-local
    if (lower.startsWith('ff')) return true; // multicast
    if (lower.startsWith('::ffff:')) {
      const mapped = lower.slice(7);
      return isPrivateOrBlockedIp(mapped);
    }
    return false;
  }
  return true;
}

async function assertPublicHttpUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('Invalid URL format.');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http:// and https:// URLs are allowed.');
  }
  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!hostname || hostname === 'localhost' || hostname.endsWith('.local') || hostname.endsWith('.internal')) {
    throw new Error('Local or internal hostnames are not permitted.');
  }
  if (net.isIP(hostname)) {
    if (isPrivateOrBlockedIp(hostname)) {
      throw new Error('Private or reserved IP addresses are not permitted.');
    }
    return parsed;
  }
  const records = await dns.lookup(hostname, { all: true });
  if (!records || records.length === 0) {
    throw new Error('Domain could not be resolved.');
  }
  for (const rec of records) {
    if (isPrivateOrBlockedIp(rec.address)) {
      throw new Error('Domain resolves to a private or reserved address.');
    }
  }
  return parsed;
}

async function safeFetchText(rawUrl: string, maxBytes = 512 * 1024, timeoutMs = 6000): Promise<{
  status: number;
  ok: boolean;
  finalUrl: string;
  body: string;
}> {
  let currentUrl = await assertPublicHttpUrl(rawUrl);

  for (let hop = 0; hop <= 2; hop++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(currentUrl.href, {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': 'SiteAdsStudio-SEOCheck/1.0',
          Accept: 'text/html,application/xml,text/plain;q=0.9,*/*;q=0.5',
        },
      });

      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get('location');
        if (!loc || hop === 2) {
          return { status: res.status, ok: false, finalUrl: currentUrl.href, body: '' };
        }
        const nextUrl = new URL(loc, currentUrl.href);
        currentUrl = await assertPublicHttpUrl(nextUrl.href);
        continue;
      }

      const reader = res.body?.getReader();
      let received = 0;
      const chunks: Uint8Array[] = [];
      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done || !value) break;
          received += value.byteLength;
          if (received > maxBytes) {
            chunks.push(value.subarray(0, value.byteLength - (received - maxBytes)));
            await reader.cancel();
            break;
          }
          chunks.push(value);
        }
      }
      const decoder = new TextDecoder('utf-8', { fatal: false });
      const body = decoder.decode(Buffer.concat(chunks));
      return { status: res.status, ok: res.ok, finalUrl: currentUrl.href, body };
    } finally {
      clearTimeout(timer);
    }
  }

  return { status: 0, ok: false, finalUrl: currentUrl.href, body: '' };
}

function decodeBasicEntities(input: string): string {
  return input
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .trim();
}

function extractMetaContent(html: string, attrName: 'name' | 'property', attrValue: string): string {
  const esc = attrValue.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re1 = new RegExp(`<meta[^>]*${attrName}=["']${esc}["'][^>]*content=["']([^"']*)["'][^>]*>`, 'i');
  const re2 = new RegExp(`<meta[^>]*content=["']([^"']*)["'][^>]*${attrName}=["']${esc}["'][^>]*>`, 'i');
  const m = html.match(re1) || html.match(re2);
  return m ? decodeBasicEntities(m[1]) : '';
}

function extractHtmlSeo(html: string) {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? decodeBasicEntities(titleMatch[1].replace(/\s+/g, ' ')) : '';
  const description = extractMetaContent(html, 'name', 'description');
  const robots = extractMetaContent(html, 'name', 'robots');
  const ogTitle = extractMetaContent(html, 'property', 'og:title');
  const ogDescription = extractMetaContent(html, 'property', 'og:description');
  const canonicalMatch =
    html.match(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']*)["'][^>]*>/i) ||
    html.match(/<link[^>]*href=["']([^"']*)["'][^>]*rel=["']canonical["'][^>]*>/i);
  const canonical = canonicalMatch ? canonicalMatch[1].trim() : '';
  const hasJsonLd = /<script[^>]*type=["']application\/ld\+json["'][^>]*>/i.test(html);
  const blocksIndexing = /noindex/i.test(robots);

  return {
    title,
    description,
    robots,
    canonical,
    ogTitle,
    ogDescription,
    hasJsonLd,
    blocksIndexing,
  };
}

const app = express();
app.use(express.json({ limit: '64kb' }));

// Real SEO & crawlability checker for any public website URL
app.post('/api/seo-check', async (req, res) => {
  const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
  if (!rawUrl) {
    res.status(400).json({ error: 'Please provide a website URL.' });
    return;
  }

  const normalizedInput = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
  let target: URL;
  try {
    target = await assertPublicHttpUrl(normalizedInput);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid website URL.' });
    return;
  }

  try {
    const origin = `${target.protocol}//${target.host}`;
    const [pageRes, robotsRes, sitemapRes] = await Promise.allSettled([
      safeFetchText(target.href),
      safeFetchText(`${origin}/robots.txt`, 64 * 1024, 5000),
      safeFetchText(`${origin}/sitemap.xml`, 256 * 1024, 5000),
    ]);

    const page =
      pageRes.status === 'fulfilled'
        ? pageRes.value
        : { status: 0, ok: false, finalUrl: target.href, body: '' };
    const robots =
      robotsRes.status === 'fulfilled'
        ? robotsRes.value
        : { status: 0, ok: false, finalUrl: `${origin}/robots.txt`, body: '' };
    const sitemap =
      sitemapRes.status === 'fulfilled'
        ? sitemapRes.value
        : { status: 0, ok: false, finalUrl: `${origin}/sitemap.xml`, body: '' };

    const seo = page.body ? extractHtmlSeo(page.body) : null;
    const robotsBlocksAll =
      robots.ok && /user-agent\s*:\s*\*[\s\S]*?disallow\s*:\s*\/\s*($|\n)/i.test(robots.body);
    const sitemapUrlCount = sitemap.ok
      ? (sitemap.body.match(/<loc>/gi) || []).length
      : 0;

    res.json({
      checkedAt: new Date().toISOString(),
      requestedUrl: target.href,
      finalUrl: page.finalUrl,
      pageStatus: page.status,
      pageOk: page.ok,
      seo,
      robotsTxt: {
        status: robots.status,
        found: robots.ok && robots.body.trim().length > 0,
        blocksAll: robotsBlocksAll,
      },
      sitemapXml: {
        status: sitemap.status,
        found: sitemap.ok && /<urlset|<sitemapindex/i.test(sitemap.body),
        urlCount: sitemapUrlCount,
      },
      error: pageRes.status === 'rejected' ? 'Could not reach this website.' : null,
    });
  } catch {
    res.status(502).json({ error: 'Failed to inspect the website.' });
  }
});

// Real IndexNow submission to Bing, Yandex, Seznam, Naver, and Yep
app.post('/api/indexnow', async (req, res) => {
  const hostRaw = typeof req.body?.host === 'string' ? req.body.host.trim().toLowerCase() : '';
  const key = typeof req.body?.key === 'string' ? req.body.key.trim() : '';
  const rawList = Array.isArray(req.body?.urlList) ? req.body.urlList : [];

  if (!hostRaw || !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(hostRaw)) {
    res.status(400).json({ error: 'Provide a valid public domain host (e.g. example.com).' });
    return;
  }

  if (!/^[a-zA-Z0-9-]{8,128}$/.test(key)) {
    res.status(400).json({ error: 'IndexNow key must be 8–128 alphanumeric characters or hyphens.' });
    return;
  }

  try {
    await assertPublicHttpUrl(`https://${hostRaw}/`);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Host is not a valid public domain.' });
    return;
  }

  const cleanUrls: string[] = [];
  for (const item of rawList.slice(0, 20)) {
    if (typeof item !== 'string') continue;
    try {
      const parsed = new URL(item.trim());
      if (
        (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
        parsed.hostname.toLowerCase() === hostRaw
      ) {
        cleanUrls.push(parsed.href);
      }
    } catch {
      // Skip invalid URL entries
    }
  }

  if (cleanUrls.length === 0) {
    res.status(400).json({ error: `At least one valid URL matching ${hostRaw} is required.` });
    return;
  }

  const payload = {
    host: hostRaw,
    key,
    keyLocation: `https://${hostRaw}/${key}.txt`,
    urlList: cleanUrls,
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const upstream = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const responseText = (await upstream.text()).slice(0, 400);
    let summary = 'Submission sent to IndexNow.';
    if (upstream.status === 200) {
      summary = 'Accepted by IndexNow — URLs queued for Bing, Yandex, DuckDuckGo partners, Seznam, and Naver.';
    } else if (upstream.status === 202) {
      summary = 'Received by IndexNow (202 Accepted) — verification of your key file is pending.';
    } else if (upstream.status === 403) {
      summary = `Key verification failed (403). Upload ${key}.txt to https://${hostRaw}/${key}.txt and try again.`;
    } else if (upstream.status === 422) {
      summary = 'URLs did not match the host or key format (422).';
    } else if (upstream.status === 429) {
      summary = 'Rate limited by IndexNow (429). Wait before retrying.';
    }

    res.json({
      ok: upstream.status === 200 || upstream.status === 202,
      status: upstream.status,
      submittedCount: cleanUrls.length,
      keyLocation: payload.keyLocation,
      summary,
      details: responseText || undefined,
    });
  } catch (err) {
    res.status(502).json({
      ok: false,
      status: 0,
      error: err instanceof Error && err.name === 'AbortError'
        ? 'IndexNow request timed out.'
        : 'Could not reach api.indexnow.org from this server.',
    });
  } finally {
    clearTimeout(timer);
  }
});

async function start() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

void start();
