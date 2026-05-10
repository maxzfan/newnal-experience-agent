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
import { Badge } from '@/components/ui/badge';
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
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-4">
      <div className="max-w-2xl mx-auto">
        {/* Header Section */}
        <div className="mb-6">
          {/* Breadcrumb / Back button + Share */}
          <div className="mb-4 flex items-center justify-between">
            <Link href="/" className="text-sm text-slate-600 hover:text-slate-900 underline">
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
          <h1 className="text-3xl font-bold text-slate-900 mb-2">{experience.name}</h1>
          <div className="flex items-center gap-3 mb-4">
            <Badge variant="outline">{experience.category}</Badge>
            {experience.tags && experience.tags.length > 0 && (
              <div className="flex gap-2 flex-wrap">
                {experience.tags.slice(0, 3).map((tag) => (
                  <Badge key={tag} variant="secondary" className="text-xs">
                    {tag}
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {/* Metadata */}
          {experience.metadata && Object.keys(experience.metadata).length > 0 && (
            <div className="text-sm text-slate-600 space-y-1">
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
          <Card className="mb-6 p-6 bg-white shadow-lg">
            <div className="flex justify-center gap-8 items-center mb-6">
              {/* For You Score */}
              <div className="text-center">
                <div className="text-6xl font-bold text-blue-600 mb-2">
                  {run.forYouScore.toFixed(1)}
                </div>
                <div className="text-sm font-medium text-slate-600">For You</div>
              </div>

              {/* Crowd Score */}
              {run.crowdScore !== null && (
                <>
                  <div className="h-16 w-px bg-slate-200" />
                  <div className="text-center">
                    <div className="text-3xl font-bold text-slate-600">
                      {run.crowdScore.toFixed(1)}
                    </div>
                    <div className="text-sm font-medium text-slate-600">Crowd</div>
                  </div>
                </>
              )}
            </div>

            {/* Friends' Ratings */}
            <div className="border-t pt-4 pb-2">
              <div className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-3">Friends</div>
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
                      <span className="text-base" style={{ textShadow: '0 1px 1px rgba(0,0,0,0.25)' }}>{score}</span>
                    </div>
                    <span className="text-xs text-slate-500">{name}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Rationale */}
            {run.rationale && (
              <div className="border-t pt-4">
                <p className="text-sm text-slate-700 italic">{run.rationale}</p>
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
          <Card className="p-6 bg-white">
            <h2 className="text-xl font-semibold text-slate-900 mb-4">Scoring Reasoning</h2>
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
