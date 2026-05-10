'use client';

/**
 * RateTrace: Live streaming trace component for pending/streaming scoring runs
 *
 * Uses @ai-sdk/react useChat to stream events from /api/score
 * Renders tool calls, results, and text with motion animations
 */

import { useEffect, useRef, useState } from 'react';
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport } from 'ai';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'motion/react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { TraceMessageRenderer } from '@/components/trace-message-renderer';

interface RateTraceProps {
  experienceId: string;
  runId: number;
}

export function RateTrace({ experienceId, runId }: RateTraceProps) {
  const router = useRouter();
  const kickedRef = useRef(false);
  const [isSettled, setIsSettled] = useState(false);

  const { messages, sendMessage, status, error } = useChat({
    transport: new DefaultChatTransport({
      api: '/api/score',
      body: {
        experienceId,
        runId,
      },
    }),
  });

  // Kick off scoring on mount (once)
  useEffect(() => {
    if (!kickedRef.current) {
      kickedRef.current = true;
      // Use append or send depending on the version
      // sendMessage expects { role, content } for useChat
      sendMessage({ role: 'user', content: 'Score this experience.' } as any);
    }
  }, [sendMessage]);

  // Monitor when scoring completes (status becomes ready after streaming)
  useEffect(() => {
    if (status === 'ready' && messages.length > 0) {
      // Check if we have a tool invocation for submit_final_score
      let hasSubmittedScore = false;

      for (const message of messages) {
        if ((message as any).toolInvocations) {
          for (const invocation of (message as any).toolInvocations) {
            if (
              invocation.toolName === 'submit_final_score' &&
              (invocation.state === 'result' || invocation.state === 'single-step-result')
            ) {
              hasSubmittedScore = true;
              break;
            }
          }
        }
      }

      if (hasSubmittedScore) {
        // Small delay to ensure DB is written, then refresh
        setTimeout(() => {
          setIsSettled(true);
          // Refresh the page to show static state from DB
          router.refresh();
        }, 500);
      }
    }
  }, [status, messages, router]);

  if (error) {
    return (
      <Card className="p-6 bg-white border-red-200">
        <div className="text-sm font-medium text-red-700 mb-2">Error during scoring</div>
        <div className="text-xs text-red-600">{error.message}</div>
        <Button onClick={() => router.refresh()} className="mt-4">
          Retry
        </Button>
      </Card>
    );
  }

  return (
    <Card className="p-6 bg-white">
      <h2 className="text-xl font-semibold text-slate-900 mb-4">
        {isSettled ? 'Scoring Complete' : 'Scoring in Progress...'}
      </h2>

      <div className="space-y-3">
        <AnimatePresence mode="popLayout">
          {messages.map((message, messageIndex) => (
            <TraceMessageRenderer
              key={`${messageIndex}-${message.id}`}
              message={message}
              index={messageIndex}
            />
          ))}
        </AnimatePresence>

        {status === 'streaming' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex items-center gap-2 text-sm text-slate-500 mt-4"
          >
            <div className="flex gap-1">
              <motion.div
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 0.6, repeat: Infinity, delay: 0 }}
                className="w-2 h-2 bg-blue-500 rounded-full"
              />
              <motion.div
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 0.6, repeat: Infinity, delay: 0.2 }}
                className="w-2 h-2 bg-blue-500 rounded-full"
              />
              <motion.div
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 0.6, repeat: Infinity, delay: 0.4 }}
                className="w-2 h-2 bg-blue-500 rounded-full"
              />
            </div>
            <span>Thinking...</span>
          </motion.div>
        )}
      </div>
    </Card>
  );
}
