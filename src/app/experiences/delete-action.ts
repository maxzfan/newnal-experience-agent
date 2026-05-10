'use server';

import { redirect } from 'next/navigation';
import { getCurrentDid } from '@/lib/auth';
import { getExperienceById, deleteExperience } from '@/db/queries';

export async function deleteExperienceAction(experienceId: string) {
  try {
    const currentDid = await getCurrentDid();
    if (!currentDid) {
      throw new Error('Not authenticated');
    }

    const experience = await getExperienceById(experienceId);
    if (!experience) {
      throw new Error('Experience not found');
    }

    if (experience.ownerDid !== currentDid) {
      throw new Error('Not authorized');
    }

    await deleteExperience(experienceId);
    redirect('/');
  } catch (error) {
    throw error;
  }
}
