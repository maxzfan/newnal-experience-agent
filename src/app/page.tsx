import { redirect } from 'next/navigation';
import { getCurrentDid } from '@/lib/auth';
import { listExperiencesWithLatestScore } from '@/db/queries';
import { ExperienceCard } from '@/components/experience-card';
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
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px', minHeight: '384px', textAlign: 'center' }}>
            <p style={{ color: '#666', marginBottom: '16px' }}>No experiences yet.</p>
            <Link href="/experiences/new">
              <button style={{
                backgroundColor: 'rgb(37, 99, 235)',
                color: 'white',
                fontWeight: 'bold',
                padding: '12px 24px',
                border: 'none',
                borderRadius: '8px',
                fontSize: '16px',
                cursor: 'pointer',
                boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
              }}>
                Create your first experience
              </button>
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
      <div style={{ position: 'fixed', bottom: '96px', right: '16px', zIndex: 20 }}>
        <Link href="/experiences/new">
          <button style={{
            backgroundColor: 'rgb(37, 99, 235)',
            color: 'white',
            width: '56px',
            height: '56px',
            borderRadius: '50%',
            border: 'none',
            fontSize: '24px',
            fontWeight: 'bold',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
            transition: 'background-color 0.2s'
          }}>
            +
          </button>
        </Link>
        <style>{`
          a:hover button {
            background-color: rgb(29, 78, 216);
          }
        `}</style>
      </div>

    </div>
  );
}
