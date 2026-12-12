import { useEffect, useRef } from 'react';

interface WatermarkOverlayProps {
  email: string;
}

export default function WatermarkOverlay({ email }: WatermarkOverlayProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number>(0);
  const offsetRef = useRef(0);

  useEffect(() => {
    const animate = () => {
      offsetRef.current = (offsetRef.current + 0.15) % 200;
      if (containerRef.current) {
        containerRef.current.style.backgroundPosition = `${offsetRef.current}px ${offsetRef.current * 0.5}px`;
      }
      animRef.current = requestAnimationFrame(animate);
    };
    animRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animRef.current);
  }, []);

  const now = new Date();
  const timestamp = `${now.toLocaleDateString()} ${now.toLocaleTimeString()}`;
  const text = `${email}  •  ${timestamp}`;

  // Create SVG watermark pattern
  const svgText = encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200">
      <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle"
        transform="rotate(-25, 200, 100)"
        fill="hsla(170, 100%, 42%, 0.045)"
        font-family="JetBrains Mono, monospace"
        font-size="11"
        letter-spacing="2">${text}</text>
    </svg>`
  );

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 pointer-events-none select-none z-10"
      style={{
        backgroundImage: `url("data:image/svg+xml,${svgText}")`,
        backgroundRepeat: 'repeat',
      }}
    />
  );
}
