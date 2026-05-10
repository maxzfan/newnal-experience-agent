/**
 * Experience detail page: /experiences/[id]
 *
 * Server Component that:
 * 1. Fetches the experience and latest scoring run
 * 2. Renders static header with metadata
 * 3. If run is COMPLETE: renders trace from DB statically
 * 4. If run is PENDING/STREAMING: embeds <RateTrace /> for live streaming
 */

import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { getCurrentDid } from '@/lib/auth';
import { getExperienceById, getLatestRunForExperience, getTraceEventsForRun } from '@/db/queries';
import { Card } from '@/components/ui/card';
import { blendedComposite } from '@/lib/scoring/composite';
import { RateTrace } from '@/components/rate-trace';
import { TraceEventRenderer } from '@/components/trace-event-renderer';
import { SubscoresGrid } from '@/components/subscores-grid';
import { ShareButtonWrapper } from '@/components/share-button-wrapper';
import { DeleteExperienceButton } from '@/components/delete-experience-button';

function friendScoreStyle(score: number) {
  const clamped = Math.max(0, Math.min(10, score));
  const hue = (clamped / 10) * 120;
  const lightness = clamped >= 5 ? 45 - (clamped - 5) * 2 : 55 - (5 - clamped) * 1;
  const main = `hsl(${hue}, 70%, ${lightness}%)`;
  const edge = `hsl(${hue}, 75%, ${Math.max(lightness - 12, 22)}%)`;
  return {
    background: `radial-gradient(circle at 30% 30%, ${main} 0%, ${edge} 100%)`,
    boxShadow: `0 1px 3px rgba(0,0,0,0.10), inset 0 0 0 1px ${edge}`,
  };
}

interface ExperiencePageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ runId?: string }>;
}

export default async function ExperiencePage({
  params,
  searchParams,
}: ExperiencePageProps) {
  const { id } = await params;
  const { runId: runIdParam } = await searchParams;

  // Get current user for auth check
  const currentDid = await getCurrentDid();
  if (!currentDid) {
    redirect('/sign-in');
  }

  // Fetch experience
  const experience = await getExperienceById(id);
  if (!experience) {
    notFound();
  }

  // Verify ownership
  if (experience.ownerDid !== currentDid) {
    notFound();
  }

  // Fetch latest scoring run
  const run = await getLatestRunForExperience(id);
  if (!run) {
    notFound();
  }

  // If a specific runId is passed and doesn't match, redirect to latest
  if (runIdParam && parseInt(runIdParam) !== run.id) {
    redirect(`/experiences/${id}`);
  }

  // Fetch trace events for complete runs
  const traceEvents = run.status === 'complete' ? await getTraceEventsForRun(run.id) : [];

  return (
    <div className="min-h-screen p-4" style={{ color: 'var(--text-primary)' }}>
      <div className="max-w-2xl mx-auto">
        {/* Header Section */}
        <div className="mb-6">
          {/* Breadcrumb / Back button + Share */}
          <div className="mb-4 flex items-center justify-between">
            <Link
              href="/"
              className="text-sm"
              style={{ color: 'var(--text-muted)' }}
            >
              ← Back
            </Link>
            {run.status === 'complete' && run.rationale && (
              <ShareButtonWrapper
                experienceName={experience.name}
                rationale={run.rationale}
              />
            )}
          </div>

          {/* Title and Category */}
          <h1
            className="text-3xl mb-2"
            style={{
              color: 'var(--text-primary)',
              fontFamily: 'var(--font-syne), ui-serif, Georgia, serif',
              fontWeight: 500,
              letterSpacing: '-0.01em',
            }}
          >
            {experience.name}
          </h1>
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            <span
              className="text-xs px-2.5 py-0.5 rounded-full"
              style={{
                background: 'rgba(107, 168, 255, 0.12)',
                color: 'var(--accent-blue)',
                border: '1px solid rgba(107, 168, 255, 0.25)',
              }}
            >
              {experience.category}
            </span>
            {experience.tags && experience.tags.length > 0 && (
              <div className="flex gap-1.5 flex-wrap">
                {experience.tags.slice(0, 3).map((tag) => (
                  <span
                    key={tag}
                    className="text-xs px-2 py-0.5 rounded-full"
                    style={{
                      background: 'rgba(165, 133, 255, 0.10)',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--text-muted)',
                    }}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Metadata */}
          {experience.metadata && Object.keys(experience.metadata).length > 0 && (
            <div
              className="text-sm space-y-1"
              style={{ color: 'var(--text-muted)' }}
            >
              {experience.metadata.cost && (
                <div>Cost: ${experience.metadata.cost}</div>
              )}
              {experience.metadata.socialShape && (
                <div>Social: {experience.metadata.socialShape}</div>
              )}
              {experience.metadata.startTime && (
                <div>Time: {experience.metadata.startTime}</div>
              )}
            </div>
          )}
        </div>

        {/* Score Hero Section */}
        {run.status === 'complete' && run.forYouScore !== null && (
          <Card
            className="mb-6 p-6"
            style={{
              background: 'var(--bg-glass)',
              border: '1px solid var(--border-subtle)',
              boxShadow: '0 16px 40px -20px rgba(0, 0, 0, 0.7)',
            }}
          >
            <div className="flex justify-center gap-8 items-center mb-6">
              {/* For You Score (blends user enjoyment when present) */}
              <div className="text-center">
                <div
                  className="text-6xl font-bold mb-2"
                  style={{
                    background:
                      'linear-gradient(135deg, var(--accent-amber) 0%, var(--accent-purple) 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text',
                  }}
                >
                  {(
                    blendedComposite(
                      run.forYouScore,
                      typeof experience.metadata?.userEnjoyment === 'number'
                        ? experience.metadata.userEnjoyment
                        : null
                    ) ?? run.forYouScore
                  ).toFixed(1)}
                </div>
                <div
                  className="text-xs uppercase tracking-wider font-semibold"
                  style={{ color: 'var(--text-muted)' }}
                >
                  For You
                </div>
              </div>

              {/* Crowd Score */}
              {run.crowdScore !== null && (
                <>
                  <div
                    className="h-16 w-px"
                    style={{ background: 'var(--border-subtle)' }}
                  />
                  <div className="text-center">
                    <div
                      className="text-3xl font-bold"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {run.crowdScore.toFixed(1)}
                    </div>
                    <div
                      className="text-xs uppercase tracking-wider font-semibold"
                      style={{ color: 'var(--text-subtle)' }}
                    >
                      Crowd
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Friends' Ratings */}
            <div
              className="pt-4 pb-2"
              style={{ borderTop: '1px solid var(--border-subtle)' }}
            >
              <div
                className="text-xs font-semibold uppercase tracking-wide mb-3"
                style={{ color: 'var(--accent-amber)' }}
              >
                Friends
              </div>
              <div className="flex justify-around">
                {[
                  { name: 'Sarah', score: 8.2 },
                  { name: 'Marcus', score: 7.5 },
                  { name: 'Priya', score: 9.1 },
                ].map(({ name, score }) => (
                  <div key={name} className="flex flex-col items-center gap-1">
                    <div
                      className="w-12 h-12 rounded-full flex items-center justify-center font-semibold text-white"
                      style={friendScoreStyle(score)}
                    >
                      <span
                        className="text-base"
                        style={{ textShadow: '0 1px 1px rgba(0,0,0,0.25)' }}
                      >
                        {score}
                      </span>
                    </div>
                    <span
                      className="text-xs"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {name}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Rationale */}
            {run.rationale && (
              <div
                className="pt-4"
                style={{ borderTop: '1px solid var(--border-subtle)' }}
              >
                <p
                  className="text-sm italic"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {run.rationale}
                </p>
              </div>
            )}
          </Card>
        )}

        {/* Subscores Grid */}
        {run.status === 'complete' && run.subscores && (
          <div className="mb-6">
            <SubscoresGrid
              subscores={run.subscores}
              rationales={run.subscoreRationales || undefined}
              userEnjoyment={
                typeof experience.metadata?.userEnjoyment === 'number'
                  ? experience.metadata.userEnjoyment
                  : undefined
              }
            />
          </div>
        )}

        {/* Trace Section */}
        {run.status === 'complete' && traceEvents.length > 0 ? (
          <Card
            className="p-6"
            style={{
              background: 'var(--bg-glass)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <h2
              className="text-lg font-semibold mb-4"
              style={{ color: 'var(--text-primary)' }}
            >
              Scoring Reasoning
            </h2>
            <div className="space-y-3">
              {traceEvents.map((event) => (
                <TraceEventRenderer key={event.id} event={event} />
              ))}
            </div>
          </Card>
        ) : run.status === 'pending' || run.status === 'streaming' ? (
          <div className="mb-6">
            <RateTrace experienceId={id} runId={run.id} />
          </div>
        ) : null}

        {/* Delete Button */}
        <div className="mt-6 flex justify-center">
          <DeleteExperienceButton experienceId={id} experienceName={experience.name} />
        </div>
      </div>
    </div>
  );
}
