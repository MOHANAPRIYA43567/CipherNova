import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, ShieldCheck, ShieldAlert, ShieldX, Users, Key, AlertTriangle, UserCheck } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { TrustContact, computeTrustScore, getTrustLevel, getTrustBadge } from '@/hooks/useTrustNetwork';

interface TrustNetworkPanelProps {
  contacts: TrustContact[];
  overallScore: number;
  onVerify: (contactId: string) => void;
  onRemove: (contactId: string) => void;
}

export default function TrustNetworkPanel({ contacts, overallScore, onVerify, onRemove }: TrustNetworkPanelProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  const trusted = contacts.filter(c => c.trust_level === 'quantum-trusted').length;
  const partial = contacts.filter(c => c.trust_level === 'partially-trusted').length;
  const unverified = contacts.filter(c => c.trust_level === 'unverified').length;

  // Trust graph visualization
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);

    const cx = w / 2;
    const cy = h / 2;
    const startTime = Date.now();

    const draw = () => {
      const elapsed = (Date.now() - startTime) / 1000;
      ctx.clearRect(0, 0, w, h);

      // Center node (you)
      const centerGlow = ctx.createRadialGradient(cx, cy, 0, cx, cy, 30);
      centerGlow.addColorStop(0, 'hsla(170, 100%, 50%, 0.4)');
      centerGlow.addColorStop(1, 'hsla(170, 100%, 50%, 0)');
      ctx.beginPath();
      ctx.arc(cx, cy, 30, 0, Math.PI * 2);
      ctx.fillStyle = centerGlow;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fillStyle = 'hsl(170, 100%, 50%)';
      ctx.fill();

      ctx.font = '9px "JetBrains Mono"';
      ctx.fillStyle = 'hsl(170, 40%, 85%)';
      ctx.textAlign = 'center';
      ctx.fillText('YOU', cx, cy + 22);

      // Contact nodes
      const nodeCount = Math.min(contacts.length, 12);
      const radius = Math.min(w, h) * 0.32;

      for (let i = 0; i < nodeCount; i++) {
        const contact = contacts[i];
        const angle = (Math.PI * 2 * i) / nodeCount - Math.PI / 2;
        const wobble = Math.sin(elapsed * 1.5 + i * 0.7) * 3;
        const nx = cx + Math.cos(angle) * (radius + wobble);
        const ny = cy + Math.sin(angle) * (radius + wobble);
        const score = computeTrustScore(contact);
        const level = getTrustLevel(score);

        // Connection line
        const lineAlpha = level === 'quantum-trusted' ? 0.4 : level === 'partially-trusted' ? 0.2 : 0.08;
        const lineColor = level === 'quantum-trusted'
          ? `hsla(170, 100%, 50%, ${lineAlpha})`
          : level === 'partially-trusted'
            ? `hsla(45, 100%, 55%, ${lineAlpha})`
            : `hsla(0, 72%, 51%, ${lineAlpha})`;

        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(nx, ny);
        ctx.strokeStyle = lineColor;
        ctx.lineWidth = level === 'quantum-trusted' ? 1.5 : 0.8;
        ctx.stroke();

        // Pulse along line
        if (level === 'quantum-trusted') {
          const pulsePos = ((elapsed * 0.5 + i * 0.3) % 1);
          const px = cx + (nx - cx) * pulsePos;
          const py = cy + (ny - cy) * pulsePos;
          ctx.beginPath();
          ctx.arc(px, py, 2, 0, Math.PI * 2);
          ctx.fillStyle = 'hsla(170, 100%, 50%, 0.6)';
          ctx.fill();
        }

        // Node
        const nodeColor = level === 'quantum-trusted'
          ? 'hsl(170, 100%, 50%)'
          : level === 'partially-trusted'
            ? 'hsl(45, 100%, 55%)'
            : 'hsl(0, 72%, 51%)';

        ctx.beginPath();
        ctx.arc(nx, ny, 5, 0, Math.PI * 2);
        ctx.fillStyle = nodeColor;
        ctx.fill();

        // Label
        const name = (contact.display_name || contact.email || '').slice(0, 10);
        ctx.font = '8px "JetBrains Mono"';
        ctx.fillStyle = 'hsl(170, 10%, 55%)';
        ctx.textAlign = 'center';
        ctx.fillText(name, nx, ny + 14);
      }

      animRef.current = requestAnimationFrame(draw);
    };

    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [contacts]);

  const getAvatarUrl = (url: string | null) => {
    if (!url) return null;
    return supabase.storage.from('avatars').getPublicUrl(url).data.publicUrl;
  };

  return (
    <div className="space-y-4">
      {/* Stats row */}
      <div className="grid grid-cols-4 gap-2">
        <StatCard icon={<Users className="h-4 w-4" />} label="Total" value={contacts.length} color="text-foreground" />
        <StatCard icon={<ShieldCheck className="h-4 w-4" />} label="Trusted" value={trusted} color="text-primary" />
        <StatCard icon={<Shield className="h-4 w-4" />} label="Partial" value={partial} color="text-warning" />
        <StatCard icon={<ShieldX className="h-4 w-4" />} label="Unverified" value={unverified} color="text-destructive" />
      </div>

      {/* Overall trust score */}
      <Card className="border-glow bg-card/90">
        <CardContent className="p-4 flex items-center gap-4">
          <div className="relative h-14 w-14 shrink-0">
            <svg viewBox="0 0 36 36" className="h-14 w-14 -rotate-90">
              <path
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                fill="none" stroke="hsl(220, 25%, 12%)" strokeWidth="3"
              />
              <path
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                fill="none" stroke="hsl(170, 100%, 42%)" strokeWidth="3"
                strokeDasharray={`${overallScore}, 100`}
                className="transition-all duration-1000"
              />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-primary">
              {overallScore}
            </span>
          </div>
          <div>
            <p className="font-heading text-xs tracking-wider text-foreground">Network Trust Score</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              Based on verified keys, interactions & manual verification
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Trust Graph */}
      <Card className="border-border">
        <CardContent className="p-4">
          <p className="font-heading text-[10px] tracking-wider text-foreground mb-2">Trust Network Graph</p>
          <canvas
            ref={canvasRef}
            className="w-full rounded bg-secondary/30 border border-border"
            style={{ height: 220 }}
          />
        </CardContent>
      </Card>

      {/* Contact list */}
      <div className="space-y-2">
        <p className="font-heading text-[10px] tracking-wider text-foreground">Trusted Contacts</p>
        {contacts.length === 0 ? (
          <p className="text-xs text-muted-foreground py-4 text-center">
            No contacts in your trust network yet. Send or receive emails to build trust.
          </p>
        ) : (
          <AnimatePresence>
            {contacts.map((contact, i) => {
              const score = computeTrustScore(contact);
              const badge = getTrustBadge(contact.trust_level);
              const avatarUrl = getAvatarUrl(contact.avatar_url);
              return (
                <motion.div
                  key={contact.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <Card className="border-border hover:border-primary/20 transition-colors">
                    <CardContent className="p-3 flex items-center gap-3">
                      {avatarUrl ? (
                        <img src={avatarUrl} className="h-8 w-8 rounded-full object-cover border border-border" alt="" />
                      ) : (
                        <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center text-primary text-xs font-bold">
                          {(contact.display_name || contact.email || '?').charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-foreground truncate">{contact.display_name || contact.email}</p>
                        <p className="text-[10px] text-muted-foreground truncate">{contact.email}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[10px] font-mono text-muted-foreground">{score}%</span>
                        <Badge variant="outline" className={`text-[8px] ${badge.bg} ${badge.color}`}>
                          {badge.label}
                        </Badge>
                        {!contact.manually_verified && (
                          <button
                            onClick={() => onVerify(contact.contact_id)}
                            className="p-1 rounded text-muted-foreground hover:text-primary transition-colors"
                            title="Manually verify"
                          >
                            <UserCheck className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: number; color: string }) {
  return (
    <div className="rounded bg-secondary/50 border border-border p-2.5 text-center">
      <div className={`flex justify-center mb-1 ${color}`}>{icon}</div>
      <p className="text-lg font-bold text-foreground">{value}</p>
      <p className="text-[9px] text-muted-foreground font-label">{label}</p>
    </div>
  );
}
