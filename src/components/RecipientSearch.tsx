import { useState, useRef, useEffect } from 'react';
import { Search, ShieldCheck, ShieldAlert, User } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface Recipient {
  user_id: string;
  email: string;
  display_name: string | null;
  kyber_public_key: string | null;
  avatar_url: string | null;
}

interface RecipientSearchProps {
  value: string;
  onChange: (userId: string) => void;
  recipients: Recipient[];
  disabled?: boolean;
}

export default function RecipientSearch({ value, onChange, recipients, disabled }: RecipientSearchProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [selectedDisplay, setSelectedDisplay] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const filtered = query.length > 0
    ? recipients.filter(r =>
        (r.display_name?.toLowerCase().includes(query.toLowerCase())) ||
        r.email.toLowerCase().includes(query.toLowerCase())
      )
    : [];

  useEffect(() => {
    if (value) {
      const r = recipients.find(r => r.user_id === value);
      if (r) setSelectedDisplay(r.display_name || r.email);
    } else {
      setSelectedDisplay('');
      setQuery('');
    }
  }, [value, recipients]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getAvatarUrl = (r: Recipient) => {
    if (!r.avatar_url) return null;
    const { data } = supabase.storage.from('avatars').getPublicUrl(r.avatar_url);
    return data.publicUrl;
  };

  const handleSelect = (r: Recipient) => {
    onChange(r.user_id);
    setSelectedDisplay(r.display_name || r.email);
    setQuery('');
    setOpen(false);
  };

  const handleClear = () => {
    onChange('');
    setSelectedDisplay('');
    setQuery('');
    inputRef.current?.focus();
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        {value && selectedDisplay ? (
          <div
            className="w-full h-12 rounded bg-secondary/60 border border-border px-10 flex items-center text-sm text-foreground cursor-pointer"
            onClick={disabled ? undefined : handleClear}
          >
            <span className="flex items-center gap-2">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" />
              {selectedDisplay}
            </span>
          </div>
        ) : (
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onFocus={() => query.length > 0 && setOpen(true)}
            placeholder="Search recipient by name or email..."
            disabled={disabled}
            className="w-full h-12 rounded bg-secondary/60 border border-border pl-10 pr-3 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary placeholder:text-muted-foreground/40"
          />
        )}
      </div>

      {open && filtered.length > 0 && (
        <div className="absolute z-50 mt-1 w-full rounded border border-border bg-card shadow-lg shadow-black/30 max-h-60 overflow-y-auto">
          {filtered.map((r) => {
            const avatarUrl = getAvatarUrl(r);
            return (
              <button
                key={r.user_id}
                type="button"
                onClick={() => handleSelect(r)}
                className="w-full flex items-center gap-3 px-4 py-3 hover:bg-secondary/60 transition-colors text-left border-b border-border/50 last:border-0"
              >
                {avatarUrl ? (
                  <img src={avatarUrl} alt="" className="h-8 w-8 rounded-full object-cover border border-border" />
                ) : (
                  <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center text-primary text-xs font-bold">
                    {(r.display_name || r.email).charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-foreground truncate">{r.display_name || r.email}</p>
                  <p className="text-[10px] text-muted-foreground truncate">{r.email}</p>
                </div>
                {r.kyber_public_key ? (
                  <ShieldCheck className="h-4 w-4 text-primary shrink-0" />
                ) : (
                  <ShieldAlert className="h-4 w-4 text-warning shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      )}

      {open && query.length > 0 && filtered.length === 0 && (
        <div className="absolute z-50 mt-1 w-full rounded border border-border bg-card px-4 py-3 text-xs text-muted-foreground">
          No recipients found for "{query}"
        </div>
      )}
    </div>
  );
}
