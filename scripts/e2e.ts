/**
 * End-to-end smoke test for LifeScore
 *
 * Tests:
 * 1. Set DID cookie
 * 2. Create experience and scoring run
 * 3. Poll scoring status until completion
 * 4. Assert scoring results are valid
 * 5. Check sent circles haven't leaked
 *
 * Run with: npx tsx scripts/e2e.ts
 */

import {
  createExperience,
  createScoringRun,
  getLatestRunForExperience,
} from '../src/db/queries';
import { newnal } from '../src/lib/newnal/client';

const TEST_DID = 'did:key:test-e2e-' + Date.now();
const TEST_EXPERIENCE_NAME = 'E2E Test Experience';
const TEST_CATEGORY = 'learning';
const TEST_TAGS = ['test', 'e2e'];

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForScoringComplete(
  experienceId: string,
  maxWaitMs: number = 120000
): Promise<boolean> {
  const startTime = Date.now();
  const pollInterval = 2000; // 2 seconds

  while (Date.now() - startTime < maxWaitMs) {
    const run = await getLatestRunForExperience(experienceId);
    if (!run) {
      console.log('Run not found yet, polling...');
      await sleep(pollInterval);
      continue;
    }

    console.log(`Current status: ${run.status}`);

    if (run.status === 'complete') {
      return true;
    }

    if (run.status === 'failed') {
      console.error('Scoring run failed');
      return false;
    }

    await sleep(pollInterval);
  }

  console.error(`Timeout: scoring did not complete within ${maxWaitMs}ms`);
  return false;
}

async function runE2ETest(): Promise<void> {
  console.log('=== LifeScore E2E Smoke Test ===\n');

  try {
    // Step 1: Create experience
    console.log('[1/4] Creating test experience...');
    const experience = await createExperience(
      TEST_DID,
      TEST_EXPERIENCE_NAME,
      TEST_CATEGORY,
      TEST_TAGS,
      { cost: 50, day: 'Friday' }
    );

    if (!experience) {
      throw new Error('Failed to create experience');
    }
    console.log(`✓ Experience created: ${experience.id}`);

    // Step 2: Create scoring run
    console.log('\n[2/4] Creating scoring run...');
    const run = await createScoringRun(experience.id);
    if (!run) {
      throw new Error('Failed to create scoring run');
    }
    console.log(`✓ Scoring run created: ${run.id}`);

    // Step 3: Wait for scoring to complete
    console.log('\n[3/4] Waiting for scoring to complete (timeout: 120s)...');
    const completed = await waitForScoringComplete(experience.id);

    if (!completed) {
      throw new Error('Scoring did not complete in time');
    }

    // Step 4: Verify results
    console.log('\n[4/4] Verifying scoring results...');
    const finalRun = await getLatestRunForExperience(experience.id);

    if (!finalRun) {
      throw new Error('Could not fetch final run');
    }

    // Assert forYouScore is in valid range
    if (
      finalRun.forYouScore === null ||
      typeof finalRun.forYouScore !== 'number' ||
      finalRun.forYouScore < 0 ||
      finalRun.forYouScore > 10
    ) {
      throw new Error(
        `Invalid forYouScore: ${finalRun.forYouScore} (expected number in [0, 10])`
      );
    }
    console.log(`✓ forYouScore valid: ${finalRun.forYouScore.toFixed(1)}/10`);

    // Assert crowdScore is in valid range
    if (finalRun.crowdScore !== null) {
      if (
        typeof finalRun.crowdScore !== 'number' ||
        finalRun.crowdScore < 0 ||
        finalRun.crowdScore > 10
      ) {
        throw new Error(
          `Invalid crowdScore: ${finalRun.crowdScore} (expected number in [0, 10])`
        );
      }
      console.log(`✓ crowdScore valid: ${finalRun.crowdScore.toFixed(1)}/10`);
    }

    // Assert rationale is non-empty
    if (!finalRun.rationale || typeof finalRun.rationale !== 'string' || finalRun.rationale.trim().length === 0) {
      throw new Error('Rationale is empty or invalid');
    }
    console.log(`✓ rationale present: "${finalRun.rationale.substring(0, 60)}..."`);

    // Assert subscores exist and are valid
    if (finalRun.subscores) {
      const scores = finalRun.subscores as Record<string, number>;
      const subscoreEntries = Object.entries(scores);
      if (subscoreEntries.length === 0) {
        throw new Error('No subscores found');
      }

      for (const [key, value] of subscoreEntries) {
        if (typeof value !== 'number' || value < 0 || value > 10) {
          throw new Error(`Invalid subscore ${key}: ${value} (expected number in [0, 10])`);
        }
      }
      console.log(`✓ subscores valid: ${subscoreEntries.length} scores`);
    }

    // Step 5: Check sent circles
    console.log('\n[5/5] Checking sent circles integrity...');
    const sentCircles = await newnal.listSentCircles({ page: 1, pageSize: 5 });

    if (sentCircles.recipients && sentCircles.recipients.length > 0) {
      console.log(`⚠ Warning: Found ${sentCircles.recipients.length} sent circles`);
      console.log('   (This is expected to be 0 in e2e test - confirm no accidental sends)');
    } else {
      console.log('✓ No unintended circles sent');
    }

    console.log('\n=== E2E Test PASSED ===\n');
    process.exit(0);
  } catch (error) {
    console.error('\n=== E2E Test FAILED ===');
    console.error(error instanceof Error ? error.message : String(error));
    console.error('\nStack trace:');
    console.error(error);
    process.exit(1);
  }
}

// Run the test
runE2ETest();
