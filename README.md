# Scribe

AI-powered writing assistant with grammar checking (LanguageTool), document editing, and AI rewrites (Ollama).

## Stack

- [Next.js 15](https://nextjs.org) (App Router)
- [Supabase Auth](https://supabase.com/docs/guides/auth) + Postgres
- [Drizzle ORM](https://orm.drizzle.team)
- [tRPC](https://trpc.io)
- [Tiptap](https://tiptap.dev) editor
- [shadcn/ui](https://ui.shadcn.com) + Tailwind CSS

## Getting started

1. Copy `.env.example` to `.env` and fill in your Supabase and database values.
2. Install dependencies and run the dev server:

```bash
pnpm install
pnpm dev
```

3. Push the database schema:

```bash
pnpm db:push
```

4. Run local AI services (optional but required for full functionality):
   - **LanguageTool** at `LANGUAGETOOL_BASE_URL` (default `http://localhost:8081`)
   - **Ollama** at `OLLAMA_BASE_URL` (default `http://localhost:11434`)

## Auth email templates

Signup verification and password reset emails are sent by **Supabase Auth**. Branded HTML templates live in [`supabase/email-templates/`](./supabase/email-templates/).

| Email | Template file | Supabase dashboard section |
|-------|---------------|----------------------------|
| New user verification | `confirm-signup.html` | **Confirm signup** |
| Forgot password | `reset-password.html` | **Reset password** |

### Setup

1. Supabase Dashboard → **Authentication** → **URL Configuration**
   - **Site URL**: your app URL (e.g. `http://localhost:3000` or production domain)
   - **Redirect URLs**: add `/auth/callback` and `/auth/reset-password`
2. **Authentication** → **Email Templates**
   - Paste the subject from each `*-subject.txt` file
   - Paste the HTML body from each `.html` file

See [`supabase/email-templates/README.md`](./supabase/email-templates/README.md) for full details, template variables, and optional custom SMTP.

## Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start dev server |
| `pnpm build` | Production build |
| `pnpm check` | Lint + typecheck |
| `pnpm db:push` | Push schema to database |
| `pnpm db:studio` | Open Drizzle Studio |
| `pnpm deploy` | Build and reload via PM2 |

## Deployment

Production deploy uses PM2 (`ecosystem.config.cjs`). After configuring env vars on the server:

```bash
pnpm deploy
```

Ensure Supabase redirect URLs and email templates are configured for your production domain before going live.
