'use server';

import { redirect } from 'next/navigation';
import { setCurrentDid } from '@/lib/auth';
import { newnal } from '@/lib/newnal/client';

export async function signInWithDid(did: string) {
  try {
    const profile = await newnal.getPersonalAIProfile({ did });
    await setCurrentDid(did);
    redirect('/');
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to sign in. Please check your DID.';
    return { error: message };
  }
}
