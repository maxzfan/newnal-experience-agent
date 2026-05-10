import { cookies } from 'next/headers';

const COOKIE_NAME = 'lifescore_did';

export async function getCurrentDid(): Promise<string | null> {
  const c = await cookies();
  return c.get(COOKIE_NAME)?.value ?? null;
}

export async function setCurrentDid(did: string) {
  const c = await cookies();
  c.set(COOKIE_NAME, did, { httpOnly: true, sameSite: 'lax', path: '/' });
}

export async function clearCurrentDid() {
  const c = await cookies();
  c.delete(COOKIE_NAME);
}
