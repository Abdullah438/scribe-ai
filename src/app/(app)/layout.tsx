import { redirect } from 'next/navigation';
import { createClient } from '~/lib/supabase/server';
import { AppSidebar } from '~/components/layout/Sidebar';
import { TopBar } from '~/components/layout/TopBar';
import { SidebarInset, SidebarProvider } from '~/components/ui/sidebar';

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/auth/login');
  }

  const fullName = String(user.user_metadata?.full_name ?? 'User');
  const username = String(user.user_metadata?.username ?? 'user');
  const email = user.email ?? '';

  const userInfo = { fullName, username, email };

  return (
    <SidebarProvider className="h-svh overflow-hidden">
      <AppSidebar user={userInfo} />
      <SidebarInset className="min-h-0 overflow-hidden">
        <TopBar user={userInfo} />
        <div className="no-scrollbar flex min-h-0 flex-1 flex-col overflow-y-auto p-6 md:p-8">
          <div className="mx-auto flex h-full min-h-0 w-full max-w-6xl flex-col">
            {children}
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
