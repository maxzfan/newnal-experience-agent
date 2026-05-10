'use client';

/**
 * TraceMessageRenderer: Renders a single message with tool calls and results
 *
 * Handles different message types:
 * - Assistant text: italic body copy
 * - Tool invocations: animated tool calls and results
 */

import { motion, AnimatePresence } from 'motion/react';
import { UIMessage } from 'ai';
import { ToolTraceRenderer } from '@/components/tool-trace-renderer';

interface TraceMessageRendererProps {
  message: UIMessage;
  index: number;
}

export function TraceMessageRenderer({ message, index }: TraceMessageRendererProps) {
  // Get tool invocations from the message (useChat injects these)
  const toolInvocations = (message as any).toolInvocations || [];

  // Extract text content from parts
  const textParts = (message.parts || []).filter((part: any) => part.type === 'text');
  const textContent = textParts.map((part: any) => part.text).join(' ');
  const hasContent = textContent.trim().length > 0;

  // Skip empty assistant messages that only have tool invocations
  if (!hasContent && toolInvocations.length === 0) {
    return null;
  }

  // For assistant messages
  if (message.role === 'assistant') {
    return (
      <motion.div
        key={`msg-${index}`}
        layout
        className="space-y-2"
      >
        {/* Render text content if present */}
        {hasContent && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.3 }}
            className="text-sm text-slate-700 italic"
          >
            {textContent}
          </motion.div>
        )}

        {/* Render tool invocations */}
        <AnimatePresence mode="popLayout">
          {toolInvocations.map((invocation: any, i: number) => (
            <ToolTraceRenderer
              key={`${index}-tool-${invocation.id || i}`}
              invocation={invocation}
            />
          ))}
        </AnimatePresence>
      </motion.div>
    );
  }

  // Hide user messages to keep UI clean
  if (message.role === 'user') {
    return null;
  }

  return null;
}
