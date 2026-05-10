import { redirect } from 'next/navigation';
import { getCurrentDid } from '@/lib/auth';
import { listExperiencesWithLatestScore } from '@/db/queries';
import { ExperienceCard } from '@/components/experience-card';
import { BottomTabBar } from '@/components/bottom-tab-bar';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

interface Subscore {
  name: string;
  score: number;
  magnitude: number;
}

export default async function FeedPage() {
  const did = await getCurrentDid();

  // Redirect to sign-in if not authenticated
  if (!did) {
    redirect('/sign-in');
  }

  // Fetch all experiences with their latest scoring runs
  const experiences = await listExperiencesWithLatestScore(did);

  return (
    <div className="flex flex-col min-h-screen pb-20">
      {/* Header */}
      <div className="sticky top-0 bg-white border-b z-10">
        <div className="p-4 space-y-1">
          <h1 className="text-2xl font-bold">LifeScore</h1>
          <p className="text-sm text-gray-600">Experience scoring for your Personal AI</p>
        </div>
      </div>

      {/* Feed Content */}
      <div className="flex-1 overflow-y-auto">
        {experiences.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-6 min-h-96 text-center">
            <p className="text-gray-600 mb-4">No experiences yet.</p>
            <Link href="/experiences/new">
              <Button>Create your first experience</Button>
            </Link>
          </div>
        ) : (
          <div className="p-4 space-y-3">
            {experiences.map(({ experience, latestRun }) => {
              // Parse topSubscores - could be array of strings (subscore names) or structured objects
              let formattedTopSubscores: Subscore[] = [];

              if (latestRun?.topSubscores) {
                const topSubscoresData = typeof latestRun.topSubscores === 'string'
                  ? JSON.parse(latestRun.topSubscores)
                  : latestRun.topSubscores;

                if (Array.isArray(topSubscoresData) && topSubscoresData.length > 0) {
                  const first = topSubscoresData[0];

                  if (typeof first === 'string') {
                    // topSubscores is array of names - look them up in subscores
                    const subscores = latestRun?.subscores
                      ? typeof latestRun.subscores === 'string'
                        ? JSON.parse(latestRun.subscores)
                        : latestRun.subscores
                      : {};

                    formattedTopSubscores = (topSubscoresData as string[]).map((name) => ({
                      name,
                      score: subscores[name] || 5.0,
                      magnitude: Math.abs((subscores[name] || 5.0) - 5),
                    }));
                  } else {
                    // topSubscores is already structured objects
                    formattedTopSubscores = topSubscoresData as Subscore[];
                  }
                }
              }

              return (
                <ExperienceCard
                  key={experience.id}
                  id={experience.id}
                  name={experience.name}
                  category={experience.category}
                  createdAt={experience.createdAt}
                  status={latestRun?.status || null}
                  compositeScore={latestRun?.forYouScore || null}
                  topSubscores={formattedTopSubscores}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* Floating Add Button */}
      <Link
        href="/experiences/new"
        className="fixed bottom-24 right-4 z-20"
      >
        <Button className="rounded-full w-14 h-14 p-0 flex items-center justify-center">
          <span className="text-xl">+</span>
        </Button>
      </Link>

      {/* Bottom Tab Bar */}
      <BottomTabBar />
    </div>
  );
}
