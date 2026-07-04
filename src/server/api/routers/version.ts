import { z } from 'zod';
import { createTRPCRouter, protectedProcedure } from '~/server/api/trpc';
import { documents, documentVersions } from '~/server/db/schema';
import { eq, and } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';
import type { db as dbInstance } from '~/server/db';

type Database = typeof dbInstance;

async function verifyDocOwnership(db: Database, docId: number, userId: string) {
  const [doc] = await db
    .select()
    .from(documents)
    .where(and(eq(documents.id, docId), eq(documents.userId, userId)))
    .limit(1);

  if (!doc) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'You do not own this document.',
    });
  }
}

export const versionRouter = createTRPCRouter({
  list: protectedProcedure
    .input(z.object({ documentId: z.number() }))
    .query(async ({ ctx, input }) => {
      await verifyDocOwnership(ctx.db, input.documentId, ctx.user.id);

      return ctx.db
        .select()
        .from(documentVersions)
        .where(eq(documentVersions.documentId, input.documentId))
        .orderBy(documentVersions.createdAt);
    }),

  create: protectedProcedure
    .input(
      z.object({
        documentId: z.number(),
        title: z.string(),
        content: z.string(),
        versionType: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await verifyDocOwnership(ctx.db, input.documentId, ctx.user.id);

      const [version] = await ctx.db
        .insert(documentVersions)
        .values({
          documentId: input.documentId,
          title: input.title,
          content: input.content,
          versionType: input.versionType,
        })
        .returning();

      return version;
    }),

  deleteAll: protectedProcedure
    .input(z.object({ documentId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      await verifyDocOwnership(ctx.db, input.documentId, ctx.user.id);

      await ctx.db
        .delete(documentVersions)
        .where(eq(documentVersions.documentId, input.documentId));

      return { success: true };
    }),
});
