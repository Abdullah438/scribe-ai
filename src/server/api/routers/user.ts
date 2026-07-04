import { createTRPCRouter, protectedProcedure } from '~/server/api/trpc';
import { createClient } from '@supabase/supabase-js';
import { env } from '~/env';
import { TRPCError } from '@trpc/server';

export const userRouter = createTRPCRouter({
  deleteAccount: protectedProcedure.mutation(async ({ ctx }) => {
    if (!env.SUPABASE_SERVICE_ROLE_KEY) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Supabase Service Role Key is not configured on the server.',
      });
    }

    // Initialize Supabase Admin client with service role key to perform admin operations
    const supabaseAdmin = createClient(
      env.NEXT_PUBLIC_SUPABASE_URL,
      env.SUPABASE_SERVICE_ROLE_KEY
    );

    const { error } = await supabaseAdmin.auth.admin.deleteUser(ctx.user.id);

    if (error) {
      console.error('Failed to delete user account:', error);
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: error.message || 'Failed to delete account.',
      });
    }

    return { success: true };
  }),
});
