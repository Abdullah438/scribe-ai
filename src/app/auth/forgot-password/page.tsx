'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '~/components/ui/button';
import { Input } from '~/components/ui/input';
import { Label } from '~/components/ui/label';
import { AuthLayout } from '~/components/auth/AuthLayout';
import { createClient } from '~/lib/supabase/client';
import { toast } from 'sonner';
import { Loader2, Mail } from 'lucide-react';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSent, setIsSent] = useState(false);

  const supabase = createClient();

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      toast.error('Please enter your email');
      return;
    }

    setIsLoading(true);

    try {
      const origin = window.location.origin;
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${origin}/auth/reset-password`,
      });

      if (error) throw error;

      setIsSent(true);
      toast.success('Password reset link has been sent to your email.');
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Failed to send reset link';
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Reset Password"
      description="Send a password reset link to your email"
      footer={
        <p className="text-sm text-muted-foreground">
          Back to{' '}
          <Link
            href="/auth/login"
            className="font-semibold text-primary hover:underline"
          >
            Sign In
          </Link>
        </p>
      }
    >
      {isSent ? (
        <div className="space-y-4 py-4 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Mail className="size-6" />
          </div>
          <p className="text-base font-medium">Check your inbox for a reset link.</p>
          <p className="text-sm text-muted-foreground">
            We&apos;ve sent a password reset link to{' '}
            <span className="font-medium text-foreground">{email}</span>.
          </p>
        </div>
      ) : (
        <form onSubmit={handleForgotPassword} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email Address</Label>
            <Input
              id="email"
              type="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <Button type="submit" disabled={isLoading} className="w-full">
            {isLoading ? <Loader2 className="size-4 animate-spin" /> : null}
            Send Reset Link
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
