CREATE TABLE `ledger_revision` (
	`owner` text NOT NULL,
	`base` integer NOT NULL,
	`digest` text NOT NULL,
	`content` text NOT NULL,
	`count` integer NOT NULL,
	`created_at` integer NOT NULL,
	PRIMARY KEY(`owner`, `base`)
);
