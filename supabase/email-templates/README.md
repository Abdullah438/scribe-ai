# Scribe Supabase Email Templates

Branded HTML templates for Supabase Auth. Paste these into your Supabase project dashboard.

## Setup

1. Open [Supabase Dashboard](https://supabase.com/dashboard) → your project
2. Go to **Authentication** → **Email Templates**
3. Configure **Site URL** and **Redirect URLs** first (see below)
4. Paste each template as described

### Required auth URLs

Under **Authentication** → **URL Configuration**:

| Setting | Value |
|--------|--------|
| Site URL | `https://your-domain.com` (or `http://localhost:3000` for dev) |
| Redirect URLs | `https://your-domain.com/auth/callback` |
| | `https://your-domain.com/auth/reset-password` |

For local development, also add `http://localhost:3000/auth/callback` and `http://localhost:3000/auth/reset-password`.

---

## Confirm signup (new user verification)

**Dashboard section:** Confirm signup

**Subject** — copy from [`confirm-signup-subject.txt`](./confirm-signup-subject.txt):

```
Confirm your Scribe account
```

**Body** — copy the full HTML from [`confirm-signup.html`](./confirm-signup.html).

Used when a user signs up and email confirmation is enabled. The link redirects through Supabase to `/auth/callback` (configured in signup via `emailRedirectTo`).

---

## Reset password (forgot password)

**Dashboard section:** Reset password

**Subject** — copy from [`reset-password-subject.txt`](./reset-password-subject.txt):

```
Reset your Scribe password
```

**Body** — copy the full HTML from [`reset-password.html`](./reset-password.html).

Used when a user requests a password reset. The link redirects to `/auth/reset-password` (configured in `resetPasswordForEmail`).

---

## Template variables

These templates use [Supabase Go template variables](https://supabase.com/docs/guides/auth/auth-email-templates):

| Variable | Description |
|----------|-------------|
| `{{ .ConfirmationURL }}` | Action link (verify email or reset password) |
| `{{ .Email }}` | Recipient email address |
| `{{ .SiteURL }}` | Your project Site URL |
| `{{ .Token }}` | OTP token (if using OTP instead of link) |

Do not remove `{{ .ConfirmationURL }}` from the button `href` and fallback link.

---

## Custom SMTP (optional)

By default Supabase sends from their mailer (rate-limited). For production, configure **Project Settings** → **Auth** → **SMTP Settings** with your own provider (Resend, SendGrid, AWS SES, etc.) so emails come from e.g. `noreply@yourdomain.com`.
