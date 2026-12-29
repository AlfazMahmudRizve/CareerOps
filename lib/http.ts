import { NextRequest, NextResponse } from 'next/server';

const ALLOWED_EMBED_ORIGINS = (
  process.env.EMBED_ALLOWED_ORIGINS || 'https://fasttools.me'
)
  .split(/\s+/)
  .map((o) => o.trim().toLowerCase())
  .filter(Boolean);

/**
 * Extract the client IP prioritizing platform-verified edge headers.
 * Never trusts client-spoofable leftmost x-forwarded-for in production.
 */
export function getTrustedClientIp(req: NextRequest): string {
  const cfIp = req.headers.get('cf-connecting-ip')?.trim();
  if (cfIp) return cfIp;

  const vercelFwd = req.headers.get('x-vercel-forwarded-for')?.trim();
  if (vercelFwd) {
    const parts = vercelFwd.split(',').map((s) => s.trim()).filter(Boolean);
    if (parts.length > 0) return parts[parts.length - 1];
  }

  const realIp = req.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;

  // Fallback for local dev or non-Vercel reverse proxies: use rightmost hop
  const fwd = req.headers.get('x-forwarded-for')?.trim();
  if (fwd) {
    const parts = fwd.split(',').map((s) => s.trim()).filter(Boolean);
    if (parts.length > 0) return parts[parts.length - 1];
  }

  return 'unknown';
}

/**
 * Detect whether a request originates from an embedded checker context
 * (allowlisted embed host Origin, allowlisted embed host Referer, or /embed* Referer path).
 */
export function isEmbedContext(req: NextRequest): boolean {
  const origin = req.headers.get('origin')?.trim().toLowerCase();
  if (origin && ALLOWED_EMBED_ORIGINS.includes(origin)) {
    return true;
  }

  const referer = req.headers.get('referer')?.trim();
  if (referer) {
    try {
      const parsed = new URL(referer);
      if (ALLOWED_EMBED_ORIGINS.includes(parsed.origin.toLowerCase())) {
        return true;
      }
      if (parsed.pathname.toLowerCase().startsWith('/embed')) {
        return true;
      }
    } catch {
      if (referer.toLowerCase().includes('/embed')) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Browser-origin allowlist check: verifies that browser-initiated POSTs with an
 * Origin header come from CareerOps's own origin or an explicitly allowlisted embed host.
 */
export function verifyAllowedOrigin(req: NextRequest): NextResponse | null {
  const origin = req.headers.get('origin')?.trim().toLowerCase();
  if (!origin) {
    // Non-browser / server-to-server / same-origin fetch without Origin header
    const secFetchSite = req.headers.get('sec-fetch-site')?.toLowerCase();
    if (secFetchSite && secFetchSite !== 'same-origin' && secFetchSite !== 'same-site' && secFetchSite !== 'none') {
      return NextResponse.json({ error: 'Cross-origin request blocked.' }, { status: 403 });
    }
    return null;
  }

  const host = req.headers.get('host')?.trim().toLowerCase();
  const allowed = new Set<string>([
    ...ALLOWED_EMBED_ORIGINS,
    ...(host ? [`https://${host}`, `http://${host}`] : []),
    ...(process.env.NEXT_PUBLIC_SITE_URL ? [process.env.NEXT_PUBLIC_SITE_URL.toLowerCase().replace(/\/$/, '')] : []),
  ]);

  if (process.env.NODE_ENV !== 'production') {
    if (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) {
      return null;
    }
  }

  if (!allowed.has(origin)) {
    return NextResponse.json({ error: 'Origin not permitted.' }, { status: 403 });
  }

  return null;
}

/**
 * Enforce application/json Content-Type on JSON API routes (rejects text/plain with HTTP 415).
 */
export function enforceJsonContentType(req: NextRequest): NextResponse | null {
  const ct = (req.headers.get('content-type') || '').toLowerCase();
  if (!ct.includes('application/json')) {
    return NextResponse.json(
      { error: 'Content-Type must be application/json.' },
      { status: 415 },
    );
  }
  return null;
}

/**
 * Validate and normalize external URLs, strictly permitting http/https only.
 * Prevents javascript: or data: URI XSS in rendered links.
 */
export function sanitizeHttpUrl(raw: string | undefined | null): string {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';

  // Reject obvious dangerous protocols before prefixing
  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) return '';

  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
    if (!parsed.hostname || !parsed.hostname.includes('.')) return '';
    return parsed.toString();
  } catch {
    return '';
  }
}

/**
 * Serialize JSON-LD safely for dangerouslySetInnerHTML, escaping `<` to prevent
 * `</script>` breakout.
 */
export function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
