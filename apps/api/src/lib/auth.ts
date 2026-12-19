import { AuthContext } from '../types/env';

// TODO: CONECTAR_REAL — En producción exigir siempre env.JWT_SECRET vía `wrangler secret put JWT_SECRET`
const DEV_FALLBACK_SECRET = 'enton-growth-dev-secret-change-in-prod';

function base64UrlEncode(input: Uint8Array | string): string {
  const bytes =
    typeof input === 'string' ? new TextEncoder().encode(input) : input;
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(str: string): string {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/');
  const pad = padded.length % 4 === 0 ? '' : '='.repeat(4 - (padded.length % 4));
  const binary = atob(padded + pad);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

export async function signJwt(
  payload: AuthContext,
  secret?: string,
  expiresInSeconds = 60 * 60 * 24 * 7
): Promise<string> {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const now = Math.floor(Date.now() / 1000);
  const body = base64UrlEncode(
    JSON.stringify({
      ...payload,
      iat: now,
      exp: now + expiresInSeconds,
    })
  );
  const data = `${header}.${body}`;
  const key = await importHmacKey(secret || DEV_FALLBACK_SECRET);
  const sigBuffer = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(data)
  );
  const signature = base64UrlEncode(new Uint8Array(sigBuffer));
  return `${data}.${signature}`;
}

export async function verifyJwt(
  token: string,
  secret?: string
): Promise<AuthContext | null> {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const data = `${header}.${body}`;

  const key = await importHmacKey(secret || DEV_FALLBACK_SECRET);
  const sigStr = sig.replace(/-/g, '+').replace(/_/g, '/');
  const pad = sigStr.length % 4 === 0 ? '' : '='.repeat(4 - (sigStr.length % 4));
  const sigBin = atob(sigStr + pad);
  const sigBytes = new Uint8Array(sigBin.length);
  for (let i = 0; i < sigBin.length; i++) {
    sigBytes[i] = sigBin.charCodeAt(i);
  }

  const valid = await crypto.subtle.verify(
    'HMAC',
    key,
    sigBytes,
    new TextEncoder().encode(data)
  );
  if (!valid) return null;

  try {
    const parsed = JSON.parse(base64UrlDecode(body)) as AuthContext & {
      exp?: number;
    };
    const now = Math.floor(Date.now() / 1000);
    if (parsed.exp && parsed.exp < now) return null;
    return {
      userId: parsed.userId,
      email: parsed.email,
      name: parsed.name,
      role: parsed.role,
      tenantId: parsed.tenantId,
      allowedModules: parsed.allowedModules ?? [],
      allowedIntegrations: parsed.allowedIntegrations ?? [],
    };
  } catch {
    return null;
  }
}
