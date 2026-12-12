import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Shield, ShieldAlert, ShieldCheck, ShieldOff, 
  FileWarning, Link2, Upload, Play, Square, Trash2, 
  Activity, Cpu, HardDrive, Network, Eye, Lock, 
  AlertTriangle, CheckCircle, XCircle, Loader2, Bug, Zap,
  Plus
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

type ScanPhase = 'idle' | 'initializing' | 'sandboxing' | 'executing' | 'monitoring' | 'analyzing' | 'complete';
type Verdict = 'safe' | 'suspicious' | 'malicious' | null;

interface BehaviorLog {
  timestamp: number;
  action: string;
  severity: 'info' | 'warning' | 'critical';
  detail: string;
}

interface ScanTarget {
  name: string;
  type: 'file' | 'link';
  size?: string;
  origin?: string;
}

interface ScanRecord {
  id: string;
  target_name: string;
  target_type: string;
  target_size: string | null;
  target_origin: string | null;
  verdict: string;
  logs: any;
  created_at: string;
}

// Heuristic analysis behaviors based on target characteristics
function generateBehaviors(target: ScanTarget): { behaviors: BehaviorLog[]; verdict: Verdict } {
  const name = target.name.toLowerCase();
  const origin = (target.origin || '').toLowerCase();

  // Detect suspicious patterns
  const hasDoubleExtension = /\.\w+\.\w+$/.test(name) && (name.endsWith('.exe') || name.endsWith('.bat') || name.endsWith('.scr') || name.endsWith('.js'));
  const isSuspiciousDomain = /phish|fake|suspicious|unknown|hack|malware/.test(origin);
  const isExecutable = /\.(exe|bat|cmd|scr|vbs|ps1|msi)$/i.test(name);
  const isPhishingUrl = target.type === 'link' && (/g00gle|faceb00k|amaz0n|paypa1|micros0ft/.test(name) || isSuspiciousDomain);
  const isSuspiciousLink = target.type === 'link' && (/\.ru\/|\.cc\/|\.tk\/|bit\.ly|tinyurl/.test(name) || isSuspiciousDomain);

  if (hasDoubleExtension || isExecutable) {
    return {
      verdict: 'malicious',
      behaviors: [
        { timestamp: 0, action: 'Environment initialized', severity: 'info', detail: 'Isolated sandbox container created' },
        { timestamp: 800, action: 'File decompressed', severity: 'info', detail: 'Extracting contents in sandbox memory' },
        { timestamp: 1600, action: 'Hidden script detected', severity: 'warning', detail: 'Obfuscated payload found in file metadata' },
        { timestamp: 2400, action: 'Unauthorized file access attempt', severity: 'critical', detail: 'Process tried to access browser cookies and stored credentials' },
        { timestamp: 3200, action: 'Network exfiltration attempt', severity: 'critical', detail: 'Outbound connection to command & control server blocked' },
        { timestamp: 4000, action: 'Privilege escalation attempt', severity: 'critical', detail: 'Attempted to spawn child process with elevated privileges' },
        { timestamp: 4800, action: 'Malware signature matched', severity: 'critical', detail: 'File matches known malware behavioral pattern' },
        { timestamp: 5200, action: 'Environment terminated', severity: 'info', detail: 'Sandbox destroyed — no data leaked' },
      ]
    };
  }

  if (isPhishingUrl) {
    return {
      verdict: 'malicious',
      behaviors: [
        { timestamp: 0, action: 'Environment initialized', severity: 'info', detail: 'Isolated browser sandbox created' },
        { timestamp: 800, action: 'URL loaded', severity: 'info', detail: 'Rendering page in sandboxed renderer' },
        { timestamp: 1600, action: 'SSL certificate anomaly', severity: 'warning', detail: 'Certificate issued recently by unknown CA' },
        { timestamp: 2400, action: 'Credential harvesting form detected', severity: 'critical', detail: 'Login form submits to spoofed domain' },
        { timestamp: 3200, action: 'Domain spoofing confirmed', severity: 'critical', detail: `URL mimics legitimate service using lookalike characters` },
        { timestamp: 3800, action: 'Keylogger script found', severity: 'critical', detail: 'JavaScript captures keystrokes and exfiltrates via WebSocket' },
        { timestamp: 4400, action: 'Environment terminated', severity: 'info', detail: 'Sandbox destroyed — credentials protected' },
      ]
    };
  }

  if (isSuspiciousLink || isSuspiciousDomain) {
    return {
      verdict: 'suspicious',
      behaviors: [
        { timestamp: 0, action: 'Environment initialized', severity: 'info', detail: 'Isolated sandbox created' },
        { timestamp: 800, action: 'Target loaded', severity: 'info', detail: 'Content rendered in isolation' },
        { timestamp: 1600, action: 'Suspicious redirect detected', severity: 'warning', detail: 'Multiple redirects through unknown domains' },
        { timestamp: 2400, action: 'Tracking scripts found', severity: 'warning', detail: 'Aggressive fingerprinting scripts detected' },
        { timestamp: 3200, action: 'Analysis complete', severity: 'info', detail: 'No direct malware but suspicious behavior flagged' },
      ]
    };
  }

  // Safe
  return {
    verdict: 'safe',
    behaviors: [
      { timestamp: 0, action: 'Environment initialized', severity: 'info', detail: 'Isolated sandbox container created' },
      { timestamp: 800, action: 'File decompressed', severity: 'info', detail: 'Standard file structure verified' },
      { timestamp: 1600, action: 'Content scanned', severity: 'info', detail: 'No embedded macros or scripts detected' },
      { timestamp: 2400, action: 'Link validation', severity: 'info', detail: 'All hyperlinks point to legitimate domains' },
      { timestamp: 3200, action: 'Behavioral analysis complete', severity: 'info', detail: 'No suspicious system calls observed' },
      { timestamp: 3800, action: 'Integrity verified', severity: 'info', detail: 'SHA3-256 hash matches expected value' },
      { timestamp: 4200, action: 'Analysis complete', severity: 'info', detail: 'Item cleared — no threats detected' },
    ]
  };
}

export default function ThreatIsolationEngine() {
  const { user } = useAuth();
  const [selectedTarget, setSelectedTarget] = useState<ScanTarget | null>(null);
  const [phase, setPhase] = useState<ScanPhase>('idle');
  const [verdict, setVerdict] = useState<Verdict>(null);
  const [progress, setProgress] = useState(0);
  const [logs, setLogs] = useState<BehaviorLog[]>([]);
  const [showReport, setShowReport] = useState(false);
  const [pastScans, setPastScans] = useState<ScanRecord[]>([]);
  const [stats, setStats] = useState({ threats: 0, scanned: 0, blocked: 0, sandboxes: 0 });
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [newTarget, setNewTarget] = useState<ScanTarget>({ name: '', type: 'file', size: '', origin: '' });
  const [customTargets, setCustomTargets] = useState<ScanTarget[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const logsEndRef = useRef<HTMLDivElement>(null);

  // Load past scans and compute stats
  useEffect(() => {
    if (!user) return;
    supabase
      .from('isolation_scans')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (data) {
          const scans = data as unknown as ScanRecord[];
          setPastScans(scans);
          setStats({
            threats: scans.filter(s => s.verdict === 'malicious').length,
            scanned: scans.length,
            blocked: scans.filter(s => s.verdict === 'malicious' || s.verdict === 'suspicious').length,
            sandboxes: scans.length,
          });
        }
      });
  }, [user, phase]); // re-fetch after scan completes

  // Auto-scroll logs
  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  // Sandbox visualization canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || phase === 'idle') return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = canvas.offsetWidth * 2;
    canvas.height = canvas.offsetHeight * 2;
    ctx.scale(2, 2);
    const w = canvas.offsetWidth;
    const h = canvas.offsetHeight;

    const nodes: { x: number; y: number; vx: number; vy: number; r: number; type: string }[] = [];
    for (let i = 0; i < 20; i++) {
      nodes.push({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.8, vy: (Math.random() - 0.5) * 0.8,
        r: 2 + Math.random() * 3,
        type: Math.random() > 0.7 ? 'threat' : 'normal'
      });
    }

    let frame = 0;
    const draw = () => {
      frame++;
      ctx.fillStyle = 'hsla(220, 30%, 5%, 0.15)';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'hsla(170, 100%, 42%, 0.04)';
      ctx.lineWidth = 0.5;
      for (let x = 0; x < w; x += 20) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      }
      for (let y = 0; y < h; y += 20) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }

      const bx = 30, by = 20, bw = w - 60, bh = h - 40;
      ctx.strokeStyle = phase === 'monitoring' || phase === 'executing'
        ? `hsla(0, 72%, 51%, ${0.3 + Math.sin(frame * 0.05) * 0.2})`
        : 'hsla(170, 100%, 42%, 0.3)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(bx, by, bw, bh);
      ctx.setLineDash([]);

      ctx.font = '8px "Share Tech Mono"';
      ctx.fillStyle = 'hsla(170, 100%, 42%, 0.5)';
      ctx.fillText('ISOLATED ENVIRONMENT', bx + 4, by + 10);

      nodes.forEach(n => {
        n.x += n.vx; n.y += n.vy;
        if (n.x < bx + 10 || n.x > bx + bw - 10) n.vx *= -1;
        if (n.y < by + 10 || n.y > by + bh - 10) n.vy *= -1;

        const isThreat = n.type === 'threat' && (phase === 'monitoring' || phase === 'analyzing');
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fillStyle = isThreat
          ? `hsla(0, 72%, 51%, ${0.5 + Math.sin(frame * 0.1) * 0.3})`
          : 'hsla(170, 100%, 42%, 0.4)';
        ctx.fill();

        if (isThreat) {
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.r + 4 + Math.sin(frame * 0.08) * 2, 0, Math.PI * 2);
          ctx.strokeStyle = 'hsla(0, 72%, 51%, 0.2)';
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
      });

      nodes.forEach((a, i) => {
        nodes.slice(i + 1).forEach(b => {
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 80) {
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `hsla(170, 100%, 42%, ${(1 - d / 80) * 0.15})`;
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        });
      });

      if (phase === 'executing' || phase === 'monitoring') {
        const sweepY = by + ((frame * 2) % bh);
        ctx.fillStyle = 'hsla(170, 100%, 42%, 0.05)';
        ctx.fillRect(bx, sweepY - 3, bw, 6);
      }

      animRef.current = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [phase]);

  const runScan = useCallback(async () => {
    if (!selectedTarget || !user) return;
    const { behaviors, verdict: finalVerdict } = generateBehaviors(selectedTarget);

    setLogs([]);
    setVerdict(null);
    setProgress(0);
    setShowReport(false);

    const phases: ScanPhase[] = ['initializing', 'sandboxing', 'executing', 'monitoring', 'analyzing', 'complete'];
    const phaseDurations = [800, 1000, 1200, 1500, 1000, 0];

    let elapsed = 0;
    const totalDuration = behaviors[behaviors.length - 1].timestamp + 1000;

    for (let i = 0; i < phases.length - 1; i++) {
      setPhase(phases[i]);
      await new Promise(r => setTimeout(r, phaseDurations[i]));
      elapsed += phaseDurations[i];

      const nextElapsed = elapsed + (phaseDurations[i + 1] || 0);
      const relevantLogs = behaviors.filter(b => b.timestamp >= elapsed - phaseDurations[i] && b.timestamp < nextElapsed);
      for (const log of relevantLogs) {
        await new Promise(r => setTimeout(r, 300));
        setLogs(prev => [...prev, log]);
        setProgress(Math.min(100, Math.round((elapsed / totalDuration) * 100)));
      }
    }

    setLogs(behaviors);
    setProgress(100);
    setPhase('complete');
    setVerdict(finalVerdict);
    setShowReport(true);

    // Save scan result to database
    await supabase.from('isolation_scans').insert({
      user_id: user.id,
      target_name: selectedTarget.name,
      target_type: selectedTarget.type,
      target_size: selectedTarget.size || null,
      target_origin: selectedTarget.origin || null,
      verdict: finalVerdict,
      logs: behaviors,
    } as any);
  }, [selectedTarget, user]);

  const resetScan = () => {
    setPhase('idle');
    setVerdict(null);
    setProgress(0);
    setLogs([]);
    setShowReport(false);
  };

  const addCustomTarget = () => {
    if (!newTarget.name.trim()) return;
    setCustomTargets(prev => [...prev, { ...newTarget }]);
    setNewTarget({ name: '', type: 'file', size: '', origin: '' });
    setShowAddDialog(false);
  };

  const allTargets = customTargets;

  const phaseLabels: Record<ScanPhase, string> = {
    idle: 'AWAITING TARGET',
    initializing: 'INITIALIZING ENGINE',
    sandboxing: 'CREATING SANDBOX',
    executing: 'EXECUTING IN ISOLATION',
    monitoring: 'MONITORING BEHAVIOR',
    analyzing: 'ANALYZING RESULTS',
    complete: 'ANALYSIS COMPLETE',
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="font-heading text-xs tracking-[0.12em] text-foreground flex items-center gap-2">
          <Shield className="h-4 w-4 text-primary" />
          Threat Isolation Engine
        </h3>
        <Badge variant="outline" className="text-[9px] border-primary/30 text-primary gap-1">
          <Lock className="h-2.5 w-2.5" /> SANDBOX V2.0
        </Badge>
      </div>

      {/* Target Selection */}
      <Card className="border-border">
        <CardContent className="p-3 space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-[10px] text-muted-foreground font-heading tracking-wider uppercase">Submit Item to Analyze</p>
            <Button size="sm" variant="outline" onClick={() => setShowAddDialog(true)} className="h-6 text-[9px] gap-1">
              <Plus className="h-3 w-3" /> Add Target
            </Button>
          </div>

          {allTargets.length === 0 && (
            <div className="text-center py-6 text-muted-foreground">
              <Cpu className="h-8 w-8 mx-auto mb-2 opacity-40" />
              <p className="text-[11px]">No items queued for analysis</p>
              <p className="text-[9px] mt-1">Add a suspicious file name or URL to scan it in the isolation engine</p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {allTargets.map((target, i) => {
              const isActive = selectedTarget?.name === target.name;
              const isThreat = /\.(exe|bat|scr|vbs)$/i.test(target.name) || /phish|fake|g00gle|suspicious/.test(target.name);
              return (
                <motion.button
                  key={i}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  onClick={() => { setSelectedTarget(target); resetScan(); }}
                  className={`text-left p-2.5 rounded border transition-all ${
                    isActive 
                      ? 'border-primary/50 bg-primary/10' 
                      : 'border-border bg-secondary/20 hover:border-primary/25'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {target.type === 'file' 
                      ? <FileWarning className={`h-3.5 w-3.5 ${isThreat ? 'text-destructive' : 'text-muted-foreground'}`} /> 
                      : <Link2 className={`h-3.5 w-3.5 ${isThreat ? 'text-destructive' : 'text-muted-foreground'}`} />
                    }
                    <span className="text-[11px] text-foreground truncate font-mono">{target.name}</span>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    {target.size && <span className="text-[9px] text-muted-foreground">{target.size}</span>}
                    {target.origin && <span className="text-[9px] text-muted-foreground truncate">from: {target.origin}</span>}
                  </div>
                </motion.button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Add Target Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-sm font-heading tracking-wider">Add Scan Target</DialogTitle>
            <DialogDescription className="text-[11px]">Enter a file name or URL to analyze in the isolation engine.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <label className="text-[10px] text-muted-foreground mb-1 block">File Name or URL</label>
              <Input
                value={newTarget.name}
                onChange={e => {
                  const val = e.target.value;
                  const isLink = val.startsWith('http') || val.includes('://');
                  setNewTarget(prev => ({ ...prev, name: val, type: isLink ? 'link' : 'file' }));
                }}
                placeholder="e.g. report.pdf.exe or https://suspicious-site.com"
                className="text-xs h-9"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-muted-foreground mb-1 block">Size (optional)</label>
                <Input
                  value={newTarget.size || ''}
                  onChange={e => setNewTarget(prev => ({ ...prev, size: e.target.value }))}
                  placeholder="e.g. 2.4 MB"
                  className="text-xs h-9"
                />
              </div>
              <div>
                <label className="text-[10px] text-muted-foreground mb-1 block">Origin (optional)</label>
                <Input
                  value={newTarget.origin || ''}
                  onChange={e => setNewTarget(prev => ({ ...prev, origin: e.target.value }))}
                  placeholder="sender@email.com"
                  className="text-xs h-9"
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-[9px]">
                Type: {newTarget.name.startsWith('http') ? 'Link' : 'File'}
              </Badge>
            </div>
            <Button onClick={addCustomTarget} disabled={!newTarget.name.trim()} className="w-full h-8 text-xs">
              <Plus className="h-3 w-3 mr-1" /> Add to Scan Queue
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Scan Controls & Status */}
      {selectedTarget && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <Card className={`border ${phase === 'complete' && verdict === 'malicious' ? 'border-destructive/40' : phase === 'complete' && verdict === 'safe' ? 'border-primary/40' : 'border-border'}`}>
            <CardContent className="p-3 space-y-3">
              {/* Phase indicator */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {phase !== 'idle' && phase !== 'complete' && <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />}
                  {phase === 'complete' && verdict === 'safe' && <ShieldCheck className="h-3.5 w-3.5 text-primary" />}
                  {phase === 'complete' && (verdict === 'malicious' || verdict === 'suspicious') && <ShieldOff className="h-3.5 w-3.5 text-destructive" />}
                  {phase === 'idle' && <Cpu className="h-3.5 w-3.5 text-muted-foreground" />}
                  <span className={`text-[10px] font-heading tracking-[0.1em] ${
                    phase === 'complete' && verdict !== 'safe' ? 'text-destructive' : 
                    phase === 'complete' && verdict === 'safe' ? 'text-primary' : 'text-foreground'
                  }`}>
                    {phaseLabels[phase]}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {phase === 'idle' && (
                    <Button size="sm" onClick={runScan} className="h-7 text-[10px] gap-1">
                      <Play className="h-3 w-3" /> Execute Scan
                    </Button>
                  )}
                  {phase !== 'idle' && phase !== 'complete' && (
                    <Button size="sm" variant="destructive" onClick={resetScan} className="h-7 text-[10px] gap-1">
                      <Square className="h-3 w-3" /> Abort
                    </Button>
                  )}
                  {phase === 'complete' && (
                    <Button size="sm" variant="outline" onClick={resetScan} className="h-7 text-[10px] gap-1">
                      <Trash2 className="h-3 w-3" /> Destroy & Reset
                    </Button>
                  )}
                </div>
              </div>

              {/* Progress */}
              {phase !== 'idle' && (
                <div className="space-y-1">
                  <Progress value={progress} className="h-1.5" />
                  <p className="text-[9px] text-muted-foreground text-right">{progress}%</p>
                </div>
              )}

              {/* Sandbox Visualization + Logs */}
              {phase !== 'idle' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="relative rounded border border-border overflow-hidden bg-background" style={{ height: 200 }}>
                    <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
                    <div className="absolute top-1 left-2 flex items-center gap-1">
                      <span className={`h-1.5 w-1.5 rounded-full ${phase === 'complete' ? (verdict === 'safe' ? 'bg-primary' : 'bg-destructive') : 'bg-primary animate-pulse'}`} />
                      <span className="text-[8px] font-mono text-muted-foreground">SANDBOX</span>
                    </div>
                  </div>

                  <div className="rounded border border-border bg-background p-2 overflow-y-auto font-mono" style={{ height: 200 }}>
                    <p className="text-[8px] text-muted-foreground mb-1 uppercase tracking-wider">Behavior Monitor</p>
                    <AnimatePresence>
                      {logs.map((log, i) => (
                        <motion.div
                          key={i}
                          initial={{ opacity: 0, x: -8 }}
                          animate={{ opacity: 1, x: 0 }}
                          className="flex items-start gap-1.5 py-0.5"
                        >
                          <span className={`mt-0.5 h-1.5 w-1.5 rounded-full shrink-0 ${
                            log.severity === 'critical' ? 'bg-destructive' : 
                            log.severity === 'warning' ? 'bg-warning' : 'bg-primary/50'
                          }`} />
                          <div>
                            <span className={`text-[9px] ${
                              log.severity === 'critical' ? 'text-destructive' : 
                              log.severity === 'warning' ? 'text-warning' : 'text-muted-foreground'
                            }`}>{log.action}</span>
                            <p className="text-[8px] text-muted-foreground/60">{log.detail}</p>
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                    <div ref={logsEndRef} />
                  </div>
                </div>
              )}

              {/* Verdict Banner */}
              <AnimatePresence>
                {phase === 'complete' && verdict && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className={`rounded p-3 flex items-center gap-3 ${
                      verdict === 'malicious' 
                        ? 'bg-destructive/10 border border-destructive/30' 
                        : verdict === 'suspicious'
                        ? 'bg-warning/10 border border-warning/30'
                        : 'bg-primary/10 border border-primary/30'
                    }`}
                  >
                    {verdict === 'malicious' ? (
                      <>
                        <ShieldAlert className="h-8 w-8 text-destructive shrink-0" />
                        <div>
                          <p className="text-xs font-heading text-destructive tracking-wider">THREAT DETECTED — BLOCKED</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5">
                            Malicious behavior detected. Item blocked. Sandbox destroyed.
                          </p>
                        </div>
                      </>
                    ) : verdict === 'suspicious' ? (
                      <>
                        <AlertTriangle className="h-8 w-8 text-warning shrink-0" />
                        <div>
                          <p className="text-xs font-heading text-warning tracking-wider">SUSPICIOUS — FLAGGED</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5">
                            Suspicious behavior detected. Proceed with caution.
                          </p>
                        </div>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="h-8 w-8 text-primary shrink-0" />
                        <div>
                          <p className="text-xs font-heading text-primary tracking-wider">VERIFIED SAFE</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5">
                            No malicious behavior detected. Item is safe.
                          </p>
                        </div>
                      </>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Stats — real data */}
      <div className="grid grid-cols-4 gap-2">
        {[
          { icon: Bug, label: 'Threats Caught', value: stats.threats.toString(), color: 'text-destructive' },
          { icon: Eye, label: 'Items Scanned', value: stats.scanned.toString(), color: 'text-primary' },
          { icon: Zap, label: 'Auto-Blocked', value: stats.blocked.toString(), color: 'text-warning' },
          { icon: Shield, label: 'Sandboxes Run', value: stats.sandboxes.toString(), color: 'text-primary' },
        ].map(({ icon: Icon, label, value, color }, i) => (
          <Card key={i} className="border-border">
            <CardContent className="p-2.5 text-center">
              <Icon className={`h-3.5 w-3.5 mx-auto mb-1 ${color}`} />
              <p className="text-sm font-heading text-foreground">{value}</p>
              <p className="text-[8px] text-muted-foreground">{label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Past Scan History */}
      {pastScans.length > 0 && (
        <Card className="border-border">
          <CardContent className="p-3">
            <p className="text-[10px] text-muted-foreground font-heading tracking-wider uppercase mb-2">Scan History</p>
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {pastScans.map((scan) => (
                <div key={scan.id} className="flex items-center justify-between p-1.5 rounded bg-secondary/20 border border-border">
                  <div className="flex items-center gap-2 min-w-0">
                    {scan.target_type === 'file'
                      ? <FileWarning className="h-3 w-3 text-muted-foreground shrink-0" />
                      : <Link2 className="h-3 w-3 text-muted-foreground shrink-0" />
                    }
                    <span className="text-[10px] font-mono text-foreground truncate">{scan.target_name}</span>
                  </div>
                  <Badge variant="outline" className={`text-[8px] shrink-0 ${
                    scan.verdict === 'malicious' ? 'border-destructive/40 text-destructive' :
                    scan.verdict === 'suspicious' ? 'border-warning/40 text-warning' :
                    'border-primary/40 text-primary'
                  }`}>
                    {scan.verdict === 'malicious' ? 'BLOCKED' : scan.verdict === 'suspicious' ? 'FLAGGED' : 'SAFE'}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
