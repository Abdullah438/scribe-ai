import { createCallerFactory, createTRPCRouter } from "~/server/api/trpc";
import { documentRouter } from "~/server/api/routers/document";
import { versionRouter } from "~/server/api/routers/version";
import { grammarRouter } from "~/server/api/routers/grammar";
import { userRouter } from "~/server/api/routers/user";

/**
 * This is the primary router for your server.
 *
 * All routers added in /api/routers should be manually added here.
 */
export const appRouter = createTRPCRouter({
  document: documentRouter,
  version: versionRouter,
  grammar: grammarRouter,
  user: userRouter,
});

// export type definition of API
export type AppRouter = typeof appRouter;

/**
 * Create a server-side caller for the tRPC API.
 */
export const createCaller = createCallerFactory(appRouter);
