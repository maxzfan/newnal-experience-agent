'use client';

import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { SubscorePill } from '@/components/subscore-icon';
import { motion } from 'motion/react';

interface Subscore {
  name: string;
  score: number;
  magnitude: number;
}

interface ExperienceCardProps {
  id: string;
  name: string;
  category: string;
  createdAt: Date;
  status: 'pending' | 'streaming' | 'complete' | 'failed' | null;
  compositeScore: number | null;
  topSubscores: Subscore[];
  userEnjoyment?: number;
}

export function ExperienceCard({
  id,
  name,
  category,
  createdAt,
  status,
  compositeScore,
  topSubscores,
  userEnjoyment,
}: ExperienceCardProps) {
  const isAnalyzing = status === 'pending' || status === 'streaming';
  const formattedDate = new Date(createdAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });

  return (
    <Link href={`/experiences/${id}`} className="block">
      <Card
        className="cursor-pointer transition-all hover:translate-y-[-1px] p-4"
        style={{
          background: 'var(--bg-glass)',
          border: '1px solid var(--border-subtle)',
          boxShadow:
            '0 8px 24px -12px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.04)',
          color: 'var(--text-primary)',
        }}
      >
        <div className="space-y-3">
          {/* Header: Name and Category */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <h3
                className="font-semibold text-base leading-tight"
                style={{ color: 'var(--text-primary)' }}
              >
                {name}
              </h3>
              <p
                className="text-xs mt-1"
                style={{ color: 'var(--text-subtle)' }}
              >
                {formattedDate}
              </p>
            </div>
            <span
              className="whitespace-nowrap text-xs px-2 py-0.5 rounded-full"
              style={{
                background: 'rgba(107, 168, 255, 0.12)',
                color: 'var(--accent-blue)',
                border: '1px solid rgba(107, 168, 255, 0.25)',
              }}
            >
              {category}
            </span>
          </div>

          {/* Score Section */}
          {isAnalyzing ? (
            <div className="space-y-2">
              <Skeleton
                className="h-12 w-20 rounded"
                style={{ background: 'rgba(165, 133, 255, 0.12)' }}
              />
              <div
                className="flex items-center gap-2"
                style={{ color: 'var(--text-muted)' }}
              >
                <span className="text-sm">Analyzing</span>
                <motion.div
                  animate={{ opacity: [0.4, 1, 0.4] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                  className="flex gap-1"
                >
                  <span className="text-sm">•</span>
                  <span className="text-sm">•</span>
                  <span className="text-sm">•</span>
                </motion.div>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <div
                className="text-3xl font-bold text-center py-2"
                style={{
                  background:
                    'linear-gradient(135deg, var(--text-primary) 0%, var(--accent-amber) 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                }}
              >
                {compositeScore !== null ? compositeScore.toFixed(1) : '-'}
              </div>
              {/* User enjoyment + top AI subscores */}
              <div className="flex flex-wrap gap-2 justify-center">
                {typeof userEnjoyment === 'number' && (
                  <SubscorePill name="userEnjoyment" score={userEnjoyment} />
                )}
                {topSubscores &&
                  topSubscores.length > 0 &&
                  topSubscores
                    .slice(0, 3)
                    .map((subscore) => (
                      <SubscorePill
                        key={subscore.name}
                        name={subscore.name}
                        score={subscore.score}
                      />
                    ))}
              </div>
            </div>
          )}
        </div>
      </Card>
    </Link>
  );
}
