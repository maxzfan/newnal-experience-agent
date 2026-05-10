import { createOpenAI } from '@ai-sdk/openai';

const API_KEY = process.env.WAVESPEED_API_KEY || 'sk-placeholder-key';

const wavespeed = createOpenAI({
  apiKey: API_KEY,
  baseURL: 'https://llm.wavespeed.ai/v1',
});

export const llm = {
  sonnet: wavespeed('anthropic/claude-sonnet-4.6'),
  opus: wavespeed('anthropic/claude-opus-4.7'),
};

// Validate API key at runtime
export function validateLLMConfig(): void {
  const key = process.env.WAVESPEED_API_KEY;
  if (!key || key.startsWith('sk-placeholder')) {
    throw new Error('WAVESPEED_API_KEY must be set and valid');
  }
}
