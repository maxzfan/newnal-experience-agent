'use client';

import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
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
}

export function ExperienceCard({
  id,
  name,
  category,
  createdAt,
  status,
  compositeScore,
  topSubscores,
}: ExperienceCardProps) {
  const isAnalyzing = status === 'pending' || status === 'streaming';
  const formattedDate = new Date(createdAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });

  return (
    <Link href={`/experiences/${id}`}>
      <Card className="cursor-pointer hover:shadow-md transition-shadow p-4">
        <div className="space-y-3">
          {/* Header: Name and Category */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1">
              <h3 className="font-semibold text-base leading-tight">{name}</h3>
              <p className="text-xs text-gray-500 mt-1">{formattedDate}</p>
            </div>
            <Badge variant="secondary" className="whitespace-nowrap text-xs">
              {category}
            </Badge>
          </div>

          {/* Score Section */}
          {isAnalyzing ? (
            <div className="space-y-2">
              <Skeleton className="h-12 w-20 rounded" />
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-600">Analyzing</span>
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
              <div className="text-3xl font-bold text-center py-2">
                {compositeScore !== null
                  ? compositeScore.toFixed(1)
                  : '-'}
              </div>
              {/* Top 3 Subscores */}
              {topSubscores && topSubscores.length > 0 && (
                <div className="flex flex-wrap gap-2 justify-center">
                  {topSubscores.slice(0, 3).map((subscore) => (
                    <SubscorePill
                      key={subscore.name}
                      name={subscore.name}
                      score={subscore.score}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </Card>
    </Link>
  );
}
