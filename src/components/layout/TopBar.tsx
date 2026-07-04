"use client";

import { ThemeToggle } from "./ThemeToggle";
import { Separator } from "~/components/ui/separator";
import { SidebarTrigger } from "~/components/ui/sidebar";

interface TopBarProps {
  user: {
    fullName: string;
    username: string;
    email: string;
  };
}

export function TopBar({ user }: TopBarProps) {
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b bg-background px-4">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="mr-2 h-4" />
      <div className="flex flex-1 items-center justify-between">
        <span className="text-sm font-medium text-muted-foreground md:hidden">
          Scribe
        </span>
        <div className="ml-auto flex items-center gap-3">
          <ThemeToggle />
          <Separator orientation="vertical" className="hidden h-4 md:block" />
          <span className="hidden text-sm font-medium md:inline">
            {user.fullName}
          </span>
        </div>
      </div>
    </header>
  );
}
