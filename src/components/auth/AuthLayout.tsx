import Image from "next/image";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";

interface AuthLayoutProps {
  title: string;
  description: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  icon?: React.ReactNode;
}

export function AuthLayout({
  title,
  description,
  children,
  footer,
  icon,
}: AuthLayoutProps) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,var(--color-primary)/12,transparent_55%)]" />

      <Card className="relative w-full max-w-md overflow-hidden shadow-lg">
        <div className="absolute top-0 left-0 h-0.5 w-full bg-primary" />

        <CardHeader className="space-y-1 pt-8 text-center">
          {icon ?? (
            <Image
              src="/icon.svg"
              className="mx-auto mb-2 size-14"
              width={56}
              height={56}
              alt="Scribe Logo"
            />
          )}
          <CardTitle className="text-2xl font-bold tracking-tight sm:text-3xl">
            {title}
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>

        <CardContent className="space-y-4 pt-2">{children}</CardContent>

        {footer ? (
          <CardFooter className="justify-center border-t pb-8 pt-4">
            {footer}
          </CardFooter>
        ) : null}
      </Card>
    </div>
  );
}
