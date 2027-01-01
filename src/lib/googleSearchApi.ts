export class GoogleApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export interface SearchConsoleSite {
  siteUrl: string;
  permissionLevel: string;
}

export interface SearchConsoleSitemap {
  path: string;
  lastSubmitted?: string;
  isPending?: boolean;
  isSitemapsIndex?: boolean;
  lastDownloaded?: string;
  warnings?: string;
  errors?: string;
}

export interface UrlInspectionResult {
  inspectionResult?: {
    inspectionResultLink?: string;
    indexStatusResult?: {
      verdict?: string;
      coverageState?: string;
      robotsTxtState?: string;
      indexingState?: string;
      lastCrawlTime?: string;
      googleCanonical?: string;
    };
  };
}

export interface SearchAnalyticsSummary {
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
  topQueries: {
    query: string;
    clicks: number;
    impressions: number;
    position: number;
  }[];
}

export type VerificationMethod = 'META' | 'FILE' | 'DNS_TXT';

export interface VerificationTokenResponse {
  method: VerificationMethod;
  token: string;
}

export interface VerifiedResource {
  id: string;
  site: {
    type: string;
    identifier: string;
  };
  owners?: string[];
}

async function googleFetch<T>(
  url: string,
  token: string,
  init: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    ...(init.body ? { 'Content-Type': 'application/json' } : {}),
    ...((init.headers as Record<string, string>) ?? {}),
  };

  const res = await fetch(url, { ...init, headers });
  const text = await res.text();
  let json: Record<string, unknown> | null = null;
  if (text) {
    try {
      json = JSON.parse(text) as Record<string, unknown>;
    } catch {
      json = null;
    }
  }

  if (!res.ok) {
    const errObj = json?.error as { message?: string } | undefined;
    const msg =
      errObj?.message ||
      (res.status === 401
        ? 'Your Google session expired. Please sign in again.'
        : res.status === 403
          ? 'Google rejected this action (permission or ownership required).'
          : `Google API returned HTTP ${res.status}.`);
    throw new GoogleApiError(res.status, msg);
  }

  return (json ?? {}) as T;
}

export async function listSearchConsoleSites(token: string): Promise<SearchConsoleSite[]> {
  const data = await googleFetch<{ siteEntry?: SearchConsoleSite[] }>(
    'https://www.googleapis.com/webmasters/v3/sites',
    token
  );
  return data.siteEntry ?? [];
}

export async function addSearchConsoleSite(token: string, siteUrl: string): Promise<void> {
  await googleFetch(
    `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}`,
    token,
    { method: 'PUT' }
  );
}

export async function deleteSearchConsoleSite(token: string, siteUrl: string): Promise<void> {
  await googleFetch(
    `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}`,
    token,
    { method: 'DELETE' }
  );
}

export async function listSitemaps(
  token: string,
  siteUrl: string
): Promise<SearchConsoleSitemap[]> {
  const data = await googleFetch<{ sitemap?: SearchConsoleSitemap[] }>(
    `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/sitemaps`,
    token
  );
  return data.sitemap ?? [];
}

export async function submitSitemap(
  token: string,
  siteUrl: string,
  feedpath: string
): Promise<void> {
  await googleFetch(
    `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/sitemaps/${encodeURIComponent(feedpath)}`,
    token,
    { method: 'PUT' }
  );
}

export async function inspectUrlIndex(
  token: string,
  siteUrl: string,
  inspectionUrl: string
): Promise<UrlInspectionResult> {
  return googleFetch<UrlInspectionResult>(
    'https://searchconsole.googleapis.com/v1/urlInspection/index:inspect',
    token,
    {
      method: 'POST',
      body: JSON.stringify({ inspectionUrl, siteUrl }),
    }
  );
}

export async function fetchSearchAnalytics(
  token: string,
  siteUrl: string
): Promise<SearchAnalyticsSummary> {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - 28);
  const startDate = start.toISOString().slice(0, 10);
  const endDate = end.toISOString().slice(0, 10);

  const [totalsRes, queriesRes] = await Promise.all([
    googleFetch<{
      rows?: { clicks: number; impressions: number; ctr: number; position: number }[];
    }>(
      `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`,
      token,
      {
        method: 'POST',
        body: JSON.stringify({ startDate, endDate }),
      }
    ),
    googleFetch<{
      rows?: { keys: string[]; clicks: number; impressions: number; position: number }[];
    }>(
      `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`,
      token,
      {
        method: 'POST',
        body: JSON.stringify({
          startDate,
          endDate,
          dimensions: ['query'],
          rowLimit: 5,
        }),
      }
    ),
  ]);

  const total = totalsRes.rows?.[0] ?? {
    clicks: 0,
    impressions: 0,
    ctr: 0,
    position: 0,
  };

  return {
    clicks: total.clicks,
    impressions: total.impressions,
    ctr: total.ctr,
    position: total.position,
    topQueries: (queriesRes.rows ?? []).map((r) => ({
      query: r.keys?.[0] ?? '',
      clicks: r.clicks,
      impressions: r.impressions,
      position: r.position,
    })),
  };
}

export async function getSiteVerificationToken(
  token: string,
  siteUrl: string,
  method: VerificationMethod
): Promise<VerificationTokenResponse> {
  const siteType = method === 'DNS_TXT' ? 'INET_DOMAIN' : 'SITE';
  let identifier = siteUrl;
  if (method === 'DNS_TXT') {
    try {
      identifier = new URL(siteUrl).hostname.replace(/^www\./i, '');
    } catch {
      identifier = siteUrl.replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
    }
  } else {
    identifier = siteUrl.endsWith('/') ? siteUrl : `${siteUrl}/`;
  }

  return googleFetch<VerificationTokenResponse>(
    'https://www.googleapis.com/siteVerification/v1/token',
    token,
    {
      method: 'POST',
      body: JSON.stringify({
        verificationMethod: method,
        site: { type: siteType, identifier },
      }),
    }
  );
}

export async function verifySiteOwnership(
  token: string,
  siteUrl: string,
  method: VerificationMethod
): Promise<VerifiedResource> {
  const siteType = method === 'DNS_TXT' ? 'INET_DOMAIN' : 'SITE';
  let identifier = siteUrl;
  if (method === 'DNS_TXT') {
    try {
      identifier = new URL(siteUrl).hostname.replace(/^www\./i, '');
    } catch {
      identifier = siteUrl.replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
    }
  } else {
    identifier = siteUrl.endsWith('/') ? siteUrl : `${siteUrl}/`;
  }

  return googleFetch<VerifiedResource>(
    `https://www.googleapis.com/siteVerification/v1/webResource?verificationMethod=${encodeURIComponent(method)}`,
    token,
    {
      method: 'POST',
      body: JSON.stringify({
        site: { type: siteType, identifier },
      }),
    }
  );
}

export async function listVerifiedResources(token: string): Promise<VerifiedResource[]> {
  const data = await googleFetch<{ items?: VerifiedResource[] }>(
    'https://www.googleapis.com/siteVerification/v1/webResource',
    token
  );
  return data.items ?? [];
}
