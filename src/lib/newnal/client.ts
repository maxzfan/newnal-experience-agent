import {
  PersonalAIProfileSchema,
  SearchResponseSchema,
  CircleSimpleResponseSchema,
  CircleTemplateResponseSchema,
  DriveUploadResponseSchema,
  SentCirclesResponseSchema,
  NewnalUnauthorizedError,
  NewnalNotFoundError,
  NewnalRateLimitedError,
  NewnalValidationError,
  NewnalServerError,
  PersonalAIProfile,
  SearchResponse,
  CircleSimpleResponse,
  CircleTemplateResponse,
  DriveUploadResponse,
  SentCirclesResponse,
} from './types';

const API_KEY = process.env.NEWNAL_API_KEY;
const API_BASE = process.env.NEWNAL_API_BASE || 'https://agentplace.newnal.ai';

if (!API_KEY) {
  throw new Error('NEWNAL_API_KEY is not set');
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
  retries = 0
): Promise<T> {
  const url = new URL(path, API_BASE);
  const maxRetries = 3;

  try {
    const options: RequestInit = {
      method,
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/json',
      },
    };

    if (body) {
      options.body = JSON.stringify(body);
    }

    const response = await fetch(url.toString(), options);

    if (response.status === 401) {
      throw new NewnalUnauthorizedError('Unauthorized - invalid API key');
    }

    if (response.status === 404) {
      throw new NewnalNotFoundError('Not found');
    }

    if (response.status === 429) {
      const retryAfter = response.headers.get('Retry-After');
      if (retries < maxRetries) {
        const delay = retryAfter ? parseInt(retryAfter) * 1000 : Math.pow(2, retries) * 1000;
        await new Promise((r) => setTimeout(r, delay));
        return request(method, path, body, retries + 1);
      }
      throw new NewnalRateLimitedError('Rate limited');
    }

    if (response.status >= 500) {
      if (retries < maxRetries) {
        await new Promise((r) => setTimeout(r, Math.pow(2, retries) * 1000));
        return request(method, path, body, retries + 1);
      }
      throw new NewnalServerError('Server error');
    }

    const data = await response.json();
    return data as T;
  } catch (error) {
    if (
      error instanceof NewnalUnauthorizedError ||
      error instanceof NewnalNotFoundError ||
      error instanceof NewnalRateLimitedError ||
      error instanceof NewnalServerError
    ) {
      throw error;
    }
    throw error;
  }
}

export const newnal = {
  async searchPersonalAIs({ query }: { query: string }): Promise<SearchResponse> {
    const data = await request('/api/service-agent/personal-ai/search', 'POST', { query });
    return SearchResponseSchema.parse(data);
  },

  async getPersonalAIProfile({ did }: { did: string }): Promise<PersonalAIProfile> {
    const encoded = encodeURIComponent(did);
    const data = await request(`/api/service-agent/personal-ai/${encoded}`, 'GET');
    return PersonalAIProfileSchema.parse(data);
  },

  async sendSimpleCircle({
    targetDid,
    title,
    textMessage,
    mediaUrl,
  }: {
    targetDid: string;
    title: string;
    textMessage?: string;
    mediaUrl?: string;
  }): Promise<CircleSimpleResponse> {
    const data = await request('/api/service-agent/circle/simple', 'POST', {
      target_personal_ai_did: targetDid,
      circle_title: title,
      text_message: textMessage,
      media_url: mediaUrl,
    });
    return CircleSimpleResponseSchema.parse(data);
  },

  async sendTemplateCircle({
    targetDid,
    title,
    presetKey,
    placeholders,
    circleVoiceUrl,
    backgroundImageUrl,
    backgroundVideoUrl,
  }: {
    targetDid: string;
    title: string;
    presetKey: string;
    placeholders: Record<string, string>;
    circleVoiceUrl?: string;
    backgroundImageUrl?: string;
    backgroundVideoUrl?: string;
  }): Promise<CircleTemplateResponse> {
    const data = await request('/api/service-agent/circle/template', 'POST', {
      target_personal_ai_did: targetDid,
      circle_title: title,
      ui_template_preset_key: presetKey,
      ui_template_placeholders: placeholders,
      circle_title_voice_url: circleVoiceUrl,
      circle_background_image_url: backgroundImageUrl,
      circle_background_video_url: backgroundVideoUrl,
    });
    return CircleTemplateResponseSchema.parse(data);
  },

  async uploadToDrive({
    file,
    relPath,
  }: {
    file: File;
    relPath?: string;
  }): Promise<DriveUploadResponse> {
    const formData = new FormData();
    formData.append('file', file);
    if (relPath) {
      formData.append('rel_path', relPath);
    }

    const response = await fetch(
      new URL('/api/service-agent/drive/upload', API_BASE).toString(),
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${API_KEY}`,
        },
        body: formData,
      }
    );

    if (response.status === 401) {
      throw new NewnalUnauthorizedError('Unauthorized');
    }

    const data = await response.json();
    return DriveUploadResponseSchema.parse(data);
  },

  async listSentCircles({
    page = 1,
    pageSize = 20,
  }: { page?: number; pageSize?: number } = {}): Promise<SentCirclesResponse> {
    const params = new URLSearchParams({
      page: String(page),
      page_size: String(Math.min(pageSize, 100)),
    });
    const data = await request(
      `/api/service-agent/circle/sent?${params.toString()}`,
      'GET'
    );
    return SentCirclesResponseSchema.parse(data);
  },
};
