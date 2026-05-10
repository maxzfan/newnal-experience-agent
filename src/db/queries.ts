import { eq, desc, asc, and } from 'drizzle-orm';
import { db } from './index';
import { experiences, scoringRuns, traceEvents, insightsCache } from './schema';

/**
 * List all experiences for a given user DID with their latest scoring run
 * Returns array of {experience, latestRun} tuples
 */
export async function listExperiencesWithLatestScore(did: string) {
  const allExperiences = await db
    .select()
    .from(experiences)
    .where(eq(experiences.ownerDid, did))
    .orderBy(desc(experiences.createdAt));

  const results = [];
  for (const exp of allExperiences) {
    const latestRun = await getLatestRunForExperience(exp.id);
    results.push({ experience: exp, latestRun });
  }
  return results;
}

/**
 * List all experiences for a given user DID
 */
export async function listExperiencesForDid(did: string) {
  return db.select().from(experiences).where(eq(experiences.ownerDid, did));
}

/**
 * Get a single experience by ID
 */
export async function getExperienceById(id: string) {
  const result = await db
    .select()
    .from(experiences)
    .where(eq(experiences.id, id))
    .limit(1);
  return result[0] || null;
}

/**
 * Create a new experience and return it
 */
export async function createExperience(
  ownerDid: string,
  name: string,
  category: string,
  tags: string[],
  metadata?: Record<string, any>
) {
  const id = crypto.randomUUID();
  await db.insert(experiences).values({
    id,
    ownerDid,
    name,
    category,
    tags,
    metadata,
  });
  return getExperienceById(id);
}

/**
 * Get the latest scoring run for an experience
 */
export async function getLatestRunForExperience(experienceId: string) {
  const result = await db
    .select()
    .from(scoringRuns)
    .where(eq(scoringRuns.experienceId, experienceId))
    .orderBy(desc(scoringRuns.startedAt))
    .limit(1);
  return result[0] || null;
}

/**
 * Append a trace event to a scoring run
 */
export async function appendTraceEvent(
  runId: number,
  stepIndex: number,
  toolName: string | undefined,
  toolInput: Record<string, any> | undefined,
  toolOutput: Record<string, any> | undefined,
  state: string,
  text: string | undefined,
  emittedAt: Date
) {
  const result = await db
    .insert(traceEvents)
    .values({
      runId,
      stepIndex,
      toolName,
      toolInput,
      toolOutput,
      state: state as 'pending' | 'running' | 'complete' | 'failed',
      text,
      emittedAt,
    })
    .returning();
  return result[0];
}

/**
 * Finalize a scoring run with results
 */
export async function finalizeRun(
  runId: number,
  forYouScore: number | undefined,
  crowdScore: number | undefined,
  subscores: Record<string, number> | undefined,
  topSubscores: string[] | undefined,
  rationale: string | undefined,
  subscoreRationales?: Record<string, string>
) {
  const result = await db
    .update(scoringRuns)
    .set({
      status: 'complete',
      forYouScore,
      crowdScore,
      subscores,
      subscoreRationales,
      topSubscores,
      rationale,
      completedAt: new Date(),
    })
    .where(eq(scoringRuns.id, runId))
    .returning();
  return result[0];
}

/**
 * Create a new scoring run for an experience
 */
export async function createScoringRun(experienceId: string) {
  const result = await db
    .insert(scoringRuns)
    .values({
      experienceId,
      status: 'pending',
    })
    .returning();
  return result[0];
}

/**
 * Get all trace events for a run, ordered by step index ascending
 */
export async function getTraceEventsForRun(runId: number) {
  return db
    .select()
    .from(traceEvents)
    .where(eq(traceEvents.runId, runId))
    .orderBy(asc(traceEvents.stepIndex));
}

/**
 * Get cached insight if it exists and is fresh (< 1 hour old)
 */
export async function getCachedInsight(
  did: string,
  groupKey: string,
  groupValue: string
) {
  const result = await db
    .select()
    .from(insightsCache)
    .where(
      and(
        eq(insightsCache.did, did),
        eq(insightsCache.groupKey, groupKey),
        eq(insightsCache.groupValue, groupValue)
      )
    )
    .orderBy(desc(insightsCache.createdAt))
    .limit(1);

  const cached = result[0];
  if (!cached) return null;

  // Check if cache is fresh (less than 1 hour old)
  const now = new Date();
  const age = now.getTime() - cached.createdAt.getTime();
  const oneHourMs = 60 * 60 * 1000;

  if (age < oneHourMs) {
    return cached.insight;
  }

  return null;
}

/**
 * Store insight in cache
 */
export async function cacheInsight(
  did: string,
  groupKey: string,
  groupValue: string,
  insight: string
) {
  const result = await db
    .insert(insightsCache)
    .values({
      did,
      groupKey,
      groupValue,
      insight,
    })
    .returning();
  return result[0];
}

/**
 * Get all completed experiences for a user with their scoring data
 */
export async function getCompleteExperiencesWithScores(did: string) {
  const allExperiences = await db
    .select()
    .from(experiences)
    .where(eq(experiences.ownerDid, did))
    .orderBy(desc(experiences.createdAt));

  const results = [];
  for (const exp of allExperiences) {
    const latestRun = await getLatestRunForExperience(exp.id);
    // Only include if scoring is complete
    if (latestRun?.status === 'complete' && latestRun.forYouScore !== null) {
      results.push({
        experience: exp,
        forYouScore: latestRun.forYouScore,
        crowdScore: latestRun.crowdScore,
      });
    }
  }
  return results;
}

export async function deleteExperience(experienceId: string) {
  return await db.delete(experiences).where(eq(experiences.id, experienceId));
}

/**
 * Merge `partial` into the experience's existing metadata JSON, preserving
 * unrelated keys. Used by the home Rate-Latest card to update userEnjoyment
 * without clobbering cost/socialShape/aesthetic/etc set during creation.
 */
export async function updateExperienceMetadata(
  experienceId: string,
  partial: Record<string, any>
) {
  const existing = await getExperienceById(experienceId);
  if (!existing) return null;

  const merged = { ...(existing.metadata ?? {}), ...partial };

  await db
    .update(experiences)
    .set({ metadata: merged })
    .where(eq(experiences.id, experienceId));

  return getExperienceById(experienceId);
}
