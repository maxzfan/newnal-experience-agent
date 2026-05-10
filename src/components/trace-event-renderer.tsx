'use client';

/**
 * TraceEventRenderer: Renders a single trace event from the database
 *
 * Handles trace event states:
 * - pending: waiting to execute
 * - running: tool is executing
 * - complete: tool execution finished
 * - failed: tool execution failed
 */

import { motion } from 'motion/react';

interface TraceEvent {
  id: number;
  runId: number;
  stepIndex: number;
  toolName: string | null;
  toolInput: Record<string, any> | null;
  toolOutput: Record<string, any> | null;
  state: 'pending' | 'running' | 'complete' | 'failed';
  text: string | null;
  emittedAt: Date;
}

interface TraceEventRendererProps {
  event: TraceEvent;
}

function getToolDisplay(
  toolName: string | null,
  state: string,
  toolInput?: Record<string, any> | null,
  toolOutput?: Record<string, any> | null,
  text?: string | null
) {
  // Text events (model reasoning)
  if (text && !toolName) {
    return {
      icon: '💭',
      message: text,
      type: 'text',
    };
  }

  // Tool events
  const isComplete = state === 'complete';

  switch (toolName) {
    case 'get_self_profile':
      if (!isComplete) {
        return { icon: '👤', message: 'Reading your profile…', type: 'tool' };
      }
      const selfProfile = toolOutput?.profile;
      const selfName = selfProfile?.user_did || 'You';
      const selfTopCategories =
        selfProfile?.personal_data?.interests?.interests?.slice(0, 3) || [];
      return {
        icon: '✓',
        message: `Read: ${selfName} (${selfTopCategories.join(', ') || 'profile loaded'})`,
        type: 'tool',
      };

    case 'search_similar_ais':
      if (!isComplete) {
        return { icon: '🔍', message: 'Searching Newnal Universe…', type: 'tool' };
      }
      const searchResult = toolOutput?.results || [];
      const count = searchResult.length || 0;
      return {
        icon: '✓',
        message: `Found ${count} similar AIs`,
        type: 'tool',
      };

    case 'get_profile':
      if (!isComplete) {
        const did = toolInput?.did || 'AI';
        return { icon: '👤', message: `Reading ${did}'s profile…`, type: 'tool' };
      }
      const aiProfile = toolOutput?.profile;
      const aiName = aiProfile?.user_did?.split(':').pop() || 'AI';
      return {
        icon: '✓',
        message: `Read: ${aiName}'s profile`,
        type: 'tool',
      };

    case 'compute_subscores':
      if (!isComplete) {
        return { icon: '📊', message: 'Computing subscores…', type: 'tool' };
      }
      const subscoredData = toolOutput?.subscores || {};
      const subscoredCount = Object.keys(subscoredData).length;
      return {
        icon: '✓',
        message: `Computed ${subscoredCount} subscores`,
        type: 'tool',
      };

    case 'submit_final_score':
      if (!isComplete) {
        return { icon: '📝', message: 'Finalizing score…', type: 'tool' };
      }
      const forYou = toolInput?.forYou;
      const crowd = toolInput?.crowd;
      return {
        icon: '✓',
        message: `Final score: ${forYou?.toFixed(1)} (you) · ${crowd?.toFixed(1)} (crowd)`,
        type: 'tool',
      };

    default:
      return {
        icon: state === 'complete' ? '✓' : '⚙️',
        message: `${toolName} - ${state}`,
        type: 'tool',
      };
  }
}

export function TraceEventRenderer({ event }: TraceEventRendererProps) {
  const { toolName, state, toolInput, toolOutput, text } = event;
  const isComplete = state === 'complete';
  const isFailed = state === 'failed';

  const display = getToolDisplay(toolName, state, toolInput, toolOutput, text);

  const bgColor = isFailed
    ? 'bg-red-50 border-red-200 text-red-800'
    : isComplete
      ? 'bg-green-50 border-green-200 text-green-800'
      : 'bg-blue-50 border-blue-200 text-blue-800';

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.3 }}
      className={`p-3 rounded-lg border text-sm ${bgColor}`}
    >
      <div className="flex items-start gap-2">
        <span className="text-lg flex-shrink-0">{display.icon}</span>
        <div className="flex-1">
          <div className="font-medium">{display.message}</div>
          {/* Show input args for tool calls if debugging needed */}
          {toolInput && Object.keys(toolInput).length > 0 && (
            <div className="text-xs opacity-70 mt-1">
              Input: {Object.entries(toolInput)
                .map(
                  ([k, v]) =>
                    `${k}: ${typeof v === 'string' ? v : JSON.stringify(v).slice(0, 20)}`
                )
                .join(' • ')}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
