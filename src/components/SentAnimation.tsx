import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle, Shield } from 'lucide-react';
import { useEffect, useState } from 'react';

interface SentAnimationProps {
  show: boolean;
  onComplete: () => void;
}

export default function SentAnimation({ show, onComplete }: SentAnimationProps) {
  useEffect(() => {
    if (show) {
      // Play a futuristic chime sound
      try {
        const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const playTone = (freq: number, start: number, dur: number, vol: number) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
          gain.gain.setValueAtTime(0, ctx.currentTime + start);
          gain.gain.linearRampToValueAtTime(vol, ctx.currentTime + start + 0.05);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + dur);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(ctx.currentTime + start);
          osc.stop(ctx.currentTime + start + dur);
        };
        // Rising chime sequence
        playTone(523, 0, 0.3, 0.15);    // C5
        playTone(659, 0.1, 0.3, 0.15);  // E5
        playTone(784, 0.2, 0.4, 0.18);  // G5
        playTone(1047, 0.35, 0.6, 0.12); // C6
      } catch (e) {
        // Audio not available
      }

      const timer = setTimeout(onComplete, 2800);
      return () => clearTimeout(timer);
    }
  }, [show, onComplete]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          style={{ background: 'hsl(220 30% 5% / 0.95)' }}
        >
          {/* Expanding rings */}
          {[0, 1, 2].map(i => (
            <motion.div
              key={i}
              className="absolute rounded-full border"
              style={{ borderColor: 'hsl(170 100% 42% / 0.3)' }}
              initial={{ width: 0, height: 0, opacity: 0.8 }}
              animate={{
                width: [0, 600 + i * 200],
                height: [0, 600 + i * 200],
                opacity: [0.6, 0],
              }}
              transition={{
                duration: 1.8,
                delay: 0.2 + i * 0.25,
                ease: 'easeOut',
              }}
            />
          ))}

          {/* Shield icon */}
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.1 }}
          >
            <div
              className="rounded-full p-6"
              style={{
                background: 'linear-gradient(135deg, hsl(170 100% 42% / 0.2), hsl(185 100% 50% / 0.2))',
                boxShadow: '0 0 60px hsl(170 100% 42% / 0.3), 0 0 120px hsl(170 100% 42% / 0.1)',
              }}
            >
              <CheckCircle className="h-16 w-16" style={{ color: 'hsl(170 100% 42%)' }} />
            </div>
          </motion.div>

          {/* Text */}
          <motion.h2
            className="mt-8 text-2xl font-bold tracking-[0.2em]"
            style={{
              fontFamily: "'Audiowide', cursive",
              color: 'hsl(170 100% 42%)',
              textShadow: '0 0 20px hsl(170 100% 42% / 0.5)',
            }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            MESSAGE SENT
          </motion.h2>

          <motion.p
            className="mt-3 text-xs tracking-[0.15em]"
            style={{ color: 'hsl(170 10% 45%)', fontFamily: "'Share Tech Mono', monospace" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.7 }}
          >
            QUANTUM-ENCRYPTED · DIGITALLY SIGNED · SECURE
          </motion.p>

          {/* Scanline effect */}
          <motion.div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: 'repeating-linear-gradient(0deg, transparent, transparent 2px, hsl(170 100% 42% / 0.02) 2px, hsl(170 100% 42% / 0.02) 4px)',
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
