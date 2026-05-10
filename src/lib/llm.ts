import { openai } from '@ai-sdk/openai';

const API_KEY = process.env.WAVESPEED_API_KEY;

if (!API_KEY) {
  throw new Error('WAVESPEED_API_KEY is not set');
}

export const llm = {
  sonnet: openai('anthropic/claude-sonnet-4-6', {
    apiKey: API_KEY,
    baseURL: 'https://llm.wavespeed.ai/v1',
  }),
  
  opus: openai('anthropic/claude-opus-4-7', {
    apiKey: API_KEY,
    baseURL: 'https://llm.wavespeed.ai/v1',
  }),
};
