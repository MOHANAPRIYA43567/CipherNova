import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import { Lock, KeyRound, Hash, Send, ShieldCheck, ArrowDown, CheckCircle, Zap, FlaskConical } from 'lucide-react';
import CyberLab from '@/components/CyberLab';

const steps = [
  { id: 'plaintext', label: 'Plaintext Message', desc: 'Original message before any cryptographic operations', icon: Send, color: 'text-foreground' },
  { id: 'encrypt', label: 'KYBER-1024 Encryption', desc: 'Message encrypted using recipient\'s Kyber public key. Even quantum computers cannot break this lattice-based encryption.', icon: Lock, color: 'text-primary' },
  { id: 'sign', label: 'DILITHIUM-5 Signature', desc: 'Digital signature created using sender\'s Dilithium private key. Proves authenticity and non-repudiation.', icon: KeyRound, color: 'text-accent' },
  { id: 'hash', label: 'SHA3-256 Integrity Hash', desc: 'Cryptographic hash computed over the message to detect any tampering during transit.', icon: Hash, color: 'text-primary' },
  { id: 'transmit', label: 'Secure Transmission', desc: 'Encrypted + signed + hashed payload transmitted to recipient\'s inbox.', icon: Send, color: 'text-primary' },
  { id: 'verify', label: 'Verification & Decryption', desc: 'Recipient verifies signature, checks integrity hash, then decrypts with their Kyber private key.', icon: ShieldCheck, color: 'text-primary' },
];

export default function SimulationPage() {
  const [activeStep, setActiveStep] = useState(0);
  const [running, setRunning] = useState(false);

  const runSimulation = async () => {
    setRunning(true);
    for (let i = 0; i < steps.length; i++) {
      setActiveStep(i);
      await new Promise(r => setTimeout(r, 1200));
    }
    setRunning(false);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <h2 className="font-heading text-sm tracking-[0.15em] text-foreground">
        Simulation Lab
      </h2>
      <p className="text-xs text-muted-foreground">
        Explore quantum-safe encryption pipelines and interactive cyber attack simulations.
      </p>

      <Tabs defaultValue="pipeline" className="w-full">
        <TabsList className="bg-secondary/50 border border-border">
          <TabsTrigger value="pipeline" className="text-xs font-heading tracking-wider gap-1.5 data-[state=active]:bg-primary/15 data-[state=active]:text-primary">
            <FlaskConical className="h-3 w-3" />
            Encryption Pipeline
          </TabsTrigger>
          <TabsTrigger value="cyberlab" className="text-xs font-heading tracking-wider gap-1.5 data-[state=active]:bg-primary/15 data-[state=active]:text-primary">
            <Zap className="h-3 w-3" />
            Cyber Lab
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pipeline" className="mt-6">
          <button
            onClick={runSimulation}
            disabled={running}
            className="btn-gradient h-10 rounded px-6 text-xs flex items-center gap-2 disabled:opacity-50 mb-6"
          >
            {running ? 'Running...' : 'Run Simulation'}
          </button>

          <div className="space-y-1">
            {steps.map((step, i) => (
              <div key={step.id}>
                <Card className={`transition-all duration-500 ${
                  i <= activeStep ? 'border-primary/30 bg-primary/5' : 'border-border opacity-40'
                }`}>
                  <CardContent className="p-4 flex items-start gap-4">
                    <div className={`rounded p-2 transition-colors ${i <= activeStep ? 'bg-primary/15' : 'bg-muted'}`}>
                      {i < activeStep ? (
                        <CheckCircle className="h-4 w-4 text-primary" />
                      ) : (
                        <step.icon className={`h-4 w-4 ${i === activeStep ? step.color : 'text-muted-foreground'}`} />
                      )}
                    </div>
                    <div>
                      <p className={`text-xs font-medium ${i <= activeStep ? 'text-foreground' : 'text-muted-foreground'}`}>
                        {step.label}
                      </p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">{step.desc}</p>
                    </div>
                  </CardContent>
                </Card>
                {i < steps.length - 1 && (
                  <div className="flex justify-center py-0.5">
                    <ArrowDown className={`h-3 w-3 ${i < activeStep ? 'text-primary' : 'text-muted-foreground/30'}`} />
                  </div>
                )}
              </div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="cyberlab" className="mt-6">
          <CyberLab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
