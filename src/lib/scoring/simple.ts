import { getCurrentDid } from '@/lib/auth';
import { newnal } from '@/lib/newnal/client';
import { topSubscores } from './subscores';
import type { ScoringExperience } from './subscores';
import type { PersonalAIProfile } from '@/lib/newnal/types';
import { llm } from '@/lib/llm';
import { generateText } from 'ai';

// Note: the `enjoyment` subscore is the AI-generated interest-match score.
// In the UI it is displayed as "Interest Match" to disambiguate from the
// user's self-rated enjoyment, which is stored on experiences.metadata.userEnjoyment.
export interface SimplifiedScore {
  forYouScore: number;
  crowdScore: number;
  rationale: string;
  subscores: {
    healthImpact: number;
    valueForMoney: number;
    enjoyment: number;
    socialFit: number;
    scheduleFit: number;
    valuesAlignment: number;
    styleMatch: number;
  };
  subscoreRationales: {
    healthImpact: string;
    valueForMoney: string;
    enjoyment: string;
    socialFit: string;
    scheduleFit: string;
    valuesAlignment: string;
    styleMatch: string;
  };
}

const SUBSCORE_DESCRIPTIONS: Record<string, string> = {
  healthImpact: 'How well this experience aligns with your health goals and wellness',
  valueForMoney: 'Cost value relative to your typical spending patterns',
  enjoyment: 'Category and tags match your interests',
  socialFit: 'How the social setting matches your preferences',
  scheduleFit: 'Whether the timing works with your schedule',
  valuesAlignment: 'How well this experience matches your values',
  styleMatch: 'Aesthetic and style compatibility',
};

export async function scoreExperienceSimple(
  experience: ScoringExperience,
  userDid: string
): Promise<SimplifiedScore> {
  try {
    // Fetch user's Newnal profile
    let profile: PersonalAIProfile | null = null;
    try {
      profile = await newnal.getPersonalAIProfile({ did: userDid });
    } catch (error) {
      console.warn('Could not fetch Newnal profile:', error);
    }

    // Build profile context for the prompt
    const profileContext = profile?.personal_data
      ? JSON.stringify(profile.personal_data, null, 2)
      : 'No profile data available';

    // Build experience context
    const costStr = experience.metadata?.cost ? `$${experience.metadata.cost}` : 'Not specified';
    const socialStr = experience.metadata?.socialShape || 'Not specified';
    const timeStr = experience.metadata?.startTime || 'Not specified';
    const tagsStr = (experience.tags || []).join(', ') || 'No tags';

    // Create scoring prompt
    const scoringPrompt = `You are an AI that scores experiences on 7 dimensions for a personal AI user.

USER PROFILE DATA:
${profileContext}

EXPERIENCE TO SCORE:
- Name: ${experience.name}
- Category: ${experience.category}
- Tags: ${tagsStr}
- Cost: ${costStr}
- Social Setting: ${socialStr}
- Time: ${timeStr}

Score this experience on each dimension (0.0–10.0 scale with one decimal place, where 5.0 is neutral). Use decimals freely — scores like 6.3 or 8.7 are expected and preferred over round numbers.

1. **Health Impact** (0.0–10.0): Assess the objective health impact of the activity itself — ignore the user's personal health goals entirely. Most leisure, social, and dining experiences should score 2–4 since they involve sedentary time, late hours, alcohol, or processed food. Only score 7+ for activities that are inherently physical or health-promoting (e.g. hiking, a gym class, meal prepping). Default toward the lower end.
2. **Value for Money** (0.0–10.0): Is this a good value given the cost and the user's spending habits?
3. **Enjoyment** (0.0–10.0): Does this match the user's interests, hobbies, and entertainment preferences?
4. **Social Fit** (0.0–10.0): Does the social setting match their personality (introvert/extrovert/etc)?
5. **Schedule Fit** (0.0–10.0): Does the timing work with their schedule and sleep patterns?
6. **Values Alignment** (0.0–10.0): Does this align with their values (sustainability, novelty, etc)?
7. **Style Match** (0.0–10.0): Does the aesthetic and style match their preferences?

For each dimension, also write a 1-2 sentence reason that names the specific signal from the user profile or experience that drove the score (e.g. "Your profile flags 7-hour sleep targets and this 10pm dinner pushes against that.").

Return ONLY valid JSON in this exact format (no other text):
{
  "healthImpact": <decimal 0.0-10.0>,
  "healthImpactReason": "<1-2 sentences>",
  "valueForMoney": <decimal 0.0-10.0>,
  "valueForMoneyReason": "<1-2 sentences>",
  "enjoyment": <decimal 0.0-10.0>,
  "enjoymentReason": "<1-2 sentences>",
  "socialFit": <decimal 0.0-10.0>,
  "socialFitReason": "<1-2 sentences>",
  "scheduleFit": <decimal 0.0-10.0>,
  "scheduleFitReason": "<1-2 sentences>",
  "valuesAlignment": <decimal 0.0-10.0>,
  "valuesAlignmentReason": "<1-2 sentences>",
  "styleMatch": <decimal 0.0-10.0>,
  "styleMatchReason": "<1-2 sentences>",
  "reasoning": "<brief explanation of the overall score>"
}`;

    // Call Claude to generate scores
    console.log('[scoring] Calling LLM to score experience:', experience.name);
    let response: any;
    try {
      response = await generateText({
        model: llm.opus,
        prompt: scoringPrompt,
        temperature: 0.3,
      });
    } catch (llmErr) {
      console.error('[scoring] LLM call failed:', llmErr);
      throw llmErr;
    }

    console.log('[scoring] LLM response received:', response.text?.substring(0, 200));

    // Parse the JSON response
    let scoreData: any;
    try {
      scoreData = JSON.parse(response.text);
    } catch (parseErr) {
      console.error('[scoring] Failed to parse response:', response.text);
      throw new Error('Invalid scoring response format');
    }

    // Extract subscores
    const subscores = {
      healthImpact: Math.min(10, Math.max(0, Number(scoreData.healthImpact) || 5)),
      valueForMoney: Math.min(10, Math.max(0, Number(scoreData.valueForMoney) || 5)),
      enjoyment: Math.min(10, Math.max(0, Number(scoreData.enjoyment) || 5)),
      socialFit: Math.min(10, Math.max(0, Number(scoreData.socialFit) || 5)),
      scheduleFit: Math.min(10, Math.max(0, Number(scoreData.scheduleFit) || 5)),
      valuesAlignment: Math.min(10, Math.max(0, Number(scoreData.valuesAlignment) || 5)),
      styleMatch: Math.min(10, Math.max(0, Number(scoreData.styleMatch) || 5)),
    };

    // Calculate composite score (equal-weighted mean)
    const forYouScore = (
      subscores.healthImpact +
      subscores.valueForMoney +
      subscores.enjoyment +
      subscores.socialFit +
      subscores.scheduleFit +
      subscores.valuesAlignment +
      subscores.styleMatch
    ) / 7;

    // Crowd score = slightly smoothed version (closer to 5 for more general appeal)
    const crowdScore = forYouScore * 0.85 + 5 * 0.15;

    // Get top 3 subscores for rationale
    const topThree = topSubscores(subscores, 3);
    const topNames = topThree.map(s => {
      const labels: Record<string, string> = {
        healthImpact: '💚 Health',
        valueForMoney: '💰 Value',
        enjoyment: '😊 Enjoyment',
        socialFit: '👥 Social',
        scheduleFit: '⏰ Schedule',
        valuesAlignment: '✨ Values',
        styleMatch: '🎨 Style',
      };
      return `${labels[s.name]} (${s.score.toFixed(1)})`;
    }).join(', ');

    const rationale = scoreData.reasoning || `Top strengths: ${topNames}.`;

    const reasonOrFallback = (key: string) =>
      typeof scoreData[`${key}Reason`] === 'string' && scoreData[`${key}Reason`].trim()
        ? String(scoreData[`${key}Reason`]).trim()
        : SUBSCORE_DESCRIPTIONS[key] || '';

    return {
      forYouScore: Math.round(forYouScore * 10) / 10,
      crowdScore: Math.round(crowdScore * 10) / 10,
      rationale,
      subscores: {
        healthImpact: Math.round(subscores.healthImpact * 10) / 10,
        valueForMoney: Math.round(subscores.valueForMoney * 10) / 10,
        enjoyment: Math.round(subscores.enjoyment * 10) / 10,
        socialFit: Math.round(subscores.socialFit * 10) / 10,
        scheduleFit: Math.round(subscores.scheduleFit * 10) / 10,
        valuesAlignment: Math.round(subscores.valuesAlignment * 10) / 10,
        styleMatch: Math.round(subscores.styleMatch * 10) / 10,
      },
      subscoreRationales: {
        healthImpact: reasonOrFallback('healthImpact'),
        valueForMoney: reasonOrFallback('valueForMoney'),
        enjoyment: reasonOrFallback('enjoyment'),
        socialFit: reasonOrFallback('socialFit'),
        scheduleFit: reasonOrFallback('scheduleFit'),
        valuesAlignment: reasonOrFallback('valuesAlignment'),
        styleMatch: reasonOrFallback('styleMatch'),
      },
    };
  } catch (error) {
    console.error('[scoring] FULL ERROR:', error instanceof Error ? { message: error.message, stack: error.stack } : error);
    throw error; // Re-throw so the API can return proper error
  }
}
