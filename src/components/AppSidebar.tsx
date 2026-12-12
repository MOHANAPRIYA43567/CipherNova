import { Inbox, Send, PenSquare, KeyRound, ShieldCheck, LogOut, Settings, Clock, FileText, Activity, User } from 'lucide-react';
import { NavLink } from '@/components/NavLink';
import { useAuth } from '@/hooks/useAuth';
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar';

const navItems = [
  { title: 'Inbox', url: '/dashboard', icon: Inbox, showCount: true },
  { title: 'Sent', url: '/dashboard/sent', icon: Send },
  { title: 'Compose', url: '/dashboard/compose', icon: PenSquare },
  { title: 'Drafts', url: '/dashboard/drafts', icon: FileText },
  { title: 'My Keys', url: '/dashboard/keys', icon: KeyRound },
  { title: 'Security', url: '/dashboard/security', icon: ShieldCheck },
  { title: 'Profile', url: '/dashboard/profile', icon: User },
  { title: 'Simulation', url: '/dashboard/simulation', icon: Settings },
  { title: 'Timeline', url: '/dashboard/timeline', icon: Clock },
  { title: 'Threats', url: '/dashboard/threats', icon: Activity },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === 'collapsed';
  const { signOut, user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [profile, setProfile] = useState<any>(null);

  useEffect(() => {
    if (!user) return;
    supabase
      .from('emails')
      .select('id', { count: 'exact', head: true })
      .eq('receiver_id', user.id)
      .eq('is_read', false)
      .then(({ count }) => setUnreadCount(count || 0));

    supabase
      .from('profiles')
      .select('display_name, kyber_public_key, avatar_url')
      .eq('user_id', user.id)
      .single()
      .then(({ data }) => setProfile(data));
  }, [user]);

  const displayName = profile?.display_name || user?.email?.split('@')[0] || 'User';
  const hasKeys = !!profile?.kyber_public_key;

  return (
    <Sidebar collapsible="icon" className="border-r border-border bg-sidebar-background">
      <SidebarContent className="p-0">
        {/* Brand */}
        <div className={`flex items-center gap-3 px-5 pt-5 pb-3 ${collapsed ? 'justify-center px-2' : ''}`}>
          <img src="/favicon.png" alt="CipherNova" className="h-7 w-7 shrink-0" />
          {!collapsed && (
            <div className="flex flex-col">
              <span className="text-sm" style={{ fontFamily: "'Audiowide', cursive", letterSpacing: '0.15em' }}>
                <span className="text-foreground" style={{ textShadow: '0 0 8px hsl(170 100% 42% / 0.5)' }}>Cipher</span>
                <span className="text-accent" style={{ textShadow: '0 0 8px hsl(185 100% 50% / 0.5)' }}>Nova</span>
              </span>
              <span className="font-label text-[9px] text-muted-foreground tracking-[0.2em]">
                Quantum Secure
              </span>
            </div>
          )}
        </div>

        {/* User Info */}
        {!collapsed && (
          <div className="mx-4 mb-4 mt-2 flex items-center gap-3 rounded bg-secondary/50 px-3 py-2.5 border border-border">
            {profile?.avatar_url ? (
              <img
                src={supabase.storage.from('avatars').getPublicUrl(profile.avatar_url).data.publicUrl}
                alt=""
                className="h-8 w-8 shrink-0 rounded-full object-cover border border-primary/30"
              />
            ) : (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/20 text-primary font-heading text-xs">
                {displayName.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-xs font-medium text-foreground truncate">{displayName}</p>
              <p className="text-[10px] text-primary font-label flex items-center gap-1">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary" />
                {hasKeys ? 'Quantum Secured' : 'Keys Pending'}
              </p>
            </div>
          </div>
        )}

        {/* Nav */}
        <SidebarMenu className="px-2 space-y-0.5">
          {navItems.map((item) => (
            <SidebarMenuItem key={item.title}>
              <SidebarMenuButton asChild>
                <NavLink
                  to={item.url}
                  end={item.url === '/dashboard'}
                  className="flex items-center gap-3 px-3 py-2.5 rounded text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors font-label text-[11px] tracking-[0.12em]"
                  activeClassName="bg-primary/10 text-primary border-l-2 border-l-primary"
                >
                  <item.icon className="h-4 w-4 shrink-0" />
                  {!collapsed && (
                    <span className="flex-1">{item.title}</span>
                  )}
                  {!collapsed && item.showCount && unreadCount > 0 && (
                    <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded bg-primary/20 px-1.5 text-[10px] font-bold text-primary">
                      {unreadCount}
                    </span>
                  )}
                </NavLink>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarContent>

      <SidebarFooter className="border-t border-border p-3">
        <button
          onClick={signOut}
          className="flex w-full items-center gap-3 rounded px-3 py-2.5 text-muted-foreground hover:text-destructive transition-colors font-label text-[11px] tracking-[0.12em]"
        >
          <LogOut className="h-4 w-4" />
          {!collapsed && <span>Logout</span>}
        </button>
      </SidebarFooter>
    </Sidebar>
  );
}
