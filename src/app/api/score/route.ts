/**
 * POST /api/score
 *
 * Streaming route for real-time experience scoring with Claude via Wavespeed
 *
 * Request body:
 * {
 *   experienceId: string,
 *   runId: number,
 *   messages: Array<{role: 'user' | 'assistant', content: string}>
 * }
 */

import { streamText, convertToModelMessages, UIMessage, stepCountIs } from 'ai';
import { llm, validateLLMConfig } from '@/lib/llm';
import { SCORING_SYSTEM_PROMPT, buildScoringTools } from '@/lib/scoring/agent';
import { getExperienceById } from '@/db/queries';
import { getCurrentDid } from '@/lib/auth';
import { appendTraceEvent } from '@/db/queries';

export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    // Validate LLM configuration
    validateLLMConfig();

    const body = await req.json();
    let { experienceId, runId, messages } = body;

    // Validate required fields
    if (!experienceId || !runId) {
      return new Response(
        JSON.stringify({
          error: 'Missing required fields: experienceId, runId',
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Initialize messages if not provided
    if (!messages || !Array.isArray(messages)) {
      messages = [];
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
    const scoringExperience = {
      name: experience.name,
      category: experience.category,
      tags: experience.tags || [],
      metadata: experience.metadata || {},
    };

    // Build scoring tools
    const tools = buildScoringTools(experienceId, runId, scoringExperience);

    let stepIndex = 0;

    // Stream text with tool use
    const result = streamText({
      model: llm.sonnet,
      system: SCORING_SYSTEM_PROMPT,
      messages: await convertToModelMessages(messages as UIMessage[]),
      tools,
      stopWhen: stepCountIs(20),
      onStepFinish: async (event) => {
        try {
          // Log tool calls and responses
          if (event.toolCalls && event.toolCalls.length > 0) {
            for (const toolCall of event.toolCalls) {
              const args = 'args' in toolCall ? (toolCall.args as Record<string, any>) : {};
              await appendTraceEvent(
                runId,
                stepIndex,
                toolCall.toolName,
                args,
                undefined,
                'running',
                undefined,
                new Date()
              );
              stepIndex++;
            }
          }

          // Log tool results
          if (event.toolResults && event.toolResults.length > 0) {
            for (const result of event.toolResults) {
              await appendTraceEvent(
                runId,
                stepIndex,
                result.toolName,
                undefined,
                (result as any).result as Record<string, any>,
                'complete',
                undefined,
                new Date()
              );
              stepIndex++;
            }
          }

          // Log text output
          if (event.text) {
            await appendTraceEvent(
              runId,
              stepIndex,
              undefined,
              undefined,
              undefined,
              'complete',
              event.text,
              new Date()
            );
            stepIndex++;
          }
        } catch (error) {
          console.error('Error logging trace event:', error);
          // Don't fail the streaming response on logging errors
        }
      },
    });

    return result.toTextStreamResponse();
  } catch (error) {
    console.error('Error in /api/score:', error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : 'Internal server error',
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
