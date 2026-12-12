import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { kyberEncrypt, kyberDecrypt, computeIntegrityHash } from '@/lib/pqc';
import { logSecurityEvent } from '@/lib/securityEvents';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { FileText, Save, Trash2, Edit, Loader2, Lock } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';

interface Draft {
  id: string;
  subject: string;
  encrypted_body: string;
  integrity_hash: string;
  recipient_id: string | null;
  created_at: string;
  updated_at: string;
}

export default function DraftsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<string | null>(null);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [profile, setProfile] = useState<any>(null);

  useEffect(() => {
    if (!user) return;
    Promise.all([
      supabase.from('drafts').select('*').eq('user_id', user.id).order('updated_at', { ascending: false }),
      supabase.from('profiles').select('kyber_public_key, kyber_private_key').eq('user_id', user.id).single(),
    ]).then(([draftsRes, profileRes]) => {
      setDrafts((draftsRes.data as any[]) || []);
      setProfile(profileRes.data);
      setLoading(false);
    });
  }, [user]);

  const handleNewDraft = () => {
    setEditing('new');
    setSubject('');
    setBody('');
  };

  const handleSave = async () => {
    if (!user || !profile?.kyber_public_key) return;
    const encrypted = kyberEncrypt(body, profile.kyber_public_key);
    const hash = computeIntegrityHash(body);

    if (editing === 'new') {
      const { data, error } = await supabase.from('drafts').insert({
        user_id: user.id,
        subject,
        encrypted_body: encrypted,
        integrity_hash: hash,
      } as any).select().single();
      if (!error && data) {
        setDrafts(prev => [(data as any), ...prev]);
        logSecurityEvent(user.id, 'draft_saved', 'New encrypted draft saved');
      }
    } else if (editing) {
      const { error } = await supabase.from('drafts').update({
        subject,
        encrypted_body: encrypted,
        integrity_hash: hash,
      } as any).eq('id', editing);
      if (!error) {
        setDrafts(prev => prev.map(d => d.id === editing ? { ...d, subject, encrypted_body: encrypted, integrity_hash: hash, updated_at: new Date().toISOString() } : d));
        logSecurityEvent(user.id, 'draft_saved', 'Draft updated with new encryption');
      }
    }
    setEditing(null);
    toast({ title: 'Draft saved', description: 'Encrypted and stored securely.' });
  };

  const handleEdit = (draft: Draft) => {
    if (!profile?.kyber_private_key) return;
    const decrypted = kyberDecrypt(draft.encrypted_body, profile.kyber_private_key) || '';
    setSubject(draft.subject);
    setBody(decrypted);
    setEditing(draft.id);
  };

  const handleDelete = async (id: string) => {
    if (!user) return;
    await supabase.from('drafts').delete().eq('id', id);
    setDrafts(prev => prev.filter(d => d.id !== id));
    logSecurityEvent(user.id, 'draft_deleted', 'Encrypted draft permanently deleted');
    if (editing === id) setEditing(null);
  };

  if (loading) {
    return <div className="flex items-center justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
  }

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-heading text-sm tracking-[0.15em] flex items-center gap-2 text-foreground">
          <FileText className="h-4 w-4 text-primary" />
          Encrypted Drafts
        </h2>
        <button onClick={handleNewDraft} className="btn-gradient h-9 rounded px-5 text-xs flex items-center gap-2">
          <FileText className="h-3.5 w-3.5" /> New Draft
        </button>
      </div>

      {editing && (
        <Card className="border-glow bg-card/90">
          <CardContent className="p-5 space-y-4">
            <Input value={subject} onChange={e => setSubject(e.target.value)} placeholder="Subject..." className="bg-secondary/60 border-border h-10" />
            <Textarea value={body} onChange={e => setBody(e.target.value)} placeholder="Draft content..." rows={6} className="bg-secondary/60 border-border" />
            <div className="flex gap-2">
              <button onClick={handleSave} className="btn-gradient h-9 rounded px-5 text-xs flex items-center gap-2">
                <Save className="h-3.5 w-3.5" /> Encrypt & Save
              </button>
              <button onClick={() => setEditing(null)} className="h-9 rounded px-5 text-xs text-muted-foreground hover:text-foreground border border-border">Cancel</button>
            </div>
          </CardContent>
        </Card>
      )}

      {drafts.length === 0 && !editing ? (
        <p className="text-xs text-muted-foreground py-8 text-center">No drafts. Click "New Draft" to create one.</p>
      ) : (
        <div className="space-y-2">
          {drafts.map(draft => (
            <Card key={draft.id} className="border-border hover:border-primary/20 transition-colors">
              <CardContent className="p-4 flex items-center justify-between">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-foreground">{draft.subject || '(No subject)'}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <Lock className="h-3 w-3 text-primary" />
                    <span className="text-[10px] text-muted-foreground">Encrypted · {format(new Date(draft.updated_at), 'MMM d, HH:mm')}</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => handleEdit(draft)} className="p-2 rounded hover:bg-secondary/60 text-muted-foreground hover:text-foreground transition-colors">
                    <Edit className="h-3.5 w-3.5" />
                  </button>
                  <button onClick={() => handleDelete(draft.id)} className="p-2 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
