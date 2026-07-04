'use client';

import Link from 'next/link';
import { AuthLayout } from '~/components/auth/AuthLayout';
import { Mail } from 'lucide-react';

export default function VerifyEmailPage() {
  return (
    <AuthLayout
      title="Verify Email"
      description="Verify your email address to activate your account"
      icon={
        <div className="mx-auto mb-2 flex size-16 animate-pulse items-center justify-center rounded-full border border-primary/20 bg-primary/10 text-primary">
          <Mail className="size-8" />
        </div>
      }
      footer={
        <p className="text-sm text-muted-foreground">
          Return to{' '}
          <Link
            href="/auth/login"
            className="font-semibold text-primary hover:underline"
          >
            Sign In
          </Link>
        </p>
      }
    >
      <div className="space-y-4 py-2 text-center">
        <p className="text-sm leading-relaxed sm:text-base">
          We have sent a verification link to your registered email address.
          Please open the link inside the email to complete registration.
        </p>
        <p className="text-xs text-muted-foreground">
          If you do not see the email, please check your spam folder.
        </p>
      </div>
    </AuthLayout>
  );
}
