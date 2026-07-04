import { z } from 'zod';
import { createTRPCRouter, protectedProcedure } from '~/server/api/trpc';
import { documents } from '~/server/db/schema';
import { eq, and } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';

export const documentRouter = createTRPCRouter({
  list: protectedProcedure.query(async ({ ctx }) => {
    return ctx.db
      .select()
      .from(documents)
      .where(eq(documents.userId, ctx.user.id))
      .orderBy(documents.updatedAt);
  }),

  getById: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ ctx, input }) => {
      const [doc] = await ctx.db
        .select()
        .from(documents)
        .where(and(eq(documents.id, input.id), eq(documents.userId, ctx.user.id)))
        .limit(1);

      if (!doc) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Document not found or you do not have permission to view it.',
        });
      }

      return doc;
    }),

  create: protectedProcedure
    .input(
      z.object({
        title: z.string().optional(),
        content: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [doc] = await ctx.db
        .insert(documents)
        .values({
          userId: ctx.user.id,
          title: input.title ?? 'Untitled Document',
          content: input.content ?? '',
        })
        .returning();

      return doc;
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        title: z.string().optional(),
        content: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Confirm ownership first
      const [existing] = await ctx.db
        .select()
        .from(documents)
        .where(and(eq(documents.id, input.id), eq(documents.userId, ctx.user.id)))
        .limit(1);

      if (!existing) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Document not found or you do not have permission to edit it.',
        });
      }

      const [updated] = await ctx.db
        .update(documents)
        .set({
          title: input.title,
          content: input.content,
          updatedAt: new Date(),
        })
        .where(eq(documents.id, input.id))
        .returning();

      return updated;
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const [existing] = await ctx.db
        .select()
        .from(documents)
        .where(and(eq(documents.id, input.id), eq(documents.userId, ctx.user.id)))
        .limit(1);

      if (!existing) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Document not found or you do not have permission to delete it.',
        });
      }

      await ctx.db.delete(documents).where(eq(documents.id, input.id));
      return { success: true };
    }),
});
