/**
 * Deterministic subscore functions for experience scoring.
 * Each function takes (profile, experience) and returns a number in [0, 10].
 * Missing data returns 5.0 (neutral), never throws.
 *
 * All functions use clamp01_10(5 + adjustments) pattern where adjustments are ±1, ±2, or ±3.
 */

import type { PersonalAIProfile } from '@/lib/newnal/types';

/**
 * Clamp a value to [0, 10]
 */
function clamp01_10(value: number): number {
  return Math.max(0, Math.min(10, value));
}

/**
 * Type for an experience with required fields for scoring
 */
export interface ScoringExperience {
  name: string;
  category: string;
  tags: string[];
  metadata?: {
    cost?: number; // e.g., 50 (dollars)
    socialShape?: string; // e.g., 'solo', 'pair', 'small_group', 'large_group'
    startTime?: string; // e.g., '18:30' (HH:MM)
    day?: string; // e.g., 'monday', 'thursday'
    aesthetic?: string[]; // e.g., ['minimalist', 'ornate']
    [key: string]: any;
  };
}

/**
 * healthImpact: Health + Diet + Lifestyle vs experience tags
 * Rules:
 * - weight-management goal × fine-dining → −2
 * - fitness-goal × gym → +3
 * - after-10pm × low-sleep → −1
 */
export function healthImpact(profile: PersonalAIProfile, experience: ScoringExperience): number {
  try {
    let adjustment = 0;

    // Extract goals from profile (safe navigation)
    const goals = (profile?.personal_data as any)?.goals?.goals || [];
    const goalsStr = JSON.stringify(goals).toLowerCase();
    const hasWeightManagementGoal = goalsStr.includes('weight') || goalsStr.includes('diet');
    const hasFitnessGoal = goalsStr.includes('fitness') || goalsStr.includes('exercise');

    // Extract experience tags (safe)
    const expTagsStr = (experience.tags || []).join(' ').toLowerCase();
    const isFineDining = expTagsStr.includes('fine-dining') || expTagsStr.includes('restaurant');
    const isGym = expTagsStr.includes('gym') || expTagsStr.includes('fitness');
    const isAfter10pm = experience.metadata?.startTime
      ? parseInt(experience.metadata.startTime.split(':')[0]) >= 22
      : false;

    // Extract health info from profile
    const healthStr = JSON.stringify((profile?.personal_data as any)?.health || {}).toLowerCase();
    const hasLowSleep = healthStr.includes('low') || healthStr.includes('insufficient');

    // Apply rules
    if (hasWeightManagementGoal && isFineDining) adjustment -= 2;
    if (hasFitnessGoal && isGym) adjustment += 3;
    if (isAfter10pm && hasLowSleep) adjustment -= 1;

    return clamp01_10(5 + adjustment);
  } catch {
    return 5.0; // neutral on error
  }
}

/**
 * valueForMoney: Spending.monthly bracket vs cost
 * Rules:
 * - Above-bracket = splurge penalty (−1)
 * - At-bracket = full marks (+1)
 * - Below-bracket = small bonus (+0.5)
 */
export function valueForMoney(profile: PersonalAIProfile, experience: ScoringExperience): number {
  try {
    const cost = experience.metadata?.cost;
    if (cost === undefined || cost === null) return 5.0;

    // Extract monthly spending bracket from profile
    const spending = (profile?.personal_data as any)?.spending?.monthly_bracket;
    if (!spending) return 5.0; // neutral if no bracket data

    const bracket = parseInt(spending.toString());
    let adjustment = 0;

    // Heuristic thresholds: assume cost is in same currency as bracket
    // At-bracket: cost within 80-120% of bracket
    if (cost >= bracket * 0.8 && cost <= bracket * 1.2) {
      adjustment = 1; // full marks
    } else if (cost > bracket * 1.2) {
      adjustment = -1; // above bracket splurge penalty
    } else if (cost < bracket * 0.8) {
      adjustment = 0.5; // below bracket small bonus
    }

    return clamp01_10(5 + adjustment);
  } catch {
    return 5.0;
  }
}

/**
 * enjoyment: Taste + Hobbies + Entertainment vs experience tags
 * Rule: Score = 5 + 1.5×matchCount − 1×conflictCount
 */
export function enjoyment(profile: PersonalAIProfile, experience: ScoringExperience): number {
  try {
    let matchCount = 0;
    let conflictCount = 0;

    // Extract hobbies and interests from profile
    const hobbies = (profile?.personal_data as any)?.hobbies?.hobbies || [];
    const interests = (profile?.personal_data as any)?.interests?.interests || [];
    const entertainment = (profile?.personal_data as any)?.entertainment || {};

    const profileStr = JSON.stringify([hobbies, interests, entertainment]).toLowerCase();
    const expTagsStr = (experience.tags || []).join(' ').toLowerCase();

    // Count matches: common keywords
    const commonKeywords = ['music', 'sports', 'art', 'food', 'travel', 'games', 'movies', 'reading', 'outdoor', 'social'];
    for (const keyword of commonKeywords) {
      if (profileStr.includes(keyword) && expTagsStr.includes(keyword)) {
        matchCount++;
      }
    }

    // Conflict detection: incompatible tags
    const hasQuiet = profileStr.includes('quiet') || profileStr.includes('introvert');
    const isLoud = expTagsStr.includes('loud') || expTagsStr.includes('noisy') || expTagsStr.includes('nightclub');
    if (hasQuiet && isLoud) conflictCount++;

    const adjustment = 1.5 * matchCount - 1 * conflictCount;
    return clamp01_10(5 + adjustment);
  } catch {
    return 5.0;
  }
}

/**
 * socialFit: Social profile + People relationships vs experience.metadata.socialShape
 * Rules:
 * - Extrovert × solo → −2
 * - Introvert × large_group → −2
 * - Intimate-pair pref × pair → +2
 */
export function socialFit(profile: PersonalAIProfile, experience: ScoringExperience): number {
  try {
    const socialShape = experience.metadata?.socialShape || '';
    if (!socialShape) return 5.0;

    let adjustment = 0;

    // Extract personality from profile
    const personalityStr = JSON.stringify((profile?.personal_data as any)?.personality || {}).toLowerCase();
    const isExtrovert = personalityStr.includes('extrovert') || personalityStr.includes('outgoing');
    const isIntrovert = personalityStr.includes('introvert') || personalityStr.includes('shy');

    // Extract people preferences
    const peopleStr = JSON.stringify((profile?.personal_data as any)?.people || {}).toLowerCase();
    const prefersIntimate = peopleStr.includes('intimate') || peopleStr.includes('close');

    // Apply rules
    if (isExtrovert && socialShape === 'solo') adjustment -= 2;
    if (isIntrovert && (socialShape === 'large_group' || socialShape === 'crowd')) adjustment -= 2;
    if (prefersIntimate && socialShape === 'pair') adjustment += 2;

    return clamp01_10(5 + adjustment);
  } catch {
    return 5.0;
  }
}

/**
 * scheduleFit: Schedules + Phone Activity vs startTime + day-of-week
 * Rules:
 * - Typical bedtime 10pm × 10:30pm → −1
 * - Morning person × 7am → +2
 */
export function scheduleFit(profile: PersonalAIProfile, experience: ScoringExperience): number {
  try {
    const startTime = experience.metadata?.startTime;
    if (!startTime) return 5.0;

    let adjustment = 0;

    // Parse start time (HH:MM format)
    const [hoursStr, minutesStr] = startTime.split(':');
    const hour = parseInt(hoursStr);
    if (isNaN(hour)) return 5.0;

    // Extract schedule preferences from profile
    const scheduleStr = JSON.stringify((profile?.personal_data as any)?.schedules || {}).toLowerCase();
    const isMorningPerson = scheduleStr.includes('morning') || scheduleStr.includes('early');

    // Extract sleep info
    const sleepStr = JSON.stringify((profile?.personal_data as any)?.sleep || {}).toLowerCase();
    const typicalBedtime = sleepStr.includes('10') || sleepStr.includes('22'); // 10pm

    // Apply rules
    if (typicalBedtime && hour >= 22 && hour <= 23) adjustment -= 1; // 10pm-midnight
    if (isMorningPerson && hour >= 6 && hour <= 8) adjustment += 2; // 6-8am

    return clamp01_10(5 + adjustment);
  } catch {
    return 5.0;
  }
}

/**
 * valuesAlignment: Values + Character vs experience values tags
 * Rules:
 * - Sustainability × chain → −1
 * - Novelty × experimental → +2
 */
export function valuesAlignment(profile: PersonalAIProfile, experience: ScoringExperience): number {
  try {
    let adjustment = 0;

    // Extract values from profile
    const valuesStr = JSON.stringify((profile?.personal_data as any)?.values || {}).toLowerCase();
    const characterStr = JSON.stringify((profile?.personal_data as any)?.character || {}).toLowerCase();
    const profileStr = (valuesStr + characterStr).toLowerCase();

    // Extract values from experience tags
    const expTagsStr = (experience.tags || []).join(' ').toLowerCase();

    const hasSustainability = profileStr.includes('sustainability') || profileStr.includes('sustainable');
    const isChain = expTagsStr.includes('chain') || expTagsStr.includes('corporate');

    const hasNovelty = profileStr.includes('novelty') || profileStr.includes('adventurous');
    const isExperimental = expTagsStr.includes('experimental') || expTagsStr.includes('new') || expTagsStr.includes('innovative');

    // Apply rules
    if (hasSustainability && isChain) adjustment -= 1;
    if (hasNovelty && isExperimental) adjustment += 2;

    return clamp01_10(5 + adjustment);
  } catch {
    return 5.0;
  }
}

/**
 * styleMatch: Style + Travel + Presence vs aesthetic tags
 * Rules:
 * - Minimalist × ornate → −1
 * - Well-traveled × off-beaten-path → +1
 * - Far-from-cluster → −1
 */
export function styleMatch(profile: PersonalAIProfile, experience: ScoringExperience): number {
  try {
    let adjustment = 0;

    // Extract style preferences from profile
    const styleStr = JSON.stringify((profile?.personal_data as any)?.style || {}).toLowerCase();
    const travelStr = JSON.stringify((profile?.personal_data as any)?.travel || {}).toLowerCase();
    const presenceStr = JSON.stringify((profile?.personal_data as any)?.presence || {}).toLowerCase();

    const profileStr = (styleStr + travelStr + presenceStr).toLowerCase();

    // Extract aesthetic tags from experience
    const aestheticTags = experience.metadata?.aesthetic || [];
    const expAestheticStr = (aestheticTags as string[]).join(' ').toLowerCase();

    const isMinimalist = profileStr.includes('minimalist');
    const isOrnate = expAestheticStr.includes('ornate') || expAestheticStr.includes('elaborate');

    const isWellTraveled = travelStr.includes('traveled') || travelStr.includes('extensive');
    const isOffBeatenPath = expAestheticStr.includes('off-beaten') || expAestheticStr.includes('remote') || expAestheticStr.includes('hidden');

    const isFarFromCluster = experience.metadata?.farFromCluster === true;

    // Apply rules
    if (isMinimalist && isOrnate) adjustment -= 1;
    if (isWellTraveled && isOffBeatenPath) adjustment += 1;
    if (isFarFromCluster) adjustment -= 1;

    return clamp01_10(5 + adjustment);
  } catch {
    return 5.0;
  }
}

/**
 * Weights for each subscore (currently equal-weighted for tuning)
 */
export const WEIGHTS = {
  healthImpact: 1 / 7,
  valueForMoney: 1 / 7,
  enjoyment: 1 / 7,
  socialFit: 1 / 7,
  scheduleFit: 1 / 7,
  valuesAlignment: 1 / 7,
  styleMatch: 1 / 7,
};

/**
 * Subscores object type
 */
export interface Subscores {
  healthImpact: number;
  valueForMoney: number;
  enjoyment: number;
  socialFit: number;
  scheduleFit: number;
  valuesAlignment: number;
  styleMatch: number;
}

/**
 * Compute all subscores for a profile-experience pair
 */
export function computeAllSubscores(profile: PersonalAIProfile, experience: ScoringExperience): Subscores {
  return {
    healthImpact: healthImpact(profile, experience),
    valueForMoney: valueForMoney(profile, experience),
    enjoyment: enjoyment(profile, experience),
    socialFit: socialFit(profile, experience),
    scheduleFit: scheduleFit(profile, experience),
    valuesAlignment: valuesAlignment(profile, experience),
    styleMatch: styleMatch(profile, experience),
  };
}

/**
 * Composite: equal-weighted mean of 7 subscores
 */
export function composite(subscores: Subscores): number {
  const values = Object.values(subscores);
  if (values.length === 0) return 5.0;
  return values.reduce((sum, score) => sum + score, 0) / values.length;
}

/**
 * Top subscores: return top k subscores by |score - 5| magnitude (deviation from neutral)
 */
export interface TopSubscore {
  name: string;
  score: number;
  magnitude: number;
}

export function topSubscores(subscores: Subscores, k: number = 3): TopSubscore[] {
  const entries = Object.entries(subscores).map(([name, score]) => ({
    name,
    score,
    magnitude: Math.abs(score - 5),
  }));

  // Sort by magnitude descending
  entries.sort((a, b) => b.magnitude - a.magnitude);

  // Return top k
  return entries.slice(0, k);
}
