import { getCurrentDid } from '@/lib/auth';
import {
  getCompleteExperiencesWithScores,
  getCachedInsight,
  cacheInsight,
} from '@/db/queries';
import { generateText } from 'ai';
import { llm } from '@/lib/llm';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { BottomTabBar } from '@/components/bottom-tab-bar';
import Link from 'next/link';

interface GroupedData {
  key: string;
  value: string;
  count: number;
  meanForYou: number;
  meanCrowd: number;
}

interface Insight {
  group: GroupedData;
  text: string;
}

/**
 * Calculate day of week from timestamp
 */
function getDayOfWeek(date: Date): string {
  const days = [
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
  ];
  return days[date.getDay()];
}

/**
 * Group experiences by category, tags, and day-of-week
 */
function groupExperiences(
  experiencesWithScores: Array<{
    experience: { id: string; category: string; tags: string[]; createdAt: Date };
    forYouScore: number;
    crowdScore: number | null;
  }>
) {
  const groupedByCategory: Record<string, GroupedData> = {};
  const groupedByTag: Record<string, GroupedData> = {};
  const groupedByDow: Record<string, GroupedData> = {};

  // Group by category
  for (const item of experiencesWithScores) {
    const category = item.experience.category;

    if (!groupedByCategory[category]) {
      groupedByCategory[category] = {
        key: 'category',
        value: category,
        count: 0,
        meanForYou: 0,
        meanCrowd: 0,
      };
    }

    const group = groupedByCategory[category];
    group.count++;
    group.meanForYou += item.forYouScore;
    if (item.crowdScore !== null) {
      group.meanCrowd += item.crowdScore;
    }
  }

  // Finalize category averages
  for (const group of Object.values(groupedByCategory)) {
    group.meanForYou = group.meanForYou / group.count;
    group.meanCrowd = group.count > 0 ? group.meanCrowd / group.count : 0;
  }

  // Group by tag
  for (const item of experiencesWithScores) {
    for (const tag of item.experience.tags) {
      if (!groupedByTag[tag]) {
        groupedByTag[tag] = {
          key: 'tag',
          value: tag,
          count: 0,
          meanForYou: 0,
          meanCrowd: 0,
        };
      }

      const group = groupedByTag[tag];
      group.count++;
      group.meanForYou += item.forYouScore;
      if (item.crowdScore !== null) {
        group.meanCrowd += item.crowdScore;
      }
    }
  }

  // Finalize tag averages
  for (const group of Object.values(groupedByTag)) {
    group.meanForYou = group.meanForYou / group.count;
    group.meanCrowd = group.count > 0 ? group.meanCrowd / group.count : 0;
  }

  // Group by day of week
  for (const item of experiencesWithScores) {
    const dow = getDayOfWeek(item.experience.createdAt);

    if (!groupedByDow[dow]) {
      groupedByDow[dow] = {
        key: 'dow',
        value: dow,
        count: 0,
        meanForYou: 0,
        meanCrowd: 0,
      };
    }

    const group = groupedByDow[dow];
    group.count++;
    group.meanForYou += item.forYouScore;
    if (item.crowdScore !== null) {
      group.meanCrowd += item.crowdScore;
    }
  }

  // Finalize day-of-week averages
  for (const group of Object.values(groupedByDow)) {
    group.meanForYou = group.meanForYou / group.count;
    group.meanCrowd = group.count > 0 ? group.meanCrowd / group.count : 0;
  }

  return { groupedByCategory, groupedByTag, groupedByDow };
}

/**
 * Calculate overall mean forYou score across all experiences
 */
function calculateOverallMean(
  experiencesWithScores: Array<{ forYouScore: number }>
): number {
  if (experiencesWithScores.length === 0) return 0;
  const sum = experiencesWithScores.reduce((acc, item) => acc + item.forYouScore, 0);
  return sum / experiencesWithScores.length;
}

/**
 * Filter groups with N >= 3 and identify interesting ones (deviation >= 1.0)
 */
function findInterestingGroups(
  groups: Record<string, GroupedData>,
  overallMean: number
): GroupedData[] {
  const interestingGroups: GroupedData[] = [];

  for (const group of Object.values(groups)) {
    // Only consider groups with N >= 3
    if (group.count < 3) continue;

    // Calculate deviation from overall mean
    const deviation = Math.abs(group.meanForYou - overallMean);

    // Mark as interesting if deviation >= 1.0
    if (deviation >= 1.0) {
      interestingGroups.push(group);
    }
  }

  // Sort by deviation (descending) and take top 3
  interestingGroups.sort((a, b) => {
    const devA = Math.abs(a.meanForYou - overallMean);
    const devB = Math.abs(b.meanForYou - overallMean);
    return devB - devA;
  });

  return interestingGroups.slice(0, 3);
}

/**
 * Generate insight for a group using LLM
 */
async function generateInsight(
  did: string,
  group: GroupedData,
  meanScore: number
): Promise<string> {
  // Check cache first
  const cached = await getCachedInsight(did, group.key, group.value);
  if (cached) {
    return cached;
  }

  // Generate new insight
  try {
    const prompt = `Given ${group.count} experiences in ${group.key === 'category' ? 'category' : group.key === 'tag' ? 'tag' : 'day of week'} "${group.value}" with average score ${meanScore.toFixed(1)}/10, generate a 1-2 sentence insight.

Example insights:
- "You consistently rate restaurants highly when they have local sourcing."
- "Morning activities tend to score higher for you than evening ones."
- "Experiences tagged with 'friends' are consistently your highest-rated."

Generate a fresh, specific insight:`;

    const result = await generateText({
      model: llm.sonnet,
      system: 'You generate concise, actionable insights about user preferences. Keep responses to 1-2 sentences. Focus on patterns and what makes these experiences special for the user.',
      prompt,
      maxOutputTokens: 150,
    });

    const insight = result.text.trim();

    // Cache the insight
    await cacheInsight(did, group.key, group.value, insight);

    return insight;
  } catch (error) {
    console.error('Error generating insight:', error);
    return `${group.count} ${group.key === 'category' ? group.value : group.value} experiences with an average score of ${meanScore.toFixed(1)}.`;
  }
}

/**
 * Insights page - shows patterns across user's experiences
 */
export default async function InsightsPage() {
  const did = await getCurrentDid();

  if (!did) {
    return (
      <div className="flex flex-col min-h-screen pb-20">
        <div className="flex-1 flex flex-col items-center justify-center p-4">
          <p className="text-gray-600">Please sign in to view insights</p>
        </div>
        <BottomTabBar />
      </div>
    );
  }

  // Fetch all completed experiences for the user
  const experiencesWithScores = await getCompleteExperiencesWithScores(did);

  // If no completed experiences, show empty state
  if (experiencesWithScores.length === 0) {
    return (
      <div className="flex flex-col min-h-screen pb-20">
        <div className="sticky top-0 bg-white border-b z-10">
          <div className="p-4">
            <h1 className="text-2xl font-bold">Insights</h1>
          </div>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center p-4">
          <p className="text-gray-600 mb-6">
            Log 3+ experiences to start seeing patterns
          </p>
          <Link href="/experiences/new">
            <Button>Create your first experience</Button>
          </Link>
        </div>
        <BottomTabBar />
      </div>
    );
  }

  // Group experiences
  const { groupedByCategory, groupedByTag, groupedByDow } =
    groupExperiences(experiencesWithScores);

  // Calculate overall mean
  const overallMean = calculateOverallMean(experiencesWithScores);

  // Find interesting groups across all grouping strategies
  const interestingByCategory = findInterestingGroups(
    groupedByCategory,
    overallMean
  );
  const interestingByTag = findInterestingGroups(groupedByTag, overallMean);
  const interestingByDow = findInterestingGroups(groupedByDow, overallMean);

  // Combine and sort by deviation
  const allInterestingGroups = [
    ...interestingByCategory,
    ...interestingByTag,
    ...interestingByDow,
  ];

  allInterestingGroups.sort((a, b) => {
    const devA = Math.abs(a.meanForYou - overallMean);
    const devB = Math.abs(b.meanForYou - overallMean);
    return devB - devA;
  });

  const topInterestingGroups = allInterestingGroups.slice(0, 3);

  // If no interesting groups found, show empty state
  if (topInterestingGroups.length === 0) {
    return (
      <div className="flex flex-col min-h-screen pb-20">
        <div className="sticky top-0 bg-white border-b z-10">
          <div className="p-4">
            <h1 className="text-2xl font-bold">Insights</h1>
          </div>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center p-4">
          <p className="text-gray-600">
            Log 3+ experiences in a category to start seeing patterns
          </p>
        </div>
        <BottomTabBar />
      </div>
    );
  }

  // Generate insights for each interesting group
  const insights: Insight[] = await Promise.all(
    topInterestingGroups.map(async (group) => ({
      group,
      text: await generateInsight(did, group, group.meanForYou),
    }))
  );

  return (
    <div className="flex flex-col min-h-screen pb-20">
      <div className="sticky top-0 bg-white border-b z-10">
        <div className="p-4">
          <h1 className="text-2xl font-bold">Insights</h1>
        </div>
      </div>

      <div className="flex-1 p-4">
        <div className="space-y-4">
          {insights.map((insight, idx) => (
            <Card key={idx} className="border-[1.5px]">
              <CardHeader>
                <CardTitle className="text-lg">
                  {insight.group.key === 'category'
                    ? `Category: ${insight.group.value}`
                    : insight.group.key === 'tag'
                      ? `Tag: ${insight.group.value}`
                      : `Day: ${insight.group.value}`}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700">{insight.text}</p>
              </CardContent>
              <CardFooter className="text-sm text-gray-500 pt-0">
                {insight.group.count} experiences in{' '}
                {insight.group.key === 'category'
                  ? insight.group.value
                  : insight.group.key === 'tag'
                    ? `#${insight.group.value}`
                    : insight.group.value}{' '}
                (avg score {insight.group.meanForYou.toFixed(1)}/10)
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>

      <BottomTabBar />
    </div>
  );
}
