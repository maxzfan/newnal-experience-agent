CREATE TABLE `experiences` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_did` text NOT NULL,
	`name` text NOT NULL,
	`category` text NOT NULL,
	`tags` text NOT NULL,
	`metadata` text,
	`created_at` integer DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE TABLE `scoring_runs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`experience_id` text NOT NULL,
	`status` text NOT NULL,
	`for_you_score` real,
	`crowd_score` real,
	`subscores` text,
	`top_subscores` text,
	`rationale` text,
	`error_message` text,
	`started_at` integer DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`completed_at` integer,
	FOREIGN KEY (`experience_id`) REFERENCES `experiences`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `trace_events` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`run_id` integer NOT NULL,
	`step_index` integer NOT NULL,
	`tool_name` text,
	`tool_input` text,
	`tool_output` text,
	`state` text NOT NULL,
	`text` text,
	`emitted_at` integer DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`run_id`) REFERENCES `scoring_runs`(`id`) ON UPDATE no action ON DELETE cascade
);
