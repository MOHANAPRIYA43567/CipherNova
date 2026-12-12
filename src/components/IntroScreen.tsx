import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

function drawIntro(
  ctx: CanvasRenderingContext2D,
  w: number, h: number,
  elapsed: number,
  phase: string
) {
  const cx = w / 2;
  const cy = h / 2;
  ctx.clearRect(0, 0, w * 2, h * 2);

  // --- Background: deep space with subtle noise ---
  const bgGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.8);
  bgGrad.addColorStop(0, 'hsla(220, 40%, 4%, 1)');
  bgGrad.addColorStop(0.5, 'hsla(220, 35%, 2%, 1)');
  bgGrad.addColorStop(1, 'hsla(220, 30%, 1%, 1)');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // --- Layer 1: Starfield with parallax ---
  const starSeed = 42;
  for (let i = 0; i < 200; i++) {
    const sx = ((i * 7919 + starSeed) % 10000) / 10000 * w;
    const sy = ((i * 6271 + starSeed) % 10000) / 10000 * h;
    const depth = (i % 3) + 1;
    const twinkle = Math.sin(elapsed * (2 + i * 0.1) + i) * 0.5 + 0.5;
    const size = (0.3 + twinkle * 0.8) / depth;
    const alpha = (0.15 + twinkle * 0.35) / depth;
    ctx.beginPath();
    ctx.arc(sx, sy, size, 0, Math.PI * 2);
    ctx.fillStyle = `hsla(${170 + (i % 40)}, 60%, 80%, ${alpha})`;
    ctx.fill();
  }

  // --- Layer 2: Electromagnetic wave rings ---
  const waveCount = phase === 'reveal' || phase === 'zoom' ? 10 : 6;
  for (let i = 0; i < waveCount; i++) {
    const baseR = 30 + i * (Math.min(w, h) * 0.05);
    const pulse = Math.sin(elapsed * 3 - i * 0.8) * 8;
    const r = baseR + pulse;
    const alpha = Math.max(0, 0.08 - i * 0.008) * (phase === 'reveal' || phase === 'zoom' ? 2.5 : 1);

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    const grad = ctx.createRadialGradient(cx, cy, r - 2, cx, cy, r + 2);
    grad.addColorStop(0, `hsla(170, 100%, 50%, 0)`);
    grad.addColorStop(0.5, `hsla(170, 100%, 55%, ${alpha})`);
    grad.addColorStop(1, `hsla(170, 100%, 50%, 0)`);
    ctx.strokeStyle = `hsla(170, 100%, 50%, ${alpha})`;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // --- Layer 3: DNA-style double helix ---
  const helixLen = Math.min(w, h) * 0.35;
  const helixSteps = 60;
  const helixSpeed = elapsed * 2;
  for (let s = 0; s < helixSteps; s++) {
    const t = s / helixSteps;
    const y = cy - helixLen / 2 + t * helixLen;
    const angle = t * Math.PI * 4 + helixSpeed;
    const x1 = cx + Math.cos(angle) * 40;
    const x2 = cx + Math.cos(angle + Math.PI) * 40;
    const z1 = Math.sin(angle);
    const z2 = Math.sin(angle + Math.PI);
    const a1 = 0.1 + z1 * 0.08;
    const a2 = 0.1 + z2 * 0.08;

    // Strand 1
    ctx.beginPath();
    ctx.arc(x1, y, 1.5 + z1 * 0.5, 0, Math.PI * 2);
    ctx.fillStyle = `hsla(170, 100%, 60%, ${Math.max(0, a1)})`;
    ctx.fill();

    // Strand 2
    ctx.beginPath();
    ctx.arc(x2, y, 1.5 + z2 * 0.5, 0, Math.PI * 2);
    ctx.fillStyle = `hsla(280, 80%, 65%, ${Math.max(0, a2)})`;
    ctx.fill();

    // Connecting rungs every 4 steps
    if (s % 4 === 0) {
      ctx.beginPath();
      ctx.moveTo(x1, y);
      ctx.lineTo(x2, y);
      ctx.strokeStyle = `hsla(185, 100%, 55%, 0.04)`;
      ctx.lineWidth = 0.5;
      ctx.stroke();
    }
  }

  // --- Layer 4: Orbiting shield fragments ---
  const shieldCount = 8;
  const shieldR = Math.min(w, h) * 0.2;
  const converge = phase === 'reveal' || phase === 'zoom' ? Math.min((elapsed - 1.8) * 2, 1) : 0;

  for (let i = 0; i < shieldCount; i++) {
    const angle = (Math.PI * 2 * i) / shieldCount + elapsed * 0.4;
    const r = shieldR * (1 - converge * 0.6);
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    const arcLen = Math.PI * 0.18;

    ctx.beginPath();
    ctx.arc(px, py, 12 - converge * 4, angle - arcLen, angle + arcLen);
    ctx.strokeStyle = `hsla(170, 100%, 55%, ${0.2 + converge * 0.5})`;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Glow behind shield fragment
    const sg = ctx.createRadialGradient(px, py, 0, px, py, 20);
    sg.addColorStop(0, `hsla(170, 100%, 55%, ${0.06 + converge * 0.08})`);
    sg.addColorStop(1, 'hsla(170, 100%, 55%, 0)');
    ctx.beginPath();
    ctx.arc(px, py, 20, 0, Math.PI * 2);
    ctx.fillStyle = sg;
    ctx.fill();
  }

  // --- Layer 5: Outer rotating hex ring ---
  const hexRingR = Math.min(w, h) * 0.32;
  const hexCount = 18;
  for (let i = 0; i < hexCount; i++) {
    const angle = (Math.PI * 2 * i) / hexCount - elapsed * 0.15;
    const hx = cx + Math.cos(angle) * hexRingR;
    const hy = cy + Math.sin(angle) * hexRingR;
    const hexSize = 6;
    const wave = Math.sin(elapsed * 2 + i * 0.5) * 0.5 + 0.5;
    const alpha = 0.03 + wave * 0.04;

    ctx.beginPath();
    for (let j = 0; j < 6; j++) {
      const a = (Math.PI / 3) * j - Math.PI / 6 + angle;
      const hpx = hx + Math.cos(a) * hexSize;
      const hpy = hy + Math.sin(a) * hexSize;
      j === 0 ? ctx.moveTo(hpx, hpy) : ctx.lineTo(hpx, hpy);
    }
    ctx.closePath();
    ctx.strokeStyle = `hsla(185, 100%, 55%, ${alpha})`;
    ctx.lineWidth = 0.5;
    ctx.stroke();
  }

  // --- Layer 6: Scanning beam (scan phase) ---
  if (phase === 'scan' || phase === 'reveal') {
    const scanAngle = elapsed * 2.5;
    const scanLen = Math.max(w, h) * 0.6;
    const sx = cx + Math.cos(scanAngle) * scanLen;
    const sy = cy + Math.sin(scanAngle) * scanLen;

    const beamGrad = ctx.createLinearGradient(cx, cy, sx, sy);
    beamGrad.addColorStop(0, 'hsla(170, 100%, 55%, 0.15)');
    beamGrad.addColorStop(0.4, 'hsla(170, 100%, 55%, 0.03)');
    beamGrad.addColorStop(1, 'hsla(170, 100%, 55%, 0)');

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(
      cx + Math.cos(scanAngle - 0.08) * scanLen,
      cy + Math.sin(scanAngle - 0.08) * scanLen
    );
    ctx.lineTo(
      cx + Math.cos(scanAngle + 0.08) * scanLen,
      cy + Math.sin(scanAngle + 0.08) * scanLen
    );
    ctx.closePath();
    ctx.fillStyle = beamGrad;
    ctx.fill();
  }

  // --- Layer 7: Data matrix rain (edges only) ---
  const chars = '01ΨΩΔΣ∞◊⬡⬢'.split('');
  ctx.font = '9px "JetBrains Mono", monospace';
  const colW = 22;
  const rainCols = 6;
  // Left edge
  for (let c = 0; c < rainCols; c++) {
    const speed = 35 + (c * 11) % 25;
    const offset = ((elapsed * speed) + c * 60) % h;
    const ci = Math.floor((elapsed * 4 + c * 1.7) % chars.length);
    const x = c * colW + 8;
    ctx.fillStyle = `hsla(170, 100%, 65%, ${0.25 + Math.sin(elapsed * 2 + c) * 0.1})`;
    ctx.fillText(chars[ci], x, offset);
    for (let t = 1; t < 5; t++) {
      const ty = offset - t * 14;
      if (ty < 0) continue;
      ctx.fillStyle = `hsla(170, 100%, 50%, ${0.08 - t * 0.015})`;
      ctx.fillText(chars[(ci + t * 2) % chars.length], x, ty);
    }
  }
  // Right edge
  for (let c = 0; c < rainCols; c++) {
    const speed = 30 + (c * 13) % 20;
    const offset = ((elapsed * speed) + c * 40 + 200) % h;
    const ci = Math.floor((elapsed * 3.5 + c * 2.1) % chars.length);
    const x = w - (c * colW) - 16;
    ctx.fillStyle = `hsla(185, 100%, 65%, ${0.2 + Math.sin(elapsed * 1.8 + c) * 0.1})`;
    ctx.fillText(chars[ci], x, offset);
    for (let t = 1; t < 5; t++) {
      const ty = offset - t * 14;
      if (ty < 0) continue;
      ctx.fillStyle = `hsla(185, 100%, 50%, ${0.06 - t * 0.012})`;
      ctx.fillText(chars[(ci + t) % chars.length], x, ty);
    }
  }

  // --- Center core glow ---
  const intensity = phase === 'zoom' ? 0.6 : phase === 'reveal' ? 0.4 : 0.08 + Math.sin(elapsed * 2.5) * 0.04;
  const glowR = phase === 'zoom' ? 400 : phase === 'reveal' ? 200 : 100;
  const cGlow = ctx.createRadialGradient(cx, cy, 0, cx, cy, glowR);
  cGlow.addColorStop(0, `hsla(170, 100%, 60%, ${intensity})`);
  cGlow.addColorStop(0.3, `hsla(185, 100%, 55%, ${intensity * 0.5})`);
  cGlow.addColorStop(0.6, `hsla(280, 70%, 50%, ${intensity * 0.15})`);
  cGlow.addColorStop(1, 'hsla(170, 100%, 50%, 0)');
  ctx.beginPath();
  ctx.arc(cx, cy, glowR, 0, Math.PI * 2);
  ctx.fillStyle = cGlow;
  ctx.fill();

  // --- Center diamond/core shape ---
  if (phase !== 'boot') {
    const coreSize = phase === 'zoom' ? 25 : phase === 'reveal' ? 18 : 12;
    const rot = elapsed * 0.8;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.moveTo(0, -coreSize);
    ctx.lineTo(coreSize * 0.6, 0);
    ctx.lineTo(0, coreSize);
    ctx.lineTo(-coreSize * 0.6, 0);
    ctx.closePath();
    ctx.strokeStyle = `hsla(170, 100%, 55%, ${0.3 + converge * 0.5})`;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = `hsla(170, 100%, 55%, ${0.05 + converge * 0.1})`;
    ctx.fill();
    ctx.restore();
  }
}

function playBootAudio() {
  try {
    const ac = new AudioContext();
    const master = ac.createGain();
    master.gain.value = 0.12;
    master.connect(ac.destination);

    // Reverb via convolver
    const convolver = ac.createConvolver();
    const reverbLen = ac.sampleRate * 1.5;
    const reverbBuf = ac.createBuffer(2, reverbLen, ac.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = reverbBuf.getChannelData(ch);
      for (let i = 0; i < reverbLen; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ac.sampleRate * 0.4));
      }
    }
    convolver.buffer = reverbBuf;
    const reverbGain = ac.createGain();
    reverbGain.gain.value = 0.3;
    convolver.connect(reverbGain);
    reverbGain.connect(master);

    const playTone = (freq: number, start: number, dur: number, vol: number, type: OscillatorType = 'sine', useReverb = true) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.connect(gain);
      gain.connect(master);
      if (useReverb) gain.connect(convolver);
      osc.frequency.value = freq;
      osc.type = type;
      gain.gain.setValueAtTime(0, ac.currentTime + start);
      gain.gain.linearRampToValueAtTime(vol, ac.currentTime + start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + start + dur);
      osc.start(ac.currentTime + start);
      osc.stop(ac.currentTime + start + dur + 0.1);
    };

    // Phase 1: Deep sub-bass rumble (0-0.8s)
    playTone(55, 0, 1.2, 0.4, 'sine');
    playTone(82.5, 0.1, 1, 0.2, 'sine');

    // Phase 1: Glitchy boot clicks (0.1-0.6s)
    for (let i = 0; i < 6; i++) {
      playTone(2000 + i * 500, 0.1 + i * 0.08, 0.02, 0.15, 'square', false);
    }

    // Phase 2: Rising scan tone (0.7-1.8s)
    const scanOsc = ac.createOscillator();
    const scanGain = ac.createGain();
    scanOsc.connect(scanGain);
    scanGain.connect(master);
    scanGain.connect(convolver);
    scanOsc.type = 'sawtooth';
    scanOsc.frequency.setValueAtTime(100, ac.currentTime + 0.7);
    scanOsc.frequency.exponentialRampToValueAtTime(800, ac.currentTime + 1.6);
    scanGain.gain.setValueAtTime(0, ac.currentTime + 0.7);
    scanGain.gain.linearRampToValueAtTime(0.06, ac.currentTime + 0.9);
    scanGain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 1.8);
    scanOsc.start(ac.currentTime + 0.7);
    scanOsc.stop(ac.currentTime + 1.9);

    // Phase 3: Reveal chord – cinematic (1.8-3.5s)
    const chord = [
      { f: 130.81, d: 1.5 },  // C3
      { f: 196, d: 1.3 },     // G3
      { f: 261.63, d: 1.2 },  // C4
      { f: 329.63, d: 1.1 },  // E4
      { f: 392, d: 1.0 },     // G4
      { f: 523.25, d: 0.9 },  // C5
    ];
    chord.forEach((n, i) => {
      playTone(n.f, 1.8 + i * 0.06, n.d, 0.18 - i * 0.02, 'sine');
    });

    // Phase 3: Shimmer pad
    playTone(1046.5, 2.0, 1.5, 0.03, 'triangle');
    playTone(1318.5, 2.05, 1.4, 0.02, 'triangle');

    // Phase 4: Final impact boom (3.2s)
    const impactOsc = ac.createOscillator();
    const impactGain = ac.createGain();
    impactOsc.connect(impactGain);
    impactGain.connect(master);
    impactGain.connect(convolver);
    impactOsc.type = 'sine';
    impactOsc.frequency.setValueAtTime(80, ac.currentTime + 3.2);
    impactOsc.frequency.exponentialRampToValueAtTime(30, ac.currentTime + 3.8);
    impactGain.gain.setValueAtTime(0, ac.currentTime + 3.2);
    impactGain.gain.linearRampToValueAtTime(0.5, ac.currentTime + 3.22);
    impactGain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 3.9);
    impactOsc.start(ac.currentTime + 3.2);
    impactOsc.stop(ac.currentTime + 4);

    // White noise burst for impact texture
    const noiseLen = ac.sampleRate * 0.15;
    const noiseBuf = ac.createBuffer(1, noiseLen, ac.sampleRate);
    const noiseData = noiseBuf.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) {
      noiseData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ac.sampleRate * 0.03));
    }
    const noiseNode = ac.createBufferSource();
    noiseNode.buffer = noiseBuf;
    const noiseGain = ac.createGain();
    noiseGain.gain.value = 0.15;
    noiseNode.connect(noiseGain);
    noiseGain.connect(master);
    noiseNode.start(ac.currentTime + 3.2);

    return ac;
  } catch {
    return null;
  }
}

export default function IntroScreen({ onComplete }: { onComplete: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<'boot' | 'scan' | 'reveal' | 'zoom' | 'done'>('boot');
  const animRef = useRef<number>(0);
  const startTime = useRef(Date.now());
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.width / dpr;
    const h = canvas.height / dpr;
    const elapsed = (Date.now() - startTime.current) / 1000;
    drawIntro(ctx, w, h, elapsed, phaseRef.current);
    animRef.current = requestAnimationFrame(draw);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    canvas.getContext('2d')!.scale(dpr, dpr);
    startTime.current = Date.now();
    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw]);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase('scan'), 600),
      setTimeout(() => setPhase('reveal'), 1600),
      setTimeout(() => setPhase('zoom'), 3200),
      setTimeout(() => setPhase('done'), 3900),
      setTimeout(onComplete, 4000),
    ];
    return () => timers.forEach(clearTimeout);
  }, [onComplete]);

  useEffect(() => {
    playBootAudio();
  }, []);

  return (
    <AnimatePresence>
      {phase !== 'done' && (
        <motion.div
          className="fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden"
          style={{ background: 'hsl(220, 30%, 2%)' }}
          animate={phase === 'zoom' ? { scale: 20, opacity: 0 } : { scale: 1, opacity: 1 }}
          transition={phase === 'zoom' ? { duration: 0.8, ease: [0.4, 0, 0.2, 1] } : { duration: 0.3 }}
        >
          <canvas ref={canvasRef} className="absolute inset-0" />

          {/* Boot text - top left */}
          <AnimatePresence>
            {phase === 'boot' && (
              <motion.div
                className="absolute z-10 font-mono text-[9px] space-y-1"
                style={{ top: '12%', left: '6%' }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                {[
                  '> INITIALIZING QUANTUM MESH v4.2.1...',
                  '> KYBER-1024 ✓  DILITHIUM-5 ✓  SHA3-256 ✓',
                  '> POST-QUANTUM CRYPTOGRAPHY: ACTIVE',
                  '> SECURE CHANNEL ESTABLISHED',
                ].map((line, i) => (
                  <motion.p
                    key={i}
                    className="text-primary/50"
                    initial={{ opacity: 0, x: -15 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1, duration: 0.15 }}
                  >
                    {line}
                  </motion.p>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Scan text - bottom right */}
          <AnimatePresence>
            {phase === 'scan' && (
              <motion.div
                className="absolute z-10 font-mono text-[9px] space-y-1"
                style={{ bottom: '15%', right: '6%', textAlign: 'right' }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                {[
                  'SCANNING THREAT VECTORS ██████░░ 78%',
                  'QUANTUM RESISTANCE: MAXIMUM',
                  'TRUST NETWORK: ONLINE',
                  'ZERO-KNOWLEDGE PROOFS: VERIFIED',
                ].map((line, i) => (
                  <motion.p
                    key={i}
                    className="text-accent/50"
                    initial={{ opacity: 0, x: 15 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1, duration: 0.15 }}
                  >
                    {line}
                  </motion.p>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Scan text - top right */}
          <AnimatePresence>
            {phase === 'scan' && (
              <motion.div
                className="absolute z-10 font-mono text-[9px]"
                style={{ top: '12%', right: '6%', textAlign: 'right' }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.4 }}
                exit={{ opacity: 0 }}
              >
                <p className="text-primary/30">NODE: ALPHA-7</p>
                <p className="text-primary/30">LAT: 37.7749° N</p>
                <p className="text-primary/30">UPTIME: 99.97%</p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Logo & brand */}
          <motion.div
            className="relative z-10 flex flex-col items-center gap-4"
            initial={{ scale: 0, opacity: 0 }}
            animate={phase === 'reveal' || phase === 'zoom' ? { scale: 1, opacity: 1 } : {}}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          >
            <motion.div
              animate={phase === 'reveal' || phase === 'zoom' ? {
                filter: [
                  'drop-shadow(0 0 4px hsla(170,100%,50%,0.2))',
                  'drop-shadow(0 0 60px hsla(170,100%,50%,1))',
                  'drop-shadow(0 0 25px hsla(170,100%,50%,0.6))',
                ],
              } : {}}
              transition={{ duration: 1.2, ease: 'easeInOut' }}
            >
              <img src="/favicon.png" alt="CipherNova" style={{ width: 100, height: 100 }} />
            </motion.div>

            <motion.h1
              className="text-4xl"
              style={{ fontFamily: "'Audiowide', cursive", letterSpacing: '0.35em' }}
              initial={{ opacity: 0, y: 20 }}
              animate={phase === 'reveal' || phase === 'zoom' ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <span style={{ color: 'hsl(170, 40%, 90%)', textShadow: '0 0 25px hsla(170,100%,50%,0.7), 0 0 80px hsla(170,100%,50%,0.3)' }}>
                CIPHER
              </span>
              <span style={{ color: 'hsl(185, 100%, 60%)', textShadow: '0 0 25px hsla(185,100%,55%,0.8), 0 0 80px hsla(185,100%,55%,0.3)' }}>
                NOVA
              </span>
            </motion.h1>

            <motion.div
              className="flex flex-col items-center gap-2"
              initial={{ opacity: 0 }}
              animate={phase === 'reveal' || phase === 'zoom' ? { opacity: 1 } : {}}
              transition={{ duration: 0.4, delay: 0.4 }}
            >
              <p className="text-[10px] font-mono tracking-[0.4em] text-primary/50">
                POST-QUANTUM SECURE COMMUNICATIONS
              </p>
              <div className="flex gap-2 mt-1">
                {['KYBER-1024', 'DILITHIUM-5', 'SHA3-256', 'AES-256'].map((tag, i) => (
                  <motion.span
                    key={tag}
                    className="text-[7px] font-mono tracking-[0.15em] px-2 py-0.5 rounded border border-primary/20 text-primary/35"
                    initial={{ opacity: 0, scale: 0.5 }}
                    animate={phase === 'reveal' || phase === 'zoom' ? { opacity: 1, scale: 1 } : {}}
                    transition={{ delay: 0.5 + i * 0.06, duration: 0.25, type: 'spring', stiffness: 300 }}
                  >
                    {tag}
                  </motion.span>
                ))}
              </div>
            </motion.div>
          </motion.div>

          {/* Shockwave rings on reveal */}
          {(phase === 'reveal' || phase === 'zoom') && (
            <>
              {[
                { delay: 0, dur: 1, size: 500, border: '2px', alpha: 0.6 },
                { delay: 0.1, dur: 1.4, size: 800, border: '1px', alpha: 0.3 },
                { delay: 0.2, dur: 1.8, size: 1200, border: '0.5px', alpha: 0.12 },
              ].map((ring, i) => (
                <motion.div
                  key={i}
                  className="absolute rounded-full"
                  style={{ border: `${ring.border} solid hsla(170, 100%, 50%, ${ring.alpha})` }}
                  initial={{ width: 100, height: 100, opacity: ring.alpha }}
                  animate={{ width: ring.size, height: ring.size, opacity: 0 }}
                  transition={{ duration: ring.dur, ease: 'easeOut', delay: ring.delay }}
                />
              ))}
            </>
          )}

          {/* Corner frame lines */}
          <div className="absolute inset-0 z-10 pointer-events-none">
            {/* Top-left */}
            <div className="absolute top-6 left-6 w-12 h-12 border-t border-l border-primary/15" />
            {/* Top-right */}
            <div className="absolute top-6 right-6 w-12 h-12 border-t border-r border-primary/15" />
            {/* Bottom-left */}
            <div className="absolute bottom-6 left-6 w-12 h-12 border-b border-l border-primary/15" />
            {/* Bottom-right */}
            <div className="absolute bottom-6 right-6 w-12 h-12 border-b border-r border-primary/15" />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
