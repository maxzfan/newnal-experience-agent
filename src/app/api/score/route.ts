/**
 * POST /api/score
 *
 * Simplified scoring endpoint using direct Claude prompting
 *
 * Request body:
 * {
 *   experienceId: string,
 *   runId: number
 * }
 */

import { getCurrentDid } from '@/lib/auth';
import { getExperienceById, finalizeRun } from '@/db/queries';
import { scoreExperienceSimple } from '@/lib/scoring/simple';
import type { ScoringExperience } from '@/lib/scoring/subscores';

export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    let { experienceId, runId } = body;

    // Validate required fields
    if (!experienceId || !runId) {
      return new Response(
        JSON.stringify({
          error: 'Missing required fields: experienceId, runId',
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Get current user DID
    const currentDid = await getCurrentDid();
    if (!currentDid) {
      return new Response(
        JSON.stringify({ error: 'Not authenticated' }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Get experience from database
    const experience = await getExperienceById(experienceId);
    if (!experience) {
      return new Response(
        JSON.stringify({ error: 'Experience not found' }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Verify ownership
    if (experience.ownerDid !== currentDid) {
      return new Response(
        JSON.stringify({ error: 'Not authorized' }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Convert experience to ScoringExperience format
    const scoringExperience: ScoringExperience = {
      name: experience.name,
      category: experience.category,
      tags: experience.tags || [],
      metadata: experience.metadata || {},
    };

    console.log(`[${new Date().toISOString()}] Starting simple score for experience ${experienceId}, run ${runId}`);

    // Get score using deterministic subscores against user's profile
    const score = await scoreExperienceSimple(scoringExperience, currentDid);

    console.log(`[${new Date().toISOString()}] Score completed: forYou=${score.forYouScore}, crowd=${score.crowdScore}`);

    // Finalize the run in the database
    await finalizeRun(
      runId,
      score.forYouScore,
      score.crowdScore,
      score.subscores,
      [],
      score.rationale,
      score.subscoreRationales
    );

    console.log(`[${new Date().toISOString()}] Run finalized in database`);

    // Return the score as JSON
    return new Response(
      JSON.stringify({
        success: true,
        score: score.forYouScore,
        crowdScore: score.crowdScore,
        rationale: score.rationale,
        subscores: score.subscores,
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    console.error('[/api/score] ERROR:', errorMsg, error instanceof Error ? error.stack : '');
    return new Response(
      JSON.stringify({
        error: errorMsg,
        details: process.env.NODE_ENV === 'development' ? String(error) : undefined,
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
