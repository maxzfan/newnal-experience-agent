import { describe, it, expect } from 'vitest';
import {
  healthImpact,
  valueForMoney,
  enjoyment,
  socialFit,
  scheduleFit,
  valuesAlignment,
  styleMatch,
  composite,
  topSubscores,
  computeAllSubscores,
  type ScoringExperience,
  type Subscores,
} from './subscores';
import type { PersonalAIProfile } from '@/lib/newnal/types';

// Mock profile fixtures
const mockProfileFitness: PersonalAIProfile = {
  personal_data: {
    basic: { info: { name: 'Fitness Enthusiast' } },
    goals: {
      goals: ['fitness-goal', 'health'],
    },
    health: {
      activity: 'high',
    },
  },
} as any;

const mockProfileSedentary: PersonalAIProfile = {
  personal_data: {
    basic: { info: { name: 'Sedentary Person' } },
    goals: {
      goals: ['relaxation'],
    },
    health: {
      sleep: 'low',
    },
  },
} as any;

const mockProfileMinimal: PersonalAIProfile = {
  personal_data: {
    basic: { info: { name: 'Minimal Profile' } },
  },
} as any;

// Mock experience fixtures
const gymExperience: ScoringExperience = {
  name: 'Morning Gym Session',
  category: 'fitness',
  tags: ['gym', 'fitness', 'exercise'],
  metadata: {
    cost: 50,
    startTime: '07:00',
    socialShape: 'solo',
  },
};

const fineDiningExperience: ScoringExperience = {
  name: 'Fine Dining',
  category: 'food',
  tags: ['fine-dining', 'restaurant', 'expensive'],
  metadata: {
    cost: 150,
    startTime: '22:30',
    socialShape: 'pair',
  },
};

const minimalExperience: ScoringExperience = {
  name: 'Minimal Data Experience',
  category: 'other',
  tags: [],
  metadata: {},
};

describe('subscores', () => {
  describe('healthImpact', () => {
    it('should return high score for fitness goal + gym', () => {
      const score = healthImpact(mockProfileFitness, gymExperience);
      expect(score).toBeGreaterThan(7); // +3 adjustment
    });

    it('should return low score for missing data', () => {
      const score = healthImpact(mockProfileMinimal, minimalExperience);
      expect(score).toBe(5.0); // neutral
    });

    it('should penalize late-night with low sleep', () => {
      const score = healthImpact(mockProfileSedentary, fineDiningExperience);
      expect(score).toBeLessThan(5.0); // has late-night -1 adjustment
    });
  });

  describe('valueForMoney', () => {
    it('should score well when cost is within bracket', () => {
      const profile: PersonalAIProfile = {
        personal_data: {
          basic: { info: { name: 'Budget Conscious' } },
          spending: { monthly_bracket: 60 },
        },
      } as any;
      const exp: ScoringExperience = {
        name: 'Reasonable Meal',
        category: 'food',
        tags: ['meal'],
        metadata: { cost: 50 },
      };
      const score = valueForMoney(profile, exp);
      expect(score).toBeGreaterThan(5.5); // within bracket
    });

    it('should return neutral when no cost data', () => {
      const score = valueForMoney(mockProfileMinimal, minimalExperience);
      expect(score).toBe(5.0);
    });

    it('should penalize splurge above bracket', () => {
      const profile: PersonalAIProfile = {
        personal_data: {
          basic: { info: { name: 'Budget Conscious' } },
          spending: { monthly_bracket: 50 },
        },
      } as any;
      const exp: ScoringExperience = {
        name: 'Expensive Dinner',
        category: 'food',
        tags: ['meal'],
        metadata: { cost: 150 },
      };
      const score = valueForMoney(profile, exp);
      expect(score).toBeLessThan(5.0); // above bracket penalty
    });
  });

  describe('enjoyment', () => {
    it('should score high with matching interests', () => {
      const profile: PersonalAIProfile = {
        personal_data: {
          basic: { info: { name: 'Music Lover' } },
          hobbies: { hobbies: ['music', 'concerts', 'festivals'] },
          interests: { interests: ['live music'] },
        },
      } as any;
      const exp: ScoringExperience = {
        name: 'Concert',
        category: 'entertainment',
        tags: ['music', 'live', 'festival'],
      };
      const score = enjoyment(profile, exp);
      expect(score).toBeGreaterThan(5.5); // multiple matches
    });

    it('should return neutral with no data', () => {
      const score = enjoyment(mockProfileMinimal, minimalExperience);
      expect(score).toBe(5.0);
    });

    it('should penalize conflicting preferences', () => {
      const profile: PersonalAIProfile = {
        personal_data: {
          basic: { info: { name: 'Quiet Person' } },
          personality: { style: 'introvert', quiet: true },
        },
      } as any;
      const exp: ScoringExperience = {
        name: 'Nightclub',
        category: 'entertainment',
        tags: ['nightclub', 'loud', 'music', 'dance'],
      };
      const score = enjoyment(profile, exp);
      expect(score).toBeLessThanOrEqual(5.0); // conflict penalty
    });
  });

  describe('socialFit', () => {
    it('should penalize extrovert with solo activity', () => {
      const profile: PersonalAIProfile = {
        personal_data: {
          basic: { info: { name: 'Extrovert' } },
          personality: { style: 'extrovert', outgoing: true },
        },
      } as any;
      const exp: ScoringExperience = {
        name: 'Solo Activity',
        category: 'personal',
        tags: ['solo', 'alone'],
        metadata: { socialShape: 'solo' },
      };
      const score = socialFit(profile, exp);
      expect(score).toBeLessThan(5.0); // -2 penalty
    });

    it('should reward intimate pair preference with pair activity', () => {
      const profile: PersonalAIProfile = {
        personal_data: {
          basic: { info: { name: 'Couple' } },
          people: { preference: 'intimate', close: true },
        },
      } as any;
      const exp: ScoringExperience = {
        name: 'Date Night',
        category: 'social',
        tags: ['date', 'intimate'],
        metadata: { socialShape: 'pair' },
      };
      const score = socialFit(profile, exp);
      expect(score).toBeGreaterThanOrEqual(7); // +2 bonus
    });

    it('should return neutral when no social shape', () => {
      const score = socialFit(mockProfileMinimal, minimalExperience);
      expect(score).toBe(5.0);
    });
  });

  describe('scheduleFit', () => {
    it('should reward morning person with early activity', () => {
      const profile: PersonalAIProfile = {
        personal_data: {
          basic: { info: { name: 'Morning Person' } },
          schedules: { preference: 'morning', early: true },
        },
      } as any;
      const exp: ScoringExperience = {
        name: 'Early Run',
        category: 'fitness',
        tags: ['exercise'],
        metadata: { startTime: '07:00' },
      };
      const score = scheduleFit(profile, exp);
      expect(score).toBeGreaterThanOrEqual(7); // +2 bonus
    });

    it('should return neutral when no start time', () => {
      const score = scheduleFit(mockProfileMinimal, minimalExperience);
      expect(score).toBe(5.0);
    });

    it('should penalize late-night for people with 10pm bedtime', () => {
      const profile: PersonalAIProfile = {
        personal_data: {
          basic: { info: { name: 'Early Sleeper' } },
          sleep: { typical_bedtime: '10pm', '22': true },
        },
      } as any;
      const exp: ScoringExperience = {
        name: 'Late Night Event',
        category: 'social',
        tags: ['evening'],
        metadata: { startTime: '22:30' },
      };
      const score = scheduleFit(profile, exp);
      expect(score).toBeLessThan(5.0); // -1 penalty
    });
  });

  describe('valuesAlignment', () => {
    it('should penalize sustainability person visiting chain restaurant', () => {
      const profile: PersonalAIProfile = {
        personal_data: {
          basic: { info: { name: 'Eco Person' } },
          values: { sustainability: true },
        },
      } as any;
      const exp: ScoringExperience = {
        name: 'Chain Restaurant',
        category: 'food',
        tags: ['chain', 'corporate', 'fast-food'],
      };
      const score = valuesAlignment(profile, exp);
      expect(score).toBeLessThan(5.0); // -1 penalty
    });

    it('should reward novelty-seeker with experimental activity', () => {
      const profile: PersonalAIProfile = {
        personal_data: {
          basic: { info: { name: 'Adventurer' } },
          values: { novelty: true, adventurous: true },
        },
      } as any;
      const exp: ScoringExperience = {
        name: 'Experimental Cuisine',
        category: 'food',
        tags: ['experimental', 'innovative', 'new'],
      };
      const score = valuesAlignment(profile, exp);
      expect(score).toBeGreaterThanOrEqual(7); // +2 bonus
    });

    it('should return neutral with no data', () => {
      const score = valuesAlignment(mockProfileMinimal, minimalExperience);
      expect(score).toBe(5.0);
    });
  });

  describe('styleMatch', () => {
    it('should penalize minimalist with ornate aesthetic', () => {
      const profile: PersonalAIProfile = {
        personal_data: {
          basic: { info: { name: 'Minimalist' } },
          style: { minimalist: true },
        },
      } as any;
      const exp: ScoringExperience = {
        name: 'Ornate Palace',
        category: 'travel',
        tags: ['palace'],
        metadata: { aesthetic: ['ornate', 'elaborate'] },
      };
      const score = styleMatch(profile, exp);
      expect(score).toBeLessThan(5.0); // -1 penalty
    });

    it('should reward well-traveled with off-beaten-path', () => {
      const profile: PersonalAIProfile = {
        personal_data: {
          basic: { info: { name: 'Traveler' } },
          travel: { experience: 'extensive', traveled: true },
        },
      } as any;
      const exp: ScoringExperience = {
        name: 'Hidden Gem',
        category: 'travel',
        tags: ['travel'],
        metadata: { aesthetic: ['off-beaten-path', 'remote'] },
      };
      const score = styleMatch(profile, exp);
      expect(score).toBeGreaterThan(5.5); // +1 bonus
    });

    it('should return neutral with no data', () => {
      const score = styleMatch(mockProfileMinimal, minimalExperience);
      expect(score).toBe(5.0);
    });
  });

  describe('composite', () => {
    it('should compute equal-weighted mean of subscores', () => {
      const subscores: Subscores = {
        healthImpact: 6,
        valueForMoney: 7,
        enjoyment: 4,
        socialFit: 5,
        scheduleFit: 5,
        valuesAlignment: 5,
        styleMatch: 6,
      };
      const mean = composite(subscores);
      expect(mean).toBeCloseTo(5.43, 1); // (6+7+4+5+5+5+6) / 7
    });

    it('should handle all neutral subscores', () => {
      const subscores: Subscores = {
        healthImpact: 5,
        valueForMoney: 5,
        enjoyment: 5,
        socialFit: 5,
        scheduleFit: 5,
        valuesAlignment: 5,
        styleMatch: 5,
      };
      const mean = composite(subscores);
      expect(mean).toBe(5.0);
    });
  });

  describe('topSubscores', () => {
    it('should return top 3 by magnitude', () => {
      const subscores: Subscores = {
        healthImpact: 8, // magnitude 3
        valueForMoney: 5, // magnitude 0
        enjoyment: 2, // magnitude 3
        socialFit: 4, // magnitude 1
        scheduleFit: 9, // magnitude 4 (highest)
        valuesAlignment: 5, // magnitude 0
        styleMatch: 6, // magnitude 1
      };
      const top = topSubscores(subscores, 3);
      expect(top.length).toBe(3);
      expect(top[0].name).toBe('scheduleFit'); // magnitude 4
      expect(top[1].name).toMatch(/healthImpact|enjoyment/); // both magnitude 3
      expect(top[0].magnitude).toBeGreaterThanOrEqual(top[1].magnitude);
    });

    it('should return fewer than k if subscores has fewer items', () => {
      const subscores: Subscores = {
        healthImpact: 8,
        valueForMoney: 5,
        enjoyment: 2,
        socialFit: 4,
        scheduleFit: 9,
        valuesAlignment: 5,
        styleMatch: 6,
      };
      const top = topSubscores(subscores, 10);
      expect(top.length).toBe(7); // all subscores
    });
  });

  describe('computeAllSubscores', () => {
    it('should compute all 7 subscores for a profile-experience pair', () => {
      const subscores = computeAllSubscores(mockProfileFitness, gymExperience);
      expect(subscores).toHaveProperty('healthImpact');
      expect(subscores).toHaveProperty('valueForMoney');
      expect(subscores).toHaveProperty('enjoyment');
      expect(subscores).toHaveProperty('socialFit');
      expect(subscores).toHaveProperty('scheduleFit');
      expect(subscores).toHaveProperty('valuesAlignment');
      expect(subscores).toHaveProperty('styleMatch');
      // All should be in [0, 10]
      Object.values(subscores).forEach((score) => {
        expect(score).toBeGreaterThanOrEqual(0);
        expect(score).toBeLessThanOrEqual(10);
      });
    });

    it('should return 5.0 for all subscores with minimal profile and experience', () => {
      const subscores = computeAllSubscores(mockProfileMinimal, minimalExperience);
      Object.values(subscores).forEach((score) => {
        expect(score).toBe(5.0);
      });
    });

    it('should handle real-world scenario: fitness enthusiast at gym', () => {
      const subscores = computeAllSubscores(mockProfileFitness, gymExperience);
      // gym should have high healthImpact (fitness goal + gym = +3)
      expect(subscores.healthImpact).toBeGreaterThan(7);
      // early morning should reward morning person... but no schedule data in fixture
      // cost 50 needs spending bracket to evaluate
      // social solo might not be ideal if extrovert, but no personality data
    });
  });
});
