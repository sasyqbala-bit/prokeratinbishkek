CREATE TABLE `salon_load` (
	`booking` text NOT NULL,
	`date` text NOT NULL,
	`time` text NOT NULL,
	`places` integer DEFAULT 1 NOT NULL,
	PRIMARY KEY(`booking`, `date`, `time`),
	CONSTRAINT "salon_load_places_range" CHECK("salon_load"."places" BETWEEN 1 AND 3)
);
