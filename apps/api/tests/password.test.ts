import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from '../src/lib/password';

describe('Hashing de contraseñas PBKDF2-SHA256', () => {
  it('genera hashes distintos con salt único y verifica correctamente', async () => {
    const h1 = await hashPassword('EntonSegura2026!');
    const h2 = await hashPassword('EntonSegura2026!');

    expect(h1).toMatch(/^pbkdf2_sha256\$100000\$[0-9a-f]{32}\$[0-9a-f]{64}$/);
    expect(h1).not.toBe(h2);

    expect(await verifyPassword('EntonSegura2026!', h1)).toBe(true);
    expect(await verifyPassword('EntonSegura2026!', h2)).toBe(true);
    expect(await verifyPassword('ClaveIncorrecta!', h1)).toBe(false);
    expect(await verifyPassword('EntonSegura2026!', 'DEMO_HASH_REPLACE_IN_PHASE2')).toBe(false);
  });
});
