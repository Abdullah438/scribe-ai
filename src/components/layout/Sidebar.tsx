"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, LogOut, Settings } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "~/lib/supabase/client";
import { Avatar, AvatarFallback } from "~/components/ui/avatar";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from "~/components/ui/sidebar";

interface AppSidebarProps {
  user: {
    fullName: string;
    username: string;
    email: string;
  };
}

type ServiceStatus = "healthy" | "unreachable" | "loading";

function StatusDot({ status }: { status: ServiceStatus }) {
  const colorClass =
    status === "healthy"
      ? "bg-emerald-500"
      : status === "loading"
        ? "bg-amber-500"
        : "bg-destructive";

  return (
    <span
      className={`size-2 shrink-0 rounded-full ${colorClass} ${status === "healthy" ? "animate-pulse" : ""}`}
    />
  );
}

export function AppSidebar({ user }: AppSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();

  const [ltStatus, setLtStatus] = useState<ServiceStatus>("loading");
  const [ollamaStatus, setOllamaStatus] = useState<ServiceStatus>("loading");

  useEffect(() => {
    const checkHealth = async () => {
      try {
        const res = await fetch("/api/health");
        if (res.ok) {
          const data = (await res.json()) as {
            details: {
              languagetool: ServiceStatus;
              ollama: ServiceStatus;
            };
          };
          setLtStatus(data.details.languagetool);
          setOllamaStatus(data.details.ollama);
        } else {
          setLtStatus("unreachable");
          setOllamaStatus("unreachable");
        }
      } catch {
        setLtStatus("unreachable");
        setOllamaStatus("unreachable");
      }
    };

    void checkHealth();
    const intervalId = setInterval(() => {
      void checkHealth();
    }, 5000);

    return () => clearInterval(intervalId);
  }, []);

  const handleSignOut = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      toast.success("Signed out successfully");
      router.push("/auth/login");
      router.refresh();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to sign out";
      toast.error(message);
    }
  };

  const navItems = [
    {
      label: "Dashboard",
      href: "/dashboard",
      icon: LayoutDashboard,
      active: pathname === "/dashboard" || pathname.startsWith("/documents"),
    },
    {
      label: "Profile Settings",
      href: "/settings",
      icon: Settings,
      active: pathname === "/settings",
    },
  ];

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b border-sidebar-border">
        <div className="flex h-12 items-center gap-2 px-2">
          <Image
            src="/icon.svg"
            className="size-8 shrink-0"
            width={32}
            height={32}
            alt="Scribe Logo"
          />
          <span className="truncate text-lg font-bold tracking-tight text-primary group-data-[collapsible=icon]:hidden">
            Scribe
          </span>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      isActive={item.active}
                      tooltip={item.label}
                      render={
                        <Link href={item.href}>
                          <Icon />
                          <span>{item.label}</span>
                        </Link>
                      }
                    />
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator />

        <SidebarGroup>
          <SidebarGroupLabel>Service Status</SidebarGroupLabel>
          <SidebarGroupContent>
            <div className="space-y-2 px-2 group-data-[collapsible=icon]:hidden">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">LanguageTool</span>
                <div className="flex items-center gap-1.5">
                  <StatusDot status={ltStatus} />
                  <Badge variant="outline" className="text-[10px] capitalize">
                    {ltStatus}
                  </Badge>
                </div>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Ollama AI</span>
                <div className="flex items-center gap-1.5">
                  <StatusDot status={ollamaStatus} />
                  <Badge variant="outline" className="text-[10px] capitalize">
                    {ollamaStatus}
                  </Badge>
                </div>
              </div>
            </div>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border">
        <div className="flex items-center gap-3 p-2 group-data-[collapsible=icon]:justify-center">
          <Avatar size="lg">
            <AvatarFallback className="bg-primary text-primary-foreground">
              {user.fullName.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
            <p className="truncate text-sm font-semibold">{user.fullName}</p>
            <p className="truncate text-xs text-muted-foreground">
              @{user.username}
            </p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleSignOut}
          className="w-full justify-start text-destructive hover:bg-destructive/10 hover:text-destructive group-data-[collapsible=icon]:justify-center"
        >
          <LogOut className="size-4" />
          <span className="group-data-[collapsible=icon]:hidden">Sign Out</span>
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
