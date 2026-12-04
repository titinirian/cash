CREATE TABLE `cash_point` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`name` text NOT NULL,
	`zone` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `cash_point_owner` ON `cash_point` (`owner`);--> statement-breakpoint
CREATE TABLE `point_assignment` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`agent` text NOT NULL,
	`point` text NOT NULL,
	`started_at` integer NOT NULL,
	`ended_at` integer,
	FOREIGN KEY (`point`) REFERENCES `cash_point`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `point_assignment_owner_point` ON `point_assignment` (`owner`,`point`);--> statement-breakpoint
CREATE UNIQUE INDEX `point_assignment_active_agent` ON `point_assignment` (`agent`) WHERE "point_assignment"."ended_at" is null;