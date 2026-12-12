import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent } from '@/components/ui/card';
import { Clock, Lock, KeyRound, ShieldCheck, ShieldAlert, Mail, LogIn, AlertTriangle, Loader2, FileText, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from '@/components/ui/context-menu';
import SecureDeleteDialog from '@/components/SecureDeleteDialog';
import { toast } from 'sonner';

const iconMap: Record<string, any> = {
  login: LogIn, logout: LogIn, signup: LogIn,
  key_generation: KeyRound, key_regeneration: KeyRound,
  email_encrypted: Lock, email_decrypted: Lock,
  signature_verified: ShieldCheck, signature_failed: ShieldAlert,
  integrity_check_passed: ShieldCheck, integrity_check_failed: ShieldAlert,
  draft_saved: FileText, draft_deleted: FileText,
  encryption_failure: AlertTriangle, suspicious_activity: AlertTriangle,
};

const severityColors: Record<string, string> = {
  info: 'text-primary bg-primary/10',
  warning: 'text-warning bg-warning/10',
  critical: 'text-destructive bg-destructive/10',
};

export default function TimelinePage() {
  const { user } = useAuth();
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; description: string } | null>(null);

  useEffect(() => {
    if (!user) return;
    supabase
      .from('security_events')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50)
      .then(({ data }) => {
        setEvents((data as any[]) || []);
        setLoading(false);
      });
  }, [user]);

  const handleDelete = useCallback(async () => {
    if (!deleteTarget) return;
    const { error } = await supabase.from('security_events').delete().eq('id', deleteTarget.id);
    if (error) {
      toast.error('Failed to delete event');
      return;
    }
    setEvents(prev => prev.filter(e => e.id !== deleteTarget.id));
  }, [deleteTarget]);

  if (loading) {
    return <div className="flex items-center justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
  }

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <h2 className="font-heading text-sm tracking-[0.15em] flex items-center gap-2 text-foreground">
        <Clock className="h-4 w-4 text-primary" />
        Security Activity Timeline
      </h2>

      {events.length === 0 ? (
        <p className="text-xs text-muted-foreground py-8 text-center">No security events recorded yet. Activity will appear here as you use the app.</p>
      ) : (
        <div className="relative">
          <div className="absolute left-5 top-0 bottom-0 w-px bg-border" />
          <div className="space-y-3">
            {events.map((event) => {
              const Icon = iconMap[event.event_type] || ShieldCheck;
              const colorClass = severityColors[event.severity] || severityColors.info;
              return (
                <ContextMenu key={event.id}>
                  <ContextMenuTrigger asChild>
                    <div className="relative pl-12">
                      <div className={`absolute left-3 top-3 h-5 w-5 rounded-full flex items-center justify-center ${colorClass}`}>
                        <Icon className="h-3 w-3" />
                      </div>
                      <Card className="border-border">
                        <CardContent className="p-3">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-xs font-medium text-foreground">{event.description}</p>
                              <p className="text-[10px] text-muted-foreground mt-0.5 font-mono">{event.event_type}</p>
                            </div>
                            <span className="text-[10px] text-muted-foreground shrink-0">
                              {format(new Date(event.created_at), 'MMM d, HH:mm')}
                            </span>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </ContextMenuTrigger>
                  <ContextMenuContent className="border-border bg-card min-w-[160px]">
                    <ContextMenuItem
                      className="text-destructive focus:text-destructive focus:bg-destructive/10 text-xs gap-2"
                      onSelect={() => setDeleteTarget({ id: event.id, description: event.description })}
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete Event
                    </ContextMenuItem>
                  </ContextMenuContent>
                </ContextMenu>
              );
            })}
          </div>
        </div>
      )}

      <SecureDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}
        onConfirm={handleDelete}
        emailSubject={deleteTarget?.description || ''}
      />
    </div>
  );
}
