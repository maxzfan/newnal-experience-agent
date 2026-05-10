import { eq, desc } from 'drizzle-orm';
import { db } from './index';
import { experiences, scoringRuns, traceEvents } from './schema';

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
  rationale: string | undefined
) {
  const result = await db
    .update(scoringRuns)
    .set({
      status: 'complete',
      forYouScore,
      crowdScore,
      subscores,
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
 * Get all trace events for a run
 */
export async function getTraceEventsForRun(runId: number) {
  return db
    .select()
    .from(traceEvents)
    .where(eq(traceEvents.runId, runId))
    .orderBy(desc(traceEvents.stepIndex));
}
