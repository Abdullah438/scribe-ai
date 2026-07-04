import { z } from 'zod';
import { createTRPCRouter, protectedProcedure } from '~/server/api/trpc';
import { env } from '~/env';
import { TRPCError } from '@trpc/server';

export const grammarRouter = createTRPCRouter({
  check: protectedProcedure
    .input(
      z.object({
        text: z.string().min(1),
        language: z.string().default('en-US'),
      })
    )
    .mutation(async ({ input }) => {
      const url = `${env.LANGUAGETOOL_BASE_URL}/v2/check`;
      
      const params = new URLSearchParams();
      params.append('text', input.text);
      params.append('language', input.language);

      try {
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: params.toString(),
        });

        if (!response.ok) {
          const errText = await response.text();
          throw new Error(`LanguageTool returned status ${response.status}: ${errText}`);
        }

        interface LTReplacement {
          value: string;
        }
        interface LTMatch {
          offset: number;
          length: number;
          message: string;
          shortMessage?: string;
          rule?: {
            category?: {
              name?: string;
            };
          };
          replacements?: LTReplacement[];
        }
        interface LTResponse {
          matches?: LTMatch[];
        }

        const data = (await response.json()) as LTResponse;
        const matches = data.matches ?? [];

        const errors = matches.map((match) => {
          const offset = match.offset;
          const length = match.length;
          
          return {
            start: offset,
            end: offset + length,
            message: match.message,
            shortMessage: match.shortMessage ?? '',
            replacements: (match.replacements ?? [])
              .map((r) => r.value)
              .filter(Boolean),
          };
        });

        return { errors };
      } catch (error: unknown) {
        console.error('LanguageTool proxy error:', error);
        const msg = error instanceof Error ? error.message : 'Failed to connect to LanguageTool grammar service.';
        throw new TRPCError({
          code: 'BAD_GATEWAY',
          message: msg,
        });
      }
    }),
});
