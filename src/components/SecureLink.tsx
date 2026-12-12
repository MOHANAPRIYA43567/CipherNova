import { useState, useCallback } from 'react';
import { ShieldCheck, ShieldAlert, ExternalLink, Loader2, AlertTriangle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface SecureLinkProps {
  href: string;
  children: React.ReactNode;
}

type RiskLevel = 'safe' | 'suspicious' | 'dangerous' | 'unknown';

interface LinkStatus {
  risk: RiskLevel;
  reputation: number; // 0-100
  reason: string;
}

const SUSPICIOUS_TLDS = ['.xyz', '.top', '.click', '.loan', '.work', '.gq', '.ml', '.tk', '.cf', '.ga', '.buzz', '.icu'];
const PHISHING_KEYWORDS = ['login', 'verify', 'secure', 'account', 'update', 'confirm', 'password', 'banking', 'paypal', 'signin'];
const TRUSTED_DOMAINS = ['google.com', 'github.com', 'microsoft.com', 'apple.com', 'amazon.com', 'stackoverflow.com', 'mozilla.org', 'wikipedia.org', 'linkedin.com'];

function analyzeLinkSecurity(url: string): LinkStatus {
  try {
    const parsed = new URL(url);
    const domain = parsed.hostname.toLowerCase();
    const fullPath = (parsed.pathname + parsed.search).toLowerCase();

    // Check trusted domains
    if (TRUSTED_DOMAINS.some(td => domain === td || domain.endsWith('.' + td))) {
      return { risk: 'safe', reputation: 95, reason: 'Trusted domain' };
    }

    let score = 70;
    const flags: string[] = [];

    // Suspicious TLD
    if (SUSPICIOUS_TLDS.some(tld => domain.endsWith(tld))) {
      score -= 30;
      flags.push('Suspicious TLD');
    }

    // IP address as domain
    if (/^\d+\.\d+\.\d+\.\d+$/.test(domain)) {
      score -= 40;
      flags.push('IP-based URL');
    }

    // Excessive subdomains
    if (domain.split('.').length > 4) {
      score -= 20;
      flags.push('Excessive subdomains');
    }

    // Phishing keywords in path
    const phishHits = PHISHING_KEYWORDS.filter(kw => fullPath.includes(kw));
    if (phishHits.length > 1) {
      score -= 25;
      flags.push('Suspicious path keywords');
    }

    // Very long URL (common in phishing)
    if (url.length > 200) {
      score -= 10;
      flags.push('Unusually long URL');
    }

    // HTTP (not HTTPS)
    if (parsed.protocol === 'http:') {
      score -= 15;
      flags.push('No HTTPS');
    }

    // Homograph-like characters
    if (/[а-яА-Я]/.test(domain) || domain.includes('xn--')) {
      score -= 35;
      flags.push('IDN/homograph domain');
    }

    score = Math.max(0, Math.min(100, score));

    if (score >= 70) return { risk: 'safe', reputation: score, reason: flags[0] || 'Clean' };
    if (score >= 40) return { risk: 'suspicious', reputation: score, reason: flags.join(', ') };
    return { risk: 'dangerous', reputation: score, reason: flags.join(', ') };
  } catch {
    return { risk: 'unknown', reputation: 0, reason: 'Invalid URL' };
  }
}

const riskConfig: Record<RiskLevel, { color: string; bg: string; border: string; icon: React.ReactNode }> = {
  safe: {
    color: 'text-primary',
    bg: 'bg-primary/10',
    border: 'border-primary/25',
    icon: <ShieldCheck className="h-3 w-3" />,
  },
  suspicious: {
    color: 'text-warning',
    bg: 'bg-warning/10',
    border: 'border-warning/25',
    icon: <AlertTriangle className="h-3 w-3" />,
  },
  dangerous: {
    color: 'text-destructive',
    bg: 'bg-destructive/10',
    border: 'border-destructive/25',
    icon: <ShieldAlert className="h-3 w-3" />,
  },
  unknown: {
    color: 'text-muted-foreground',
    bg: 'bg-muted/50',
    border: 'border-border',
    icon: <AlertTriangle className="h-3 w-3" />,
  },
};

export default function SecureLink({ href, children }: SecureLinkProps) {
  const [showDetail, setShowDetail] = useState(false);
  const [blocked, setBlocked] = useState(false);

  const status = analyzeLinkSecurity(href);
  const config = riskConfig[status.risk];

  const handleClick = useCallback((e: React.MouseEvent) => {
    if (status.risk === 'dangerous') {
      e.preventDefault();
      setBlocked(true);
      setShowDetail(true);
    } else if (status.risk === 'suspicious') {
      e.preventDefault();
      setShowDetail(true);
    }
  }, [status.risk]);

  const proceedAnyway = useCallback(() => {
    window.open(href, '_blank', 'noopener,noreferrer');
    setShowDetail(false);
    setBlocked(false);
  }, [href]);

  return (
    <span className="relative inline">
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={handleClick}
        className={`inline-flex items-center gap-1 underline decoration-dotted underline-offset-2 transition-colors ${config.color} hover:opacity-80`}
      >
        {children}
        <ExternalLink className="h-2.5 w-2.5 inline shrink-0" />
        <span className={`inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-[8px] font-label ${config.bg} ${config.border} border ${config.color} no-underline ml-0.5`}>
          {config.icon}
          {status.reputation}
        </span>
      </a>

      {showDetail && (
        <span className="absolute left-0 top-full mt-1 z-50 w-64 rounded border border-border bg-card p-3 shadow-lg text-xs space-y-2" style={{ display: 'block' }}>
          <span className="flex items-center gap-2">
            <span className={`flex items-center gap-1 font-label text-[10px] ${config.color}`}>
              {config.icon}
              {status.risk.toUpperCase()}
            </span>
            <span className="text-muted-foreground">Score: {status.reputation}/100</span>
          </span>

          <span className="block text-muted-foreground text-[10px] truncate">{href}</span>
          <span className="block text-[10px] text-muted-foreground">{status.reason}</span>

          {(status.risk === 'dangerous' || status.risk === 'suspicious') && (
            <span className="flex gap-2 pt-1">
              <button
                onClick={proceedAnyway}
                className="text-[10px] px-2 py-1 rounded border border-border text-muted-foreground hover:text-foreground transition-colors"
              >
                Open anyway
              </button>
              <button
                onClick={() => { setShowDetail(false); setBlocked(false); }}
                className="text-[10px] px-2 py-1 rounded bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
              >
                Cancel
              </button>
            </span>
          )}

          {status.risk === 'safe' && (
            <button
              onClick={() => setShowDetail(false)}
              className="text-[10px] text-muted-foreground hover:text-foreground transition-colors"
            >
              Dismiss
            </button>
          )}
        </span>
      )}
    </span>
  );
}
