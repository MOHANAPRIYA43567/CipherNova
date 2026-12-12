import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Shield, AlertTriangle, Zap, Lock, Eye, Bug, Wifi, Atom, CheckCircle, XCircle, Activity } from 'lucide-react';

interface Scenario {
  id: string;
  title: string;
  icon: typeof Shield;
  threat: string;
  attackSteps: { label: string; detail: string }[];
  defenseSteps: { label: string; detail: string }[];
}

const scenarios: Scenario[] = [
  {
    id: 'phishing',
    title: 'Phishing Email Attack',
    icon: Eye,
    threat: 'Social engineering via forged sender identity',
    attackSteps: [
      { label: 'Forge Sender Identity', detail: 'Attacker spoofs a trusted email address to impersonate a colleague.' },
      { label: 'Craft Deceptive Content', detail: 'Message contains urgent language and a fake login link.' },
      { label: 'Embed Malicious Link', detail: 'URL redirects to credential-harvesting page mimicking your portal.' },
      { label: 'Harvest Credentials', detail: 'Victim enters credentials, granting attacker full account access.' },
    ],
    defenseSteps: [
      { label: 'Quantum Signature Check', detail: 'CipherNova verifies Dilithium-5 signature — forged sender fails instantly.' },
      { label: 'Trust Network Validation', detail: 'Sender not in Quantum Trust Network — flagged as UNVERIFIED.' },
      { label: 'Link Scanner Activated', detail: 'All embedded URLs scanned against threat intelligence database.' },
      { label: 'Threat Neutralized', detail: 'Email quarantined, user alerted with full threat analysis report.' },
    ],
  },
  {
    id: 'malicious-attachment',
    title: 'Malicious Attachment',
    icon: Bug,
    threat: 'Trojan payload disguised as document',
    attackSteps: [
      { label: 'Create Trojan Payload', detail: 'Attacker embeds malware inside a seemingly innocent PDF document.' },
      { label: 'Attach to Email', detail: 'File attached with convincing filename like "Invoice_Q4_2026.pdf".' },
      { label: 'Victim Opens File', detail: 'Opening triggers hidden script that installs backdoor on system.' },
      { label: 'Exfiltrate Data', detail: 'Backdoor silently transmits sensitive files to attacker\'s server.' },
    ],
    defenseSteps: [
      { label: 'Encrypted Attachment Scan', detail: 'CipherNova decrypts and deep-scans all attachments in sandboxed environment.' },
      { label: 'Steganography Analysis', detail: 'Hidden payloads detected via steganographic content analysis.' },
      { label: 'Integrity Hash Mismatch', detail: 'SHA3-256 hash verification detects file tampering — attachment blocked.' },
      { label: 'Attack Neutralized', detail: 'Malicious file quarantined, sender trust level downgraded automatically.' },
    ],
  },
  {
    id: 'mitm',
    title: 'Man-in-the-Middle',
    icon: Wifi,
    threat: 'Intercepting communication in transit',
    attackSteps: [
      { label: 'Intercept Network', detail: 'Attacker positions between sender and recipient on compromised network.' },
      { label: 'Capture Packets', detail: 'All email traffic captured and logged for analysis.' },
      { label: 'Decrypt with Classic Methods', detail: 'Attacker attempts RSA/AES decryption on intercepted ciphertext.' },
      { label: 'Read & Modify Messages', detail: 'Compromised messages read, altered, and forwarded to recipient.' },
    ],
    defenseSteps: [
      { label: 'Kyber-1024 Encryption', detail: 'Lattice-based encryption renders intercepted data completely unreadable.' },
      { label: 'End-to-End Verification', detail: 'Dilithium signatures detect any message modification in transit.' },
      { label: 'Hash Integrity Check', detail: 'SHA3-256 hash mismatch instantly reveals tampering attempt.' },
      { label: 'Attack Neutralized', detail: 'Attacker sees only quantum-resistant ciphertext — zero information leaked.' },
    ],
  },
  {
    id: 'quantum',
    title: 'Quantum Decryption',
    icon: Atom,
    threat: 'Future quantum computer breaking encryption',
    attackSteps: [
      { label: 'Harvest Encrypted Data', detail: 'Adversary stores encrypted emails now for future decryption.' },
      { label: 'Build Quantum Computer', detail: 'Sufficiently powerful quantum machine assembled with 4000+ qubits.' },
      { label: 'Run Shor\'s Algorithm', detail: 'Quantum algorithm factors RSA keys in polynomial time.' },
      { label: 'Decrypt All History', detail: 'Every historically captured message decrypted and exposed.' },
    ],
    defenseSteps: [
      { label: 'Post-Quantum Algorithms', detail: 'CipherNova uses NIST-approved Kyber & Dilithium — immune to Shor\'s.' },
      { label: 'Lattice-Based Security', detail: 'Security based on hard lattice problems — no known quantum speedup.' },
      { label: 'Forward Secrecy', detail: 'Per-session keys ensure past communications remain secure even if future keys compromised.' },
      { label: 'Attack Neutralized', detail: 'Quantum computers cannot break lattice-based encryption — data permanently safe.' },
    ],
  },
];

function SimulationCanvas({ steps, type, isRunning, currentStep }: {
  steps: { label: string; detail: string }[];
  type: 'attack' | 'defense';
  isRunning: boolean;
  currentStep: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef(0);
  const startRef = useRef(Date.now());

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.width / dpr;
    const h = canvas.height / dpr;
    const elapsed = (Date.now() - startRef.current) / 1000;

    ctx.clearRect(0, 0, w * dpr, h * dpr);

    // Grid background
    const gridAlpha = 0.03;
    ctx.strokeStyle = type === 'attack'
      ? `hsla(0, 70%, 50%, ${gridAlpha})`
      : `hsla(170, 100%, 50%, ${gridAlpha})`;
    ctx.lineWidth = 0.5;
    for (let x = 0; x < w; x += 20) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y < h; y += 20) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    // Particles
    const count = 30;
    for (let i = 0; i < count; i++) {
      const speed = 0.3 + (i % 5) * 0.15;
      const angle = (Math.PI * 2 * i / count) + elapsed * speed * (i % 2 === 0 ? 1 : -1);
      const radius = 30 + (i % 4) * 25 + Math.sin(elapsed + i) * 8;
      const px = w / 2 + Math.cos(angle) * radius;
      const py = h / 2 + Math.sin(angle) * radius;
      const size = 1 + (i % 3) * 0.5;

      ctx.beginPath();
      ctx.arc(px, py, size, 0, Math.PI * 2);
      if (type === 'attack') {
        const hue = isRunning && currentStep >= 0 ? 0 : 30;
        ctx.fillStyle = `hsla(${hue}, 80%, 55%, ${0.3 + Math.sin(elapsed * 2 + i) * 0.15})`;
      } else {
        ctx.fillStyle = `hsla(170, 100%, 50%, ${0.3 + Math.sin(elapsed * 2 + i) * 0.15})`;
      }
      ctx.fill();
    }

    // Center icon glow
    const glowColor = type === 'attack' ? 'hsla(0, 80%, 50%,' : 'hsla(170, 100%, 50%,';
    const glowPulse = 0.08 + Math.sin(elapsed * 3) * 0.04;
    const grd = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, 60);
    grd.addColorStop(0, `${glowColor} ${glowPulse + (isRunning ? 0.1 : 0)})`);
    grd.addColorStop(1, `${glowColor} 0)`);
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 60, 0, Math.PI * 2);
    ctx.fillStyle = grd;
    ctx.fill();

    // Scan ring when running
    if (isRunning) {
      const ringPhase = (elapsed * 0.8) % 2;
      const ringR = ringPhase * 80;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, ringR, 0, Math.PI * 2);
      ctx.strokeStyle = `${glowColor} ${Math.max(0, 0.3 - ringPhase * 0.15)})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    animRef.current = requestAnimationFrame(draw);
  }, [type, isRunning, currentStep]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.parentElement?.getBoundingClientRect();
    const w = rect?.width || 300;
    const h = rect?.height || 200;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    canvas.getContext('2d')!.scale(dpr, dpr);
    startRef.current = Date.now();
    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw]);

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />;
}

export default function CyberLab() {
  const [selectedScenario, setSelectedScenario] = useState<string>('phishing');
  const [isRunning, setIsRunning] = useState(false);
  const [attackStep, setAttackStep] = useState(-1);
  const [defenseStep, setDefenseStep] = useState(-1);
  const [phase, setPhase] = useState<'idle' | 'attack' | 'defense' | 'complete'>('idle');

  const scenario = scenarios.find(s => s.id === selectedScenario)!;

  const runSimulation = async () => {
    if (isRunning) return;
    setIsRunning(true);
    setPhase('attack');
    setAttackStep(-1);
    setDefenseStep(-1);

    // Attack phase
    for (let i = 0; i < scenario.attackSteps.length; i++) {
      setAttackStep(i);
      await new Promise(r => setTimeout(r, 1400));
    }

    await new Promise(r => setTimeout(r, 600));
    setPhase('defense');

    // Defense phase
    for (let i = 0; i < scenario.defenseSteps.length; i++) {
      setDefenseStep(i);
      await new Promise(r => setTimeout(r, 1400));
    }

    setPhase('complete');
    await new Promise(r => setTimeout(r, 1500));
    setIsRunning(false);
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-heading text-sm tracking-[0.15em] text-foreground flex items-center gap-2">
          <Zap className="h-4 w-4 text-accent" />
          Cyber Lab
        </h3>
        <p className="text-xs text-muted-foreground mt-1">
          Interactive cybersecurity simulations — observe attacks and CipherNova's quantum-safe defenses.
        </p>
      </div>

      {/* Scenario selector */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {scenarios.map(s => (
          <button
            key={s.id}
            onClick={() => { if (!isRunning) { setSelectedScenario(s.id); setPhase('idle'); setAttackStep(-1); setDefenseStep(-1); } }}
            disabled={isRunning}
            className={`p-3 rounded border text-left transition-all duration-300 disabled:opacity-50 ${
              selectedScenario === s.id
                ? 'border-primary/50 bg-primary/10 glow-primary'
                : 'border-border bg-card hover:border-primary/30'
            }`}
          >
            <s.icon className={`h-4 w-4 mb-1.5 ${selectedScenario === s.id ? 'text-primary' : 'text-muted-foreground'}`} />
            <p className="text-[10px] font-heading text-foreground">{s.title}</p>
            <p className="text-[9px] text-muted-foreground mt-0.5">{s.threat}</p>
          </button>
        ))}
      </div>

      {/* Run button */}
      <button
        onClick={runSimulation}
        disabled={isRunning}
        className="btn-gradient h-10 rounded px-6 text-xs flex items-center gap-2 disabled:opacity-50"
      >
        {isRunning ? (
          <><Activity className="h-3 w-3 animate-pulse" /> Simulation Running...</>
        ) : (
          <><Shield className="h-3 w-3" /> Launch Scenario</>
        )}
      </button>

      {/* Status banner */}
      <AnimatePresence mode="wait">
        {phase !== 'idle' && (
          <motion.div
            key={phase}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={`rounded border p-3 flex items-center gap-3 text-xs font-heading tracking-widest ${
              phase === 'attack' ? 'border-destructive/40 bg-destructive/10 text-destructive' :
              phase === 'defense' ? 'border-primary/40 bg-primary/10 text-primary' :
              'border-primary/50 bg-primary/15 text-primary'
            }`}
          >
            {phase === 'attack' && <><AlertTriangle className="h-4 w-4 animate-pulse" /> Threat Detected — Attack in Progress</>}
            {phase === 'defense' && <><Shield className="h-4 w-4 animate-pulse" /> Security Protocol Activated</>}
            {phase === 'complete' && <><CheckCircle className="h-4 w-4" /> Attack Neutralized — System Secure</>}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Attack & Defense panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Attack panel */}
        <Card className="border-destructive/20 bg-card overflow-hidden">
          <div className="p-3 border-b border-destructive/20 flex items-center gap-2">
            <XCircle className="h-3.5 w-3.5 text-destructive" />
            <span className="text-[10px] font-heading text-destructive tracking-widest">Attack Demonstration</span>
          </div>
          <CardContent className="p-0">
            <div className="relative h-32 bg-background/50 overflow-hidden">
              <SimulationCanvas steps={scenario.attackSteps} type="attack" isRunning={phase === 'attack'} currentStep={attackStep} />
              <div className="absolute inset-0 flex items-center justify-center">
                <AlertTriangle className={`h-8 w-8 transition-all duration-500 ${
                  phase === 'attack' ? 'text-destructive animate-pulse' : 'text-destructive/20'
                }`} />
              </div>
            </div>
            <div className="p-3 space-y-2">
              {scenario.attackSteps.map((step, i) => (
                <motion.div
                  key={i}
                  initial={false}
                  animate={{
                    opacity: attackStep >= i ? 1 : 0.3,
                    x: attackStep >= i ? 0 : 10,
                  }}
                  transition={{ duration: 0.4 }}
                  className="flex items-start gap-2"
                >
                  <div className={`mt-0.5 rounded-full w-5 h-5 flex items-center justify-center text-[9px] font-bold shrink-0 ${
                    attackStep >= i ? 'bg-destructive/20 text-destructive' : 'bg-muted text-muted-foreground'
                  }`}>
                    {attackStep > i ? '✓' : i + 1}
                  </div>
                  <div>
                    <p className={`text-[10px] font-medium ${attackStep >= i ? 'text-foreground' : 'text-muted-foreground'}`}>
                      {step.label}
                    </p>
                    <p className="text-[9px] text-muted-foreground">{step.detail}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Defense panel */}
        <Card className="border-primary/20 bg-card overflow-hidden">
          <div className="p-3 border-b border-primary/20 flex items-center gap-2">
            <Shield className="h-3.5 w-3.5 text-primary" />
            <span className="text-[10px] font-heading text-primary tracking-widest">CipherNova Defense</span>
          </div>
          <CardContent className="p-0">
            <div className="relative h-32 bg-background/50 overflow-hidden">
              <SimulationCanvas steps={scenario.defenseSteps} type="defense" isRunning={phase === 'defense'} currentStep={defenseStep} />
              <div className="absolute inset-0 flex items-center justify-center">
                <Lock className={`h-8 w-8 transition-all duration-500 ${
                  phase === 'defense' || phase === 'complete' ? 'text-primary animate-pulse' : 'text-primary/20'
                }`} />
              </div>
            </div>
            <div className="p-3 space-y-2">
              {scenario.defenseSteps.map((step, i) => (
                <motion.div
                  key={i}
                  initial={false}
                  animate={{
                    opacity: defenseStep >= i ? 1 : 0.3,
                    x: defenseStep >= i ? 0 : 10,
                  }}
                  transition={{ duration: 0.4 }}
                  className="flex items-start gap-2"
                >
                  <div className={`mt-0.5 rounded-full w-5 h-5 flex items-center justify-center text-[9px] font-bold shrink-0 ${
                    defenseStep >= i ? 'bg-primary/20 text-primary' : 'bg-muted text-muted-foreground'
                  }`}>
                    {defenseStep > i ? '✓' : i + 1}
                  </div>
                  <div>
                    <p className={`text-[10px] font-medium ${defenseStep >= i ? 'text-foreground' : 'text-muted-foreground'}`}>
                      {step.label}
                    </p>
                    <p className="text-[9px] text-muted-foreground">{step.detail}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
