import { sql } from 'drizzle-orm';
import {
  sqliteTable,
  text,
  real,
  integer,
  primaryKey,
  foreignKey,
} from 'drizzle-orm/sqlite-core';

// Experiences table: stores user experiences
export const experiences = sqliteTable('experiences', {
  id: text('id').primaryKey(),
  ownerDid: text('owner_did').notNull(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  tags: text('tags', { mode: 'json' }).$type<string[]>().notNull(),
  metadata: text('metadata', { mode: 'json' }).$type<Record<string, any>>(),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch('now'))`),
});

// Scoring runs table: stores scoring results for each experience
export const scoringRuns = sqliteTable(
  'scoring_runs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    experienceId: text('experience_id').notNull(),
    status: text('status', {
      enum: ['pending', 'streaming', 'complete', 'failed'],
    }).notNull(),
    forYouScore: real('for_you_score'),
    crowdScore: real('crowd_score'),
    subscores: text('subscores', { mode: 'json' }).$type<Record<string, number>>(),
    subscoreRationales: text('subscore_rationales', { mode: 'json' }).$type<Record<string, string>>(),
    topSubscores: text('top_subscores', { mode: 'json' }).$type<string[]>(),
    rationale: text('rationale'),
    errorMessage: text('error_message'),
    startedAt: integer('started_at', { mode: 'timestamp' })
      .notNull()
      .default(sql`(unixepoch('now'))`),
    completedAt: integer('completed_at', { mode: 'timestamp' }),
  },
  (table) => [
    foreignKey({
      columns: [table.experienceId],
      foreignColumns: [experiences.id],
    }).onDelete('cascade'),
  ]
);

// Trace events table: stores streaming trace events from scoring runs
export const traceEvents = sqliteTable(
  'trace_events',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    runId: integer('run_id').notNull(),
    stepIndex: integer('step_index').notNull(),
    toolName: text('tool_name'),
    toolInput: text('tool_input', { mode: 'json' }).$type<Record<string, any>>(),
    toolOutput: text('tool_output', { mode: 'json' }).$type<Record<string, any>>(),
    state: text('state', {
      enum: ['pending', 'running', 'complete', 'failed'],
    }).notNull(),
    text: text('text'),
    emittedAt: integer('emitted_at', { mode: 'timestamp' })
      .notNull()
      .default(sql`(unixepoch('now'))`),
  },
  (table) => [
    foreignKey({
      columns: [table.runId],
      foreignColumns: [scoringRuns.id],
    }).onDelete('cascade'),
  ]
);

// Insights cache table: stores cached insights for groups of experiences
export const insightsCache = sqliteTable('insights_cache', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  did: text('did').notNull(),
  groupKey: text('group_key').notNull(), // 'category', 'tag', 'dow' (day of week)
  groupValue: text('group_value').notNull(), // category name, tag name, or day of week
  insight: text('insight').notNull(), // Generated insight text
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch('now'))`),
});
