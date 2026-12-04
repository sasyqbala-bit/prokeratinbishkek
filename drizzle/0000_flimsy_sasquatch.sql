CREATE TABLE `bookings` (
	`id` text PRIMARY KEY NOT NULL,
	`master` text NOT NULL,
	`service` text NOT NULL,
	`date` text NOT NULL,
	`time` text NOT NULL,
	`duration` integer NOT NULL,
	`name` text NOT NULL,
	`phone` text NOT NULL,
	`comment` text NOT NULL,
	`status` text NOT NULL,
	`notified` integer DEFAULT 0 NOT NULL,
	`created` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `occupied` (
	`master` text NOT NULL,
	`date` text NOT NULL,
	`time` text NOT NULL,
	`booking` text NOT NULL,
	PRIMARY KEY(`master`, `date`, `time`)
);
--> statement-breakpoint
CREATE TABLE `rate_limits` (
	`key` text PRIMARY KEY NOT NULL,
	`count` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
