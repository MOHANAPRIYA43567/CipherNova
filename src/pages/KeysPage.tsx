import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { generateUserKeyBundle } from '@/lib/pqc';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { KeyRound, Download, RefreshCw, Copy, Check, Loader2, Shield } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useTrustNetwork } from '@/hooks/useTrustNetwork';
import TrustNetworkPanel from '@/components/TrustNetworkPanel';

export default function KeysPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [regenerating, setRegenerating] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const trust = useTrustNetwork();

  useEffect(() => {
    if (!user) return;
    supabase.from('profiles').select('*').eq('user_id', user.id).single().then(({ data }) => {
      setProfile(data);
      setLoading(false);
    });
  }, [user]);

  const regenerateKeys = async () => {
    if (!user) return;
    setRegenerating(true);
    const keys = generateUserKeyBundle();
    await supabase.from('profiles').update({
      kyber_public_key: keys.kyber.publicKey,
      kyber_private_key: keys.kyber.privateKey,
      dilithium_public_key: keys.dilithium.publicKey,
      dilithium_private_key: keys.dilithium.privateKey,
      keys_created_at: keys.createdAt,
    }).eq('user_id', user.id);
    const { data } = await supabase.from('profiles').select('*').eq('user_id', user.id).single();
    setProfile(data);
    setRegenerating(false);
    toast({ title: 'Keys regenerated', description: 'New key pairs created.' });
  };

  const copyKey = (key: string, label: string) => {
    navigator.clipboard.writeText(key);
    setCopied(label);
    setTimeout(() => setCopied(null), 2000);
  };

  const downloadKeys = () => {
    if (!profile) return;
    const data = {
      kyber: { publicKey: profile.kyber_public_key, privateKey: profile.kyber_private_key },
      dilithium: { publicKey: profile.dilithium_public_key, privateKey: profile.dilithium_private_key },
      createdAt: profile.keys_created_at,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ciphernova-keys.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return <div className="flex items-center justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Tabs defaultValue="keys" className="w-full">
        <TabsList className="bg-secondary/50 border border-border mb-6">
          <TabsTrigger value="keys" className="text-xs data-[state=active]:bg-primary/20 data-[state=active]:text-primary gap-1.5">
            <KeyRound className="h-3.5 w-3.5" /> My Keys
          </TabsTrigger>
          <TabsTrigger value="trust" className="text-xs data-[state=active]:bg-primary/20 data-[state=active]:text-primary gap-1.5">
            <Shield className="h-3.5 w-3.5" /> Trust Network
          </TabsTrigger>
        </TabsList>

        <TabsContent value="keys" className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-sm tracking-[0.15em] flex items-center gap-2 text-foreground">
              <KeyRound className="h-4 w-4 text-primary" />
              My Keys
            </h2>
            <div className="flex gap-2">
              <button onClick={downloadKeys} className="flex items-center gap-2 rounded border border-border px-3 py-2 text-xs text-muted-foreground hover:text-foreground hover:border-primary/30 transition-colors font-label">
                <Download className="h-3.5 w-3.5" /> Export
              </button>
              <button onClick={regenerateKeys} disabled={regenerating} className="flex items-center gap-2 rounded border border-border px-3 py-2 text-xs text-muted-foreground hover:text-foreground hover:border-primary/30 transition-colors font-label disabled:opacity-50">
                <RefreshCw className={`h-3.5 w-3.5 ${regenerating ? 'animate-spin' : ''}`} /> Regenerate
              </button>
            </div>
          </div>

          <Card className="border-glow bg-card/90">
            <CardContent className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-heading text-xs tracking-[0.1em] text-foreground">KYBER-1024 — Key Encapsulation</span>
                <Badge variant="outline" className="text-[9px] border-primary/30 text-primary font-label">Encryption</Badge>
              </div>
              <KeyDisplay label="Public Key" value={profile?.kyber_public_key} copied={copied} onCopy={copyKey} />
              <KeyDisplay label="Private Key" value={profile?.kyber_private_key} copied={copied} onCopy={copyKey} isPrivate />
            </CardContent>
          </Card>

          <Card className="border-glow bg-card/90">
            <CardContent className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-heading text-xs tracking-[0.1em] text-foreground">DILITHIUM-5 — Digital Signatures</span>
                <Badge variant="outline" className="text-[9px] border-accent/30 text-accent font-label">Signing</Badge>
              </div>
              <KeyDisplay label="Public Key" value={profile?.dilithium_public_key} copied={copied} onCopy={copyKey} />
              <KeyDisplay label="Private Key" value={profile?.dilithium_private_key} copied={copied} onCopy={copyKey} isPrivate />
            </CardContent>
          </Card>

          {profile?.keys_created_at && (
            <p className="text-[10px] text-muted-foreground text-center font-label">
              Keys generated: {new Date(profile.keys_created_at).toLocaleString()}
            </p>
          )}
        </TabsContent>

        <TabsContent value="trust">
          <TrustNetworkPanel
            contacts={trust.contacts}
            overallScore={trust.overallScore}
            onVerify={trust.verifyContact}
            onRemove={trust.removeContact}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function KeyDisplay({ label, value, copied, onCopy, isPrivate }: {
  label: string; value?: string | null; copied: string | null; onCopy: (key: string, label: string) => void; isPrivate?: boolean;
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <span className="text-[10px] text-muted-foreground font-label">{label}</span>
        {isPrivate && <span className="text-[9px] text-destructive font-label">Keep Secret</span>}
      </div>
      <div className="flex items-center gap-2">
        <code className="flex-1 rounded bg-secondary/60 border border-border p-2 text-[10px] font-mono text-muted-foreground break-all">
          {value || 'Not generated'}
        </code>
        {value && (
          <button onClick={() => onCopy(value, label)} className="shrink-0 p-2 text-muted-foreground hover:text-primary transition-colors">
            {copied === label ? <Check className="h-3 w-3 text-primary" /> : <Copy className="h-3 w-3" />}
          </button>
        )}
      </div>
    </div>
  );
}
