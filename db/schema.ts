import { sql } from 'drizzle-orm';
import { pgTable, text, integer, primaryKey, check, index } from 'drizzle-orm/pg-core';
export const settings = pgTable('settings', { key: text('key').primaryKey(), value: text('value').notNull() });
export const bookings = pgTable('bookings', {
  id: text('id').primaryKey(), master: text('master').notNull(), service: text('service').notNull(),
  date: text('date').notNull(), time: text('time').notNull(), duration: integer('duration').notNull(),
  name: text('name').notNull(), phone: text('phone').notNull(), comment: text('comment').notNull(),
  status: text('status').notNull(), notified: integer('notified').notNull().default(0), created: text('created').notNull()
});
export const occupied = pgTable('occupied', {
  master: text('master').notNull(), date: text('date').notNull(), time: text('time').notNull(), booking: text('booking').notNull()
}, t => [primaryKey({ columns: [t.master,t.date,t.time] }), index('occupied_date_time').on(t.date,t.time)]);
export const rateLimits = pgTable('rate_limits', { key: text('key').primaryKey(), count: integer('count').notNull() });

export const salonLoad = pgTable('salon_load', {
  booking: text('booking').notNull().references(() => bookings.id, { onDelete: 'cascade' }), date: text('date').notNull(), time: text('time').notNull(), places: integer('places').notNull().default(1)
}, t => [primaryKey({columns:[t.booking,t.date,t.time]}),check('salon_load_places_range',sql`${t.places} BETWEEN 1 AND 3`),index('salon_load_date_time').on(t.date,t.time)]);
