import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { getCurrentDid } from '@/lib/auth';
import { listExperiencesWithLatestScore } from '@/db/queries';
import { ExperienceCard } from '@/components/experience-card';
import { OmniHeader } from '@/components/omni-header';
import { RateLatestExperienceCard } from '@/components/rate-latest-experience-card';
import { RecommendedTonightCard } from '@/components/recommended-tonight-card';
import { blendedComposite } from '@/lib/scoring/composite';

interface Subscore {
  name: string;
  score: number;
  magnitude: number;
}

const DEFAULT_USER_ENJOYMENT = 5.0;

export default async function FeedPage() {
  const did = await getCurrentDid();
  if (!did) {
    redirect('/sign-in');
  }

  const experiences = await listExperiencesWithLatestScore(did);
  const [latest] = experiences;

  return (
    <div className="relative flex flex-col min-h-full pb-4" style={{ background: 'var(--bg-base)' }}>
      <OmniHeader />

      <div className="flex-1 px-4 pb-4 space-y-4">
        {latest ? (
          <RateLatestExperienceCard
            experienceId={latest.experience.id}
            name={latest.experience.name}
            formattedDate={formatDate(latest.experience.createdAt)}
            locationLabel={deriveLocationLabel(latest.experience.metadata)}
            initialEnjoyment={readUserEnjoyment(latest.experience.metadata)}
          />
        ) : (
          <EmptyHero />
        )}

        {experiences.length > 0 && (
          <div className="space-y-3 pt-1">
            <SectionLabel>Your experiences</SectionLabel>
            {experiences.map(({ experience, latestRun }) => {
              const userEnj =
                typeof experience.metadata?.userEnjoyment === 'number'
                  ? experience.metadata.userEnjoyment
                  : undefined;
              return (
                <ExperienceCard
                  key={experience.id}
                  id={experience.id}
                  name={experience.name}
                  category={experience.category}
                  createdAt={experience.createdAt}
                  status={latestRun?.status || null}
                  compositeScore={blendedComposite(
                    latestRun?.forYouScore ?? null,
                    userEnj ?? null
                  )}
                  topSubscores={formatTopSubscores(latestRun)}
                  userEnjoyment={userEnj}
                  imageUrl={typeof experience.metadata?.imageUrl === 'string' ? experience.metadata.imageUrl : undefined}
                />
              );
            })}
          </div>
        )}

        <RecommendedTonightCard />
      </div>

      <FloatingAddButton />
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="text-[10px] uppercase tracking-[0.18em] font-semibold pl-1"
      style={{ color: 'var(--text-subtle)' }}
    >
      {children}
    </div>
  );
}

function EmptyHero() {
  return (
    <section
      className="rounded-2xl p-6 text-center"
      style={{
        background: 'var(--bg-glass)',
        border: '1px solid var(--border-subtle)',
      }}
    >
      <p className="mb-4" style={{ color: 'var(--text-muted)' }}>
        No experiences yet. Add your first to start scoring.
      </p>
      <Link
        href="/experiences/new"
        className="inline-block px-5 py-3 rounded-full font-semibold text-sm"
        style={{
          background:
            'linear-gradient(135deg, var(--accent-amber) 0%, var(--accent-purple) 100%)',
          color: '#0c0820',
          boxShadow: '0 0 20px rgba(245, 168, 107, 0.45)',
        }}
      >
        Create your first experience
      </Link>
    </section>
  );
}

function FloatingAddButton() {
  return (
    <div className="sticky bottom-5 z-40 flex justify-end pr-5 pointer-events-none">
      <Link
        href="/experiences/new"
        aria-label="New experience"
        className="pointer-events-auto flex items-center justify-center rounded-full"
        style={{
          width: 52,
          height: 52,
          background:
            'linear-gradient(135deg, var(--accent-amber) 0%, var(--accent-purple) 100%)',
          color: '#0c0820',
          boxShadow:
            '0 0 24px rgba(245, 168, 107, 0.55), 0 8px 16px rgba(0, 0, 0, 0.5)',
        }}
      >
        <Plus size={22} strokeWidth={2.5} />
      </Link>
    </div>
  );
}

function formatDate(d: Date | string): string {
  return new Date(d).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function readUserEnjoyment(
  metadata: Record<string, any> | null | undefined
): number {
  const v = metadata?.userEnjoyment;
  if (typeof v === 'number' && Number.isFinite(v)) {
    return Math.max(0, Math.min(10, v));
  }
  return DEFAULT_USER_ENJOYMENT;
}

function deriveLocationLabel(
  metadata: Record<string, any> | null | undefined
): string | undefined {
  const shape = metadata?.socialShape;
  if (typeof shape !== 'string' || !shape) return undefined;
  const labels: Record<string, string> = {
    solo: 'Solo',
    pair: 'With one other',
    small_group: 'Small group',
    large_group: 'Large group',
  };
  return labels[shape] ?? shape;
}

function formatTopSubscores(latestRun: any): Subscore[] {
  if (!latestRun?.topSubscores) return [];

  const topSubscoresData =
    typeof latestRun.topSubscores === 'string'
      ? JSON.parse(latestRun.topSubscores)
      : latestRun.topSubscores;

  if (!Array.isArray(topSubscoresData) || topSubscoresData.length === 0) {
    return [];
  }

  const first = topSubscoresData[0];
  if (typeof first === 'string') {
    const subscores = latestRun?.subscores
      ? typeof latestRun.subscores === 'string'
        ? JSON.parse(latestRun.subscores)
        : latestRun.subscores
      : {};
    return (topSubscoresData as string[]).map((name) => ({
      name,
      score: subscores[name] || 5.0,
      magnitude: Math.abs((subscores[name] || 5.0) - 5),
    }));
  }
  return topSubscoresData as Subscore[];
}
