'use client';

/**
 * ToolTraceRenderer: Renders individual tool calls and results with animations
 *
 * Handles different tool types:
 * - get_self_profile
 * - search_similar_ais
 * - get_profile
 * - compute_subscores
 * - submit_final_score
 */

import { motion } from 'motion/react';

interface ToolInvocation {
  id: string;
  state: 'partial-call' | 'call' | 'result' | 'single-step-result';
  toolName: string;
  toolCallId?: string;
  args?: Record<string, any>;
  result?: any;
}

interface ToolTraceRendererProps {
  invocation: ToolInvocation;
}

function getToolDisplay(toolName: string, state: string, args?: Record<string, any>, result?: any) {
  const isComplete = state === 'result' || state === 'single-step-result';

  switch (toolName) {
    case 'get_self_profile':
      if (!isComplete) {
        return {
          pending: 'Reading your profile…',
          icon: '👤',
        };
      }
      const selfProfile = result?.profile;
      const selfName = selfProfile?.user_did || 'You';
      const selfTopCategories =
        selfProfile?.personal_data?.interests?.interests?.slice(0, 3) || [];
      return {
        complete: `Read: ${selfName} (${selfTopCategories.join(', ') || 'profile loaded'})`,
        icon: '✓',
      };

    case 'search_similar_ais':
      if (!isComplete) {
        return {
          pending: 'Searching Newnal Universe…',
          icon: '🔍',
        };
      }
      const searchResult = result?.results || [];
      const searchCount = searchResult.length || 0;
      return {
        complete: `Found ${searchCount} similar AIs`,
        icon: '✓',
      };

    case 'get_profile':
      if (!isComplete) {
        const did = args?.did || 'AI';
        return {
          pending: `Reading ${did}'s profile…`,
          icon: '👤',
        };
      }
      const aiProfile = result?.profile;
      const aiName = aiProfile?.user_did?.split(':').pop() || 'AI';
      return {
        complete: `Read: ${aiName}'s profile`,
        icon: '✓',
      };

    case 'compute_subscores':
      if (!isComplete) {
        return {
          pending: 'Computing subscores…',
          icon: '📊',
        };
      }
      const subscores = result?.subscores || {};
      const count = Object.keys(subscores).length;
      return {
        complete: `Computed ${count} subscores`,
        icon: '✓',
      };

    case 'submit_final_score':
      if (!isComplete) {
        return {
          pending: 'Finalizing score…',
          icon: '📝',
        };
      }
      const forYou = args?.forYou || result?.forYou;
      const crowd = args?.crowd || result?.crowd;
      return {
        complete: `Final score: ${forYou?.toFixed(1)} (you) · ${crowd?.toFixed(1)} (crowd)`,
        icon: '✓',
      };

    default:
      return {
        pending: `Calling ${toolName}…`,
        icon: '⚙️',
        complete: `${toolName} complete`,
      };
  }
}

export function ToolTraceRenderer({ invocation }: ToolTraceRendererProps) {
  const { toolName, state, args, result } = invocation;
  const isComplete = state === 'result' || state === 'single-step-result';

  const display = getToolDisplay(toolName, state, args, result);
  const message = isComplete ? display.complete || display.pending : display.pending;
  const icon = display.icon;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.3 }}
      className={`p-3 rounded-lg border text-sm ${
        isComplete
          ? 'bg-green-50 border-green-200 text-green-800'
          : 'bg-blue-50 border-blue-200 text-blue-800'
      }`}
    >
      <div className="flex items-start gap-2">
        <motion.span
          animate={!isComplete ? { scale: [1, 1.1, 1] } : {}}
          transition={!isComplete ? { duration: 1, repeat: Infinity } : {}}
          className="text-lg flex-shrink-0"
        >
          {icon}
        </motion.span>
        <div className="flex-1">
          <div className="font-medium">{message}</div>
          {/* Show tool args if pending (for debugging) */}
          {!isComplete && args && Object.keys(args).length > 0 && (
            <div className="text-xs opacity-70 mt-1">
              {Object.entries(args)
                .map(([k, v]) => `${k}: ${typeof v === 'string' ? v : JSON.stringify(v).slice(0, 30)}`)
                .join(' • ')}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
