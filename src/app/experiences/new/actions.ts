/**
 * Server actions for experience creation and scoring workflow
 */

'use server';

import { redirect } from 'next/navigation';
import { getCurrentDid } from '@/lib/auth';
import { createExperience, createScoringRun } from '@/db/queries';

/**
 * Create an experience and initialize a scoring run
 *
 * Called from the new experience form. Creates the experience record,
 * initializes a scoring run with status='pending', and redirects to
 * the detail page where streaming will begin.
 */
export async function createAndScoreExperience(formData: FormData) {
  try {
    // Get current user
    const currentDid = await getCurrentDid();
    if (!currentDid) {
      throw new Error('Not authenticated');
    }

    // Extract form fields
    const name = formData.get('name') as string;
    const category = formData.get('category') as string;
    const tagsStr = formData.get('tags') as string;
    const tags = tagsStr ? tagsStr.split(',').map((t) => t.trim()) : [];

    // Extract metadata
    const metadata: Record<string, any> = {};

    const cost = formData.get('cost');
    if (cost) metadata.cost = parseFloat(cost as string);

    const socialShape = formData.get('socialShape');
    if (socialShape) metadata.socialShape = socialShape;

    const startTime = formData.get('startTime');
    if (startTime) metadata.startTime = startTime;

    const day = formData.get('day');
    if (day) metadata.day = day;

    const aesthetic = formData.get('aesthetic');
    if (aesthetic) {
      metadata.aesthetic = (aesthetic as string).split(',').map((a) => a.trim());
    }

    const farFromCluster = formData.get('farFromCluster');
    if (farFromCluster) metadata.farFromCluster = farFromCluster === 'on';

    const imageUrl = formData.get('imageUrl');
    if (imageUrl) metadata.imageUrl = imageUrl;

    const userEnjoyment = formData.get('userEnjoyment');
    if (userEnjoyment !== null && userEnjoyment !== '') {
      const parsed = parseFloat(userEnjoyment as string);
      if (!Number.isNaN(parsed)) {
        metadata.userEnjoyment = Math.max(0, Math.min(10, parsed));
      }
    }

    // Validate required fields
    if (!name || !category) {
      throw new Error('Name and category are required');
    }

    // Create experience
    const experience = await createExperience(currentDid, name, category, tags, Object.keys(metadata).length > 0 ? metadata : undefined);

    if (!experience) {
      throw new Error('Failed to create experience');
    }

    // Create scoring run
    const run = await createScoringRun(experience.id);

    if (!run) {
      throw new Error('Failed to create scoring run');
    }

    // Redirect to detail page with streaming UI
    redirect(`/experiences/${experience.id}?runId=${run.id}`);
  } catch (error) {
    // In a real app, you'd return an error state or redirect to error page
    throw error;
  }
}
