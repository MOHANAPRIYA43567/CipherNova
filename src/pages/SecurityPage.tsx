import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent } from '@/components/ui/card';
import { ShieldCheck, Lock, KeyRound, Hash, ArrowRight, CheckCircle, AlertTriangle, Loader2, Shield, Users, ShieldAlert } from 'lucide-react';
import { useTrustNetwork, computeTrustScore, getTrustLevel, getTrustBadge } from '@/hooks/useTrustNetwork';
import TrustNetworkPanel from '@/components/TrustNetworkPanel';

export default function SecurityPage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [emailCount, setEmailCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const trust = useTrustNetwork();

  useEffect(() => {
    if (!user) return;
    Promise.all([
      supabase.from('profiles').select('*').eq('user_id', user.id).single(),
      supabase.from('emails').select('id', { count: 'exact', head: true }).or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`),
    ]).then(([profileRes, emailRes]) => {
      setProfile(profileRes.data);
      setEmailCount(emailRes.count || 0);
      setLoading(false);
    });
  }, [user]);

  if (loading) {
    return <div className="flex items-center justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
  }

  const hasKeys = profile?.kyber_public_key && profile?.dilithium_public_key;

  const checks = [
    { label: 'Quantum-Safe Encryption', status: hasKeys, detail: 'KYBER-1024 key pair active', icon: Lock },
    { label: 'Digital Signatures', status: hasKeys, detail: 'DILITHIUM-5 signing enabled', icon: KeyRound },
    { label: 'Message Integrity', status: true, detail: 'SHA3-256 hash verification', icon: Hash },
    { label: 'Post-Quantum Resistant', status: hasKeys, detail: 'Safe against quantum attacks', icon: ShieldCheck },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <h2 className="font-heading text-sm tracking-[0.15em] flex items-center gap-2 text-foreground">
        <ShieldCheck className="h-4 w-4 text-primary" />
        Security Status
      </h2>

      {/* Overall */}
      <Card className={`${hasKeys ? 'border-primary/30 bg-primary/5' : 'border-yellow-500/30 bg-yellow-500/5'} border`}>
        <CardContent className="p-5 flex items-center gap-4">
          {hasKeys ? (
            <CheckCircle className="h-8 w-8 text-primary shrink-0" />
          ) : (
            <AlertTriangle className="h-8 w-8 text-yellow-500 shrink-0" />
          )}
          <div>
            <h3 className="font-heading text-xs tracking-[0.1em] text-foreground">
              {hasKeys ? 'Quantum-Safe Encryption Enabled' : 'Keys Not Generated'}
            </h3>
            <p className="text-[11px] text-muted-foreground mt-1">
              {hasKeys
                ? `All communications protected with PQC. ${emailCount} messages processed.`
                : 'Generate your keys in the Keys page to enable encryption.'}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Checks */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {checks.map((check) => (
          <Card key={check.label} className="border-border">
            <CardContent className="p-4 flex items-start gap-3">
              <div className={`rounded p-2 ${check.status ? 'bg-primary/10' : 'bg-muted'}`}>
                <check.icon className={`h-4 w-4 ${check.status ? 'text-primary' : 'text-muted-foreground'}`} />
              </div>
              <div>
                <p className="text-xs font-medium text-foreground">{check.label}</p>
                <p className="text-[10px] text-muted-foreground">{check.detail}</p>
                <span className={`inline-block mt-1.5 text-[9px] font-label px-2 py-0.5 rounded ${check.status ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>
                  {check.status ? 'Active' : 'Inactive'}
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Trust Network Panel */}
      <div className="space-y-3">
        <h3 className="font-heading text-xs tracking-[0.15em] flex items-center gap-2 text-foreground">
          <Shield className="h-4 w-4 text-primary" />
          Quantum Trust Network
        </h3>
        <TrustNetworkPanel
          contacts={trust.contacts}
          overallScore={trust.overallScore}
          onVerify={trust.verifyContact}
          onRemove={trust.removeContact}
        />
      </div>

      {/* Flow */}
      <Card className="border-border">
        <CardContent className="p-5">
          <h3 className="font-heading text-xs tracking-[0.1em] text-foreground mb-4">How Quantum-Safe Email Works</h3>
          <div className="flex flex-col sm:flex-row items-center gap-3 text-xs">
            <FlowStep icon={<Lock className="h-4 w-4" />} label="Encrypt" desc="KYBER-1024" />
            <ArrowRight className="h-3 w-3 text-muted-foreground rotate-90 sm:rotate-0" />
            <FlowStep icon={<KeyRound className="h-4 w-4" />} label="Sign" desc="DILITHIUM-5" />
            <ArrowRight className="h-3 w-3 text-muted-foreground rotate-90 sm:rotate-0" />
            <FlowStep icon={<Hash className="h-4 w-4" />} label="Hash" desc="SHA3-256" />
            <ArrowRight className="h-3 w-3 text-muted-foreground rotate-90 sm:rotate-0" />
            <FlowStep icon={<ShieldCheck className="h-4 w-4" />} label="Send" desc="Secure" />
          </div>

          <div className="mt-5 rounded bg-secondary/60 border border-border p-4 text-[10px] text-muted-foreground space-y-1.5 font-mono">
            <p><span className="text-primary">1.</span> Sender encrypts with receiver's <span className="text-primary">Kyber public key</span></p>
            <p><span className="text-primary">2.</span> Sender signs with their <span className="text-accent">Dilithium private key</span></p>
            <p><span className="text-primary">3.</span> SHA3-256 integrity hash is attached</p>
            <p><span className="text-primary">4.</span> Receiver verifies signature with sender's <span className="text-accent">Dilithium public key</span></p>
            <p><span className="text-primary">5.</span> Receiver decrypts with their <span className="text-primary">Kyber private key</span></p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function FlowStep({ icon, label, desc }: { icon: React.ReactNode; label: string; desc: string }) {
  return (
    <div className="flex flex-col items-center gap-1 text-primary">
      <div className="rounded bg-secondary/60 border border-border p-2.5">{icon}</div>
      <span className="font-label text-[10px]">{label}</span>
      <span className="text-[9px] text-muted-foreground">{desc}</span>
    </div>
  );
}
