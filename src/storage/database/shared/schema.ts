import { pgTable, serial, timestamp, varchar, text, uuid, index, date, jsonb } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"



export const healthCheck = pgTable("health_check", {
	id: serial().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow(),
});

export const records = pgTable(
	"records",
	{
		id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
		user_id: uuid("user_id").notNull().default(sql`auth.uid()`),
		date: date("date").notNull(),
		photo_urls: jsonb("photo_urls").$type<string[]>().default([]),
		text_content: varchar("text_content", { length: 500 }).notNull(),
		created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updated_at: timestamp("updated_at", { withTimezone: true }),
	},
	(table) => [
		index("records_user_id_idx").on(table.user_id),
		index("records_date_idx").on(table.date),
		index("records_user_date_idx").on(table.user_id, table.date),
	]
);

export const profiles = pgTable(
	"profiles",
	{
		id: uuid("id").primaryKey(),
		nickname: text("nickname").notNull().default(""),
		created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	}
);

export const friendRequests = pgTable(
	"friend_requests",
	{
		id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
		sender_id: uuid("sender_id").notNull(),
		receiver_id: uuid("receiver_id").notNull(),
		status: text("status").notNull().default("pending"),
		created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updated_at: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [
		index("friend_requests_sender_idx").on(table.sender_id),
		index("friend_requests_receiver_idx").on(table.receiver_id),
	]
);

export const comments = pgTable(
	"comments",
	{
		id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
		record_id: uuid("record_id").notNull().references(() => records.id, { onDelete: "cascade" }),
		user_id: uuid("user_id").notNull().default(sql`auth.uid()`),
		content: varchar("content", { length: 500 }).notNull(),
		created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [
		index("comments_record_id_idx").on(table.record_id),
		index("comments_user_id_idx").on(table.user_id),
	]
);
