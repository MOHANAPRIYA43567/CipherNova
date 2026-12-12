import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent } from '@/components/ui/card';
import { Send, Lock, Loader2 } from 'lucide-react';
import { format } from 'date-fns';

export default function SentPage() {
  const { user } = useAuth();
  const [emails, setEmails] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    supabase
      .from('emails')
      .select('*')
      .eq('sender_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (data) setEmails(data);
        setLoading(false);
      });
  }, [user]);

  if (loading) {
    return <div className="flex items-center justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
  }

  return (
    <div className="max-w-3xl">
      <h2 className="font-heading text-sm tracking-[0.15em] flex items-center gap-2 mb-6 text-foreground">
        <Send className="h-4 w-4 text-primary" />
        Sent Messages
        <span className="ml-2 flex h-5 min-w-5 items-center justify-center rounded bg-secondary px-1.5 text-[10px] text-muted-foreground font-label">
          {emails.length}
        </span>
      </h2>

      {emails.length === 0 ? (
        <p className="text-xs text-muted-foreground py-8 text-center font-label">No sent messages</p>
      ) : (
        <div className="space-y-2">
          {emails.map(email => (
            <Card key={email.id} className="border-border hover:border-primary/20 transition-colors">
              <CardContent className="p-4 flex items-center justify-between">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-foreground">To: {email.receiver_email}</p>
                  <p className="text-xs text-muted-foreground truncate mt-0.5">{email.subject}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <Lock className="h-3 w-3 text-primary" />
                  <span className="text-[10px] text-muted-foreground font-label">
                    {format(new Date(email.created_at), 'MMM d, HH:mm')}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
