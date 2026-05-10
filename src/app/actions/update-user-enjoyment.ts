'use server';

import { getCurrentDid } from '@/lib/auth';
import {
  getExperienceById,
  updateExperienceMetadata,
} from '@/db/queries';

/**
 * Persist a self-rated enjoyment value (0-10) onto an experience's
 * metadata.userEnjoyment, preserving other metadata keys.
 *
 * Auth-gated: only the experience's owner can update it.
 */
export async function updateUserEnjoyment(
  experienceId: string,
  value: number
): Promise<{ ok: true }> {
  const did = await getCurrentDid();
  if (!did) {
    throw new Error('Not authenticated');
  }

  const experience = await getExperienceById(experienceId);
  if (!experience) {
    throw new Error('Experience not found');
  }
  if (experience.ownerDid !== did) {
    throw new Error('Forbidden');
  }

  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    throw new Error('Invalid value');
  }
  const clamped = Math.max(0, Math.min(10, numeric));

  await updateExperienceMetadata(experienceId, { userEnjoyment: clamped });

  return { ok: true };
}
