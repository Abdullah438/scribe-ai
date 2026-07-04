import { pgTable, serial, text, timestamp, integer, uuid } from 'drizzle-orm/pg-core';

// Map exactly to the existing remote tables:
export const documents = pgTable('documents', {
  id: serial('id').primaryKey(),
  userId: uuid('user_id').notNull(),
  title: text('title').notNull().default('Untitled Document'),
  content: text('content').notNull().default(''),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
});

export const documentVersions = pgTable('document_versions', {
  id: serial('id').primaryKey(),
  documentId: integer('document_id')
    .notNull()
    .references(() => documents.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  content: text('content').notNull(),
  versionType: text('version_type').notNull(), // 'Pre-AI Rewrite' | 'Post-AI Rewrite'
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
});

export type Document = typeof documents.$inferSelect;
export type NewDocument = typeof documents.$inferInsert;
export type DocumentVersion = typeof documentVersions.$inferSelect;
export type NewDocumentVersion = typeof documentVersions.$inferInsert;
