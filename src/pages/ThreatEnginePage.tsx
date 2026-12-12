import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AlertTriangle, ShieldCheck, Activity, Eye, Lock, KeyRound, Loader2, Shield } from 'lucide-react';
import ThreatIsolationEngine from '@/components/ThreatIsolationEngine';
interface ThreatReport {
  riskLevel: 'secure' | 'elevated' | 'critical';
  score: number;
  findings: { label: string; severity: string; detail: string }[];
}

export default function ThreatEnginePage() {
  const { user } = useAuth();
  const [report, setReport] = useState<ThreatReport | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    Promise.all([
      supabase.from('security_events').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(100),
      supabase.from('profiles').select('kyber_public_key, dilithium_public_key, keys_created_at').eq('user_id', user.id).single(),
      supabase.from('emails').select('id', { count: 'exact', head: true }).or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`),
    ]).then(([eventsRes, profileRes, emailsRes]) => {
      const events = (eventsRes.data as any[]) || [];
      const profile = profileRes.data;
      const emailCount = emailsRes.count || 0;

      const findings: ThreatReport['findings'] = [];

      // Check for repeated login events (simulated suspicious activity)
      const loginEvents = events.filter(e => e.event_type === 'login');
      const recentLogins = loginEvents.filter(e => {
        const age = Date.now() - new Date(e.created_at).getTime();
        return age < 3600000; // last hour
      });
      if (recentLogins.length > 5) {
        findings.push({ label: 'Unusual Login Activity', severity: 'warning', detail: `${recentLogins.length} logins in the last hour` });
      }

      // Check encryption failures
      const encFailures = events.filter(e => e.event_type === 'encryption_failure');
      if (encFailures.length > 0) {
        findings.push({ label: 'Encryption Failures Detected', severity: 'critical', detail: `${encFailures.length} encryption failures recorded` });
      }

      // Check signature failures
      const sigFailures = events.filter(e => e.event_type === 'signature_failed');
      if (sigFailures.length > 0) {
        findings.push({ label: 'Signature Verification Failures', severity: 'critical', detail: `${sigFailures.length} failed signature verifications` });
      }

      // Key age check
      if (profile?.keys_created_at) {
        const keyAge = Date.now() - new Date(profile.keys_created_at).getTime();
        const dayAge = Math.floor(keyAge / 86400000);
        if (dayAge > 30) {
          findings.push({ label: 'Key Rotation Recommended', severity: 'warning', detail: `Keys are ${dayAge} days old. Consider regenerating.` });
        }
      }

      // No keys
      if (!profile?.kyber_public_key) {
        findings.push({ label: 'No Encryption Keys', severity: 'critical', detail: 'PQC keys have not been generated' });
      }

      // All good checks
      if (profile?.kyber_public_key) {
        findings.push({ label: 'Quantum-Safe Encryption Active', severity: 'info', detail: 'KYBER-1024 keys deployed' });
      }
      if (profile?.dilithium_public_key) {
        findings.push({ label: 'Digital Signatures Active', severity: 'info', detail: 'DILITHIUM-5 signing enabled' });
      }
      if (emailCount > 0) {
        findings.push({ label: 'Encrypted Communications', severity: 'info', detail: `${emailCount} total encrypted messages` });
      }

      const critCount = findings.filter(f => f.severity === 'critical').length;
      const warnCount = findings.filter(f => f.severity === 'warning').length;
      const score = Math.max(0, 100 - critCount * 30 - warnCount * 10);
      const riskLevel: ThreatReport['riskLevel'] = critCount > 0 ? 'critical' : warnCount > 0 ? 'elevated' : 'secure';

      setReport({ riskLevel, score, findings });
      setLoading(false);
    });
  }, [user]);

  if (loading) {
    return <div className="flex items-center justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
  }
  if (!report) return null;

  const riskConfig = {
    secure: { color: 'text-primary', bg: 'bg-primary/10', border: 'border-primary/30', label: 'SECURE', icon: ShieldCheck },
    elevated: { color: 'text-warning', bg: 'bg-warning/10', border: 'border-warning/30', label: 'ELEVATED RISK', icon: AlertTriangle },
    critical: { color: 'text-destructive', bg: 'bg-destructive/10', border: 'border-destructive/30', label: 'CRITICAL', icon: AlertTriangle },
  };
  const rc = riskConfig[report.riskLevel];
  const RiskIcon = rc.icon;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <h2 className="font-heading text-sm tracking-[0.15em] flex items-center gap-2 text-foreground">
        <Activity className="h-4 w-4 text-primary" />
        Quantum Threat Intelligence
      </h2>

      <Tabs defaultValue="intelligence" className="w-full">
        <TabsList className="grid w-full grid-cols-2 h-8">
          <TabsTrigger value="intelligence" className="text-[10px] gap-1.5">
            <Activity className="h-3 w-3" /> Intelligence
          </TabsTrigger>
          <TabsTrigger value="isolation" className="text-[10px] gap-1.5">
            <Shield className="h-3 w-3" /> Isolation Engine
          </TabsTrigger>
        </TabsList>

        <TabsContent value="intelligence" className="space-y-4 mt-4">
          {/* Risk Score */}
          <Card className={`border ${rc.border} ${rc.bg}`}>
            <CardContent className="p-5 flex items-center gap-5">
              <div className={`h-16 w-16 rounded-full flex items-center justify-center ${rc.bg} border-2 ${rc.border}`}>
                <span className={`font-heading text-lg ${rc.color}`}>{report.score}</span>
              </div>
              <div>
                <div className={`flex items-center gap-2 ${rc.color}`}>
                  <RiskIcon className="h-5 w-5" />
                  <span className="font-heading text-xs tracking-[0.15em]">{rc.label}</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Security score based on activity analysis, key status, and threat detection.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Findings */}
          <div className="space-y-2">
            <h3 className="font-heading text-xs tracking-[0.1em] text-foreground">Findings</h3>
            {report.findings.map((finding, i) => {
              const severityClass = finding.severity === 'critical' 
                ? 'text-destructive bg-destructive/10' 
                : finding.severity === 'warning' 
                ? 'text-warning bg-warning/10' 
                : 'text-primary bg-primary/10';
              const SevIcon = finding.severity === 'critical' ? AlertTriangle : finding.severity === 'warning' ? Eye : ShieldCheck;
              return (
                <Card key={i} className="border-border">
                  <CardContent className="p-3 flex items-start gap-3">
                    <div className={`rounded p-1.5 ${severityClass}`}>
                      <SevIcon className="h-3.5 w-3.5" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-foreground">{finding.label}</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">{finding.detail}</p>
                    </div>
                    <span className={`ml-auto shrink-0 text-[9px] font-heading px-2 py-0.5 rounded ${severityClass}`}>
                      {finding.severity.toUpperCase()}
                    </span>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="isolation" className="mt-4">
          <ThreatIsolationEngine />
        </TabsContent>
      </Tabs>
    </div>
  );
}
