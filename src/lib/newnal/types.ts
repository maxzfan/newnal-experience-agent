import { z } from 'zod';

export const PersonalAISearchHitSchema = z.object({
  ai_did: z.string(),
  ai_name: z.string(),
  ai_avatar_image_url: z.string().optional(),
  ai_avatar_video_url: z.string().optional(),
  match_score: z.number(),
  match_reason: z.string(),
});

export const SearchResponseSchema = z.object({
  reasoning: z.string(),
  personal_ai: z.array(PersonalAISearchHitSchema),
});

export const PersonalAIProfileSchema = z.object({
  personal_data: z.object({
    basic: z.object({
      info: z.object({
        name: z.string(),
      }),
    }).passthrough(),
  }).passthrough(),
}).passthrough();

export const CircleSimpleResponseSchema = z.object({
  circle_id: z.string(),
  success: z.boolean(),
  error: z.string().optional(),
});

export const CircleTemplateResponseSchema = z.object({
  circle_id: z.string(),
  success: z.boolean(),
  error: z.string().optional(),
});

export const DriveUploadResponseSchema = z.object({
  url: z.string(),
  size_bytes: z.number(),
  content_type: z.string(),
});

export const SentCirclesResponseSchema = z.object({
  recipients: z.array(z.any()),
  total: z.number(),
  page: z.number(),
  page_size: z.number(),
});

export type PersonalAISearchHit = z.infer<typeof PersonalAISearchHitSchema>;
export type SearchResponse = z.infer<typeof SearchResponseSchema>;
export type PersonalAIProfile = z.infer<typeof PersonalAIProfileSchema>;
export type CircleSimpleResponse = z.infer<typeof CircleSimpleResponseSchema>;
export type CircleTemplateResponse = z.infer<typeof CircleTemplateResponseSchema>;
export type DriveUploadResponse = z.infer<typeof DriveUploadResponseSchema>;
export type SentCirclesResponse = z.infer<typeof SentCirclesResponseSchema>;

export class NewnalUnauthorizedError extends Error {
  name = 'NewnalUnauthorizedError';
}

export class NewnalNotFoundError extends Error {
  name = 'NewnalNotFoundError';
}

export class NewnalRateLimitedError extends Error {
  name = 'NewnalRateLimitedError';
}

export class NewnalValidationError extends Error {
  name = 'NewnalValidationError';
  constructor(message: string, public rawBody: unknown) {
    super(message);
  }
}

export class NewnalServerError extends Error {
  name = 'NewnalServerError';
}
