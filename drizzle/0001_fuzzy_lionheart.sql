CREATE TABLE `insights_cache` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`did` text NOT NULL,
	`group_key` text NOT NULL,
	`group_value` text NOT NULL,
	`insight` text NOT NULL,
	`created_at` integer DEFAULT CURRENT_TIMESTAMP NOT NULL
);
