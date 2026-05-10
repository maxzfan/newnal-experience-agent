/**
 * Scoring agent: defines system prompt and tools for the scoring workflow
 */

import { z } from 'zod';
import { newnal } from '@/lib/newnal/client';
import { finalizeRun } from '@/db/queries';
import { computeAllSubscores, topSubscores } from './subscores';
import type { PersonalAIProfile } from '@/lib/newnal/types';
import type { ScoringExperience } from './subscores';

/**
 * System prompt for the scoring agent
 * Instructs the agent to:
 * 1. Get self profile (the user's AI)
 * 2. Search for similar AIs that might rate this experience
 * 3. Get each similar AI's profile
 * 4. Compute subscores for each profile against the experience
 * 5. Submit final score with rationale
 */
export const SCORING_SYSTEM_PROMPT = `You are a deterministic experience scoring agent for the LifeScore platform.

Your job is to evaluate how well a specific experience matches the user (a Personal AI on Newnal).

**Workflow**:
1. Call \`get_self_profile\` to fetch the current user's profile
2. Call \`search_similar_ais\` to find 3-5 similar Personal AIs who might also enjoy this experience
3. For each similar AI, call \`get_profile\` to fetch their full profile
4. For each profile (including self), call \`compute_subscores\` to get 7 subscores
5. Aggregate results:
   - "for_you": weighted average of self subscores (the user's personalized score)
   - "crowd": weighted average of all other profiles' subscores (what the crowd thinks)
   - "top_subscores": list of top 3 most-decisive subscores by magnitude
   - "rationale": brief explanation of key drivers (mention top subscores, strongest matches, conflicts)
6. Call \`submit_final_score\` with final results

**Scoring Notes**:
- Each subscore is in [0, 10], with 5.0 as neutral
- Subscores: healthImpact, valueForMoney, enjoyment, socialFit, scheduleFit, valuesAlignment, styleMatch
- Missing profile data is handled gracefully (returns 5.0 per subscore)
- Be thorough but efficient—limit searches to 5 similar AIs

**Output Style**:
- Rationale should be 2-4 sentences, focusing on "why" not "what"
- Mention specific subscores that differentiate the score
- If "for_you" > "crowd", note this is a personalized gem
- If "for_you" < "crowd", note the experience is popular but not for this user`;

/**
 * Build scoring tools for a given experience
 * Returns a tool object compatible with AI SDK's tool definitions
 */
export function buildScoringTools(
  experienceId: string,
  runId: number,
  experience: ScoringExperience,
  currentDid?: string
): Record<string, any> {
  return {
    get_self_profile: {
      description: 'Fetch the current user profile from Newnal (self)',
      inputSchema: z.object({}),
      execute: async () => {
        if (!currentDid) {
          return { error: 'Current user DID not available' };
        }
        try {
          const profile = await newnal.getPersonalAIProfile({ did: currentDid });
          return { success: true, profile };
        } catch (error) {
          return {
            success: false,
            error: error instanceof Error ? error.message : String(error),
          };
        }
      },
    },
    search_similar_ais: {
      description: 'Search for 3-5 Personal AIs similar to the current user',
      inputSchema: z.object({
        query: z.string().describe('Search query based on user interests'),
        limit: z
          .number()
          .min(3)
          .max(5)
          .optional()
          .describe('Number of similar AIs to return (default 5)'),
      }),
      execute: async ({ query, limit = 5 }: { query: string; limit?: number }) => {
        try {
          const result = await newnal.searchPersonalAIs({ query });
          if (!result || !result.personal_ai || !Array.isArray(result.personal_ai)) {
            return {
              reasoning: 'No results found',
              results: [],
            };
          }
          return {
            reasoning: result.reasoning,
            results: result.personal_ai.slice(0, limit).map((ai) => ({
              did: ai.ai_did,
              name: ai.ai_name,
              matchScore: ai.match_score,
              matchReason: ai.match_reason,
            })),
          };
        } catch (error) {
          console.error('search_similar_ais error:', error);
          return {
            reasoning: 'Search failed',
            results: [],
            error: error instanceof Error ? error.message : String(error),
          };
        }
      },
    },
    get_profile: {
      description: 'Fetch a Personal AI profile by DID',
      inputSchema: z.object({
        did: z.string().describe('DID of the Personal AI'),
      }),
      execute: async ({ did }: { did: string }) => {
        try {
          const profile = await newnal.getPersonalAIProfile({ did });
          return { success: true, profile };
        } catch (error) {
          return {
            success: false,
            error: error instanceof Error ? error.message : String(error),
          };
        }
      },
    },
    compute_subscores: {
      description: 'Compute 7 subscores for a profile against the current experience',
      inputSchema: z.object({
        profileDid: z.string().describe('DID of the AI to compute subscores for'),
        profileData: z.record(z.string(), z.any()),
        experienceData: z.record(z.string(), z.any()),
      }),
      execute: async ({
        profileDid,
        profileData,
        experienceData,
      }: {
        profileDid: string;
        profileData: Record<string, any>;
        experienceData: Record<string, any>;
      }) => {
        try {
          if (!profileData || !experienceData) {
            return {
              profileDid,
              subscores: {},
              topSubscores: [],
              error: 'Missing profile or experience data',
            };
          }
          const subscores = computeAllSubscores(profileData as PersonalAIProfile, experienceData as ScoringExperience);
          const top = topSubscores(subscores, 3);
          if (!Array.isArray(top)) {
            return {
              profileDid,
              subscores,
              topSubscores: [],
              error: 'Failed to compute top subscores',
            };
          }
          return {
            profileDid,
            subscores,
            topSubscores: top.map((s) => ({
              name: s.name,
              score: s.score,
              magnitude: s.magnitude,
            })),
          };
        } catch (error) {
          console.error('compute_subscores error:', error);
          return {
            profileDid,
            error: error instanceof Error ? error.message : String(error),
          };
        }
      },
    },
    submit_final_score: {
      description: 'Submit the final score and persist to database',
      inputSchema: z.object({
        forYou: z.number().min(0).max(10).describe('Score for the user (self profile)'),
        crowd: z
          .number()
          .min(0)
          .max(10)
          .describe('Score for the crowd (average of other profiles)'),
        topSubscores: z.array(z.string()).optional().describe('Top 3 subscores by magnitude'),
        rationale: z.string().describe('2-4 sentence explanation of score'),
      }),
      execute: async ({
        forYou,
        crowd,
        topSubscores: topSubsList = [],
        rationale,
      }: {
        forYou: number;
        crowd: number;
        topSubscores?: string[];
        rationale: string;
      }) => {
        try {
          // Finalize the run in the database
          await finalizeRun(runId, forYou, crowd, undefined, topSubsList || [], rationale);

          return {
            success: true,
            message: `Score submitted: for_you=${forYou.toFixed(1)}, crowd=${crowd.toFixed(1)}`,
          };
        } catch (error) {
          console.error('submit_final_score error:', error);
          return {
            success: false,
            error: error instanceof Error ? error.message : String(error),
          };
        }
      },
    },
  };
}
