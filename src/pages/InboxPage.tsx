import { useEffect, useState, useMemo, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { kyberDecrypt, dilithiumVerify, verifyIntegrity } from '@/lib/pqc';
import { logSecurityEvent } from '@/lib/securityEvents';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Inbox, Lock, ShieldCheck, ShieldAlert, Eye, EyeOff, Loader2, Timer, AlertTriangle, Paperclip, Pin } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import WatermarkOverlay from '@/components/WatermarkOverlay';
import SecureLink from '@/components/SecureLink';
import AttachmentViewer from '@/components/AttachmentViewer';

import TrustBadge from '@/components/TrustBadge';
import { useTrustNetwork, computeTrustScore, getTrustLevel } from '@/hooks/useTrustNetwork';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from '@/components/ui/context-menu';

interface Email {
  id: string;
  sender_id: string;
  sender_email: string;
  subject: string;
  encrypted_body: string;
  signature: string;
  integrity_hash: string;
  is_read: boolean;
  created_at: string;
  encryption_algorithm: string;
  signature_algorithm: string;
  expires_at: string | null;
}

const MAX_PINS = 5;

export default function InboxPage() {
  const { user } = useAuth();
  const [emails, setEmails] = useState<Email[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedEmail, setSelectedEmail] = useState<Email | null>(null);
  const [decryptedBody, setDecryptedBody] = useState<string | null>(null);
  const [profile, setProfile] = useState<any>(null);
  const [attachments, setAttachments] = useState<any[]>([]);
  
  const [senderProfiles, setSenderProfiles] = useState<Map<string, any>>(new Map());
  const trust = useTrustNetwork();
  const [pinnedIds, setPinnedIds] = useState<Set<string>>(() => {
    try {
      const stored = localStorage.getItem('pinned-emails');
      return stored ? new Set(JSON.parse(stored)) : new Set();
    } catch { return new Set(); }
  });

  const savePins = useCallback((ids: Set<string>) => {
    setPinnedIds(ids);
    localStorage.setItem('pinned-emails', JSON.stringify([...ids]));
  }, []);

  const togglePin = useCallback((emailId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const next = new Set(pinnedIds);
    if (next.has(emailId)) {
      next.delete(emailId);
    } else {
      if (next.size >= MAX_PINS) {
        toast.error(`Maximum ${MAX_PINS} pinned emails allowed`);
        return;
      }
      next.add(emailId);
    }
    savePins(next);
  }, [pinnedIds, savePins]);


  const sortedEmails = useMemo(() => {
    const pinned = emails.filter(e => pinnedIds.has(e.id));
    const unpinned = emails.filter(e => !pinnedIds.has(e.id));
    return [...pinned, ...unpinned];
  }, [emails, pinnedIds]);

  useEffect(() => {
    if (!user) return;
    Promise.all([
      supabase.from('emails').select('*').eq('receiver_id', user.id).order('created_at', { ascending: false }),
      supabase.from('profiles').select('*').eq('user_id', user.id).single(),
    ]).then(async ([emailsRes, profileRes]) => {
      const emailData = (emailsRes.data || []) as Email[];
      setEmails(emailData);
      if (profileRes.data) setProfile(profileRes.data);

      // Fetch sender profiles for avatars
      const senderIds = [...new Set(emailData.map(e => e.sender_id))];
      if (senderIds.length > 0) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('user_id, display_name, avatar_url, kyber_public_key')
          .in('user_id', senderIds);
        if (profiles) {
          setSenderProfiles(new Map(profiles.map((p: any) => [p.user_id, p])));
        }
      }
      setLoading(false);
    });
  }, [user]);

  const isExpired = (email: Email) => {
    if (!email.expires_at) return false;
    return new Date(email.expires_at) < new Date();
  };

  const handleSelect = async (email: Email) => {
    setSelectedEmail(email);
    setDecryptedBody(null);
    setAttachments([]);
    if (!email.is_read) {
      await supabase.from('emails').update({ is_read: true }).eq('id', email.id);
      setEmails(prev => prev.map(e => e.id === email.id ? { ...e, is_read: true } : e));
    }
    const { data } = await supabase.from('email_attachments').select('*').eq('email_id', email.id) as any;
    if (data) setAttachments(data);
  };

  const handleDecrypt = () => {
    if (!selectedEmail || !profile?.kyber_private_key || !user) return;
    if (isExpired(selectedEmail)) return;
    const decrypted = kyberDecrypt(selectedEmail.encrypted_body, profile.kyber_private_key);
    setDecryptedBody(decrypted);
    logSecurityEvent(user.id, 'email_decrypted', `Decrypted email: ${selectedEmail.subject}`);
    // Record trust interaction
    trust.recordInteraction(selectedEmail.sender_id);

    const verified = dilithiumVerify(decrypted || '', selectedEmail.signature, 'DILI-PUB-demo');
    const integrityOk = verifyIntegrity(decrypted || '', selectedEmail.integrity_hash);
    logSecurityEvent(user.id, verified ? 'signature_verified' : 'signature_failed', `Signature ${verified ? 'verified' : 'FAILED'} for: ${selectedEmail.subject}`, verified ? 'info' : 'critical');
    if (!integrityOk) {
      logSecurityEvent(user.id, 'integrity_check_failed', `Integrity check failed for: ${selectedEmail.subject}`, 'critical');
    }
  };

  const getSignatureStatus = () => {
    if (!selectedEmail || !decryptedBody) return null;
    const verified = dilithiumVerify(decryptedBody, selectedEmail.signature, 'DILI-PUB-demo');
    const integrityOk = verifyIntegrity(decryptedBody, selectedEmail.integrity_hash);
    return { verified, integrityOk };
  };

  const sigStatus = getSignatureStatus();

  const getSenderTrustLevel = (senderId: string) => {
    const contact = trust.getTrustForContact(senderId);
    if (!contact) return 'unverified';
    return getTrustLevel(computeTrustScore(contact));
  };

  const getSenderAvatar = (senderId: string) => {
    const p = senderProfiles.get(senderId);
    if (!p?.avatar_url) return null;
    return supabase.storage.from('avatars').getPublicUrl(p.avatar_url).data.publicUrl;
  };

  const renderSecureBody = (text: string) => {
    const urlRegex = /(https?:\/\/[^\s<>"']+)/g;
    const parts = text.split(urlRegex);
    return parts.map((part, i) => {
      if (urlRegex.test(part)) {
        return <SecureLink key={i} href={part}>{part}</SecureLink>;
      }
      urlRegex.lastIndex = 0;
      return <span key={i}>{part}</span>;
    });
  };

  if (loading) {
    return <div className="flex items-center justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full">
      <div className="lg:col-span-1 space-y-2">
        <h2 className="font-heading text-sm tracking-[0.15em] flex items-center gap-2 mb-4 text-foreground">
          <Inbox className="h-4 w-4 text-primary" />
          Inbox
          <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded bg-primary/20 px-1.5 text-[10px] font-bold text-primary font-label">
            {emails.filter(e => !e.is_read).length} new
          </span>
        </h2>

        {emails.length === 0 ? (
          <p className="text-xs text-muted-foreground py-8 text-center">No messages yet</p>
        ) : (
          sortedEmails.map(email => {
            const expired = isExpired(email);
            const isPinned = pinnedIds.has(email.id);
            const trustLevel = getSenderTrustLevel(email.sender_id);
            const avatarUrl = getSenderAvatar(email.sender_id);
            return (
              <ContextMenu key={email.id}>
                <ContextMenuTrigger asChild>
                  <Card
                    className={`cursor-pointer transition-all border-border hover:border-primary/30 ${
                      selectedEmail?.id === email.id ? 'border-primary/50 bg-primary/5' : ''
                    } ${!email.is_read ? 'border-l-2 border-l-primary' : ''} ${expired ? 'opacity-50' : ''} ${isPinned ? 'bg-accent/5 border-accent/30' : ''}`}
                    onClick={() => handleSelect(email)}
                  >
                    <CardContent className="p-3">
                      <div className="flex items-start gap-2">
                        {/* Sender avatar */}
                        {avatarUrl ? (
                          <img src={avatarUrl} className="h-7 w-7 rounded-full object-cover border border-border shrink-0 mt-0.5" alt="" />
                        ) : (
                          <div className="h-7 w-7 rounded-full bg-primary/20 flex items-center justify-center text-primary text-[10px] font-bold shrink-0 mt-0.5">
                            {email.sender_email.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            {isPinned && <Pin className="h-3 w-3 text-accent shrink-0 fill-accent" />}
                            <p className={`text-xs truncate ${!email.is_read ? 'font-semibold text-foreground' : 'text-muted-foreground'}`}>
                              {email.sender_email}
                            </p>
                            <TrustBadge level={trustLevel} />
                          </div>
                          <p className="text-xs truncate text-foreground mt-0.5">{email.subject}</p>
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <div className="flex items-center gap-1">
                            <button
                              onClick={(e) => togglePin(email.id, e)}
                              className={`p-0.5 rounded transition-colors ${isPinned ? 'text-accent hover:text-accent/70' : 'text-muted-foreground/40 hover:text-muted-foreground'}`}
                              title={isPinned ? 'Unpin email' : 'Pin email'}
                            >
                              <Pin className={`h-3 w-3 ${isPinned ? 'fill-accent' : ''}`} />
                            </button>
                            <span className="text-[10px] text-muted-foreground">
                              {format(new Date(email.created_at), 'MMM d')}
                            </span>
                          </div>
                          <div className="flex gap-1 items-center">
                            {expired && <Timer className="h-3 w-3 text-destructive" />}
                            <span className="inline-flex items-center gap-0.5 rounded bg-primary/15 border border-primary/25 px-1.5 py-0.5 text-[8px] font-label text-primary">
                              <Lock className="h-2.5 w-2.5" />
                              {email.encryption_algorithm === 'CRYSTALS-Kyber-1024' ? 'PQC' : 'ENC'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </ContextMenuTrigger>
                <ContextMenuContent className="w-48 bg-card border-border">
                  <ContextMenuItem
                    className="flex items-center gap-2 text-xs cursor-pointer focus:bg-accent/10 focus:text-accent-foreground"
                    onClick={() => togglePin(email.id)}
                  >
                    <Pin className={`h-3.5 w-3.5 ${isPinned ? 'fill-current' : ''}`} />
                    {isPinned ? 'Unpin Email' : 'Pin Email'}
                  </ContextMenuItem>
                </ContextMenuContent>
              </ContextMenu>
            );
          })
        )}
      </div>

      <div className="lg:col-span-2">
        {selectedEmail ? (
          <Card className="border-glow bg-card/90">
            <CardContent className="p-6 space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-heading text-sm tracking-[0.1em] text-foreground">{selectedEmail.subject}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <p className="text-xs text-muted-foreground">From: {selectedEmail.sender_email}</p>
                    <TrustBadge level={getSenderTrustLevel(selectedEmail.sender_id)} showLabel />
                  </div>
                  <p className="text-[10px] text-muted-foreground">
                    {format(new Date(selectedEmail.created_at), 'PPpp')}
                  </p>
                </div>
                <div className="flex gap-2 flex-wrap justify-end">
                  <Badge variant="outline" className="text-[9px] border-primary/30 text-primary font-label">
                    {selectedEmail.encryption_algorithm}
                  </Badge>
                  {selectedEmail.expires_at && (
                    <Badge variant="outline" className={`text-[9px] font-label ${isExpired(selectedEmail) ? 'border-destructive/30 text-destructive' : 'border-warning/30 text-warning'}`}>
                      <Timer className="h-2.5 w-2.5 mr-1" />
                      {isExpired(selectedEmail) ? 'Expired' : `Expires ${format(new Date(selectedEmail.expires_at), 'MMM d, HH:mm')}`}
                    </Badge>
                  )}
                </div>
              </div>

              {isExpired(selectedEmail) ? (
                <div className="rounded bg-destructive/10 border border-destructive/20 p-4 flex items-center gap-3">
                  <AlertTriangle className="h-5 w-5 text-destructive shrink-0" />
                  <div>
                    <p className="text-xs font-medium text-destructive">Message Self-Destructed</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">This message has expired and can no longer be decrypted.</p>
                  </div>
                </div>
              ) : !decryptedBody ? (
                <div className="space-y-4">
                  <div className="rounded bg-secondary/60 p-4 font-mono text-[10px] text-muted-foreground break-all border border-border">
                    {selectedEmail.encrypted_body.slice(0, 200)}...
                  </div>
                  <button onClick={handleDecrypt} className="btn-gradient h-10 rounded px-6 flex items-center gap-2 text-xs">
                    <Eye className="h-3.5 w-3.5" />
                    <span>Decrypt Message</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div
                    className="relative rounded bg-secondary/60 p-4 text-sm text-foreground whitespace-pre-wrap border border-border overflow-hidden select-none"
                    onCopy={(e) => { e.preventDefault(); toast.error('Copying is disabled for security reasons'); }}
                    onContextMenu={(e) => { e.preventDefault(); toast.error('Right-click is disabled for security reasons'); }}
                    style={{ WebkitUserSelect: 'none', MozUserSelect: 'none', msUserSelect: 'none', userSelect: 'none' } as React.CSSProperties}
                  >
                    <WatermarkOverlay email={user?.email || 'unknown'} />
                    <span className="relative z-0">{renderSecureBody(decryptedBody)}</span>
                  </div>

                  {sigStatus && (
                    <div className="flex flex-wrap gap-2">
                      <Badge className={`text-[9px] ${sigStatus.verified ? 'bg-primary/10 text-primary border-primary/30' : 'bg-destructive/10 text-destructive border-destructive/30'}`}>
                        {sigStatus.verified ? <ShieldCheck className="h-3 w-3 mr-1" /> : <ShieldAlert className="h-3 w-3 mr-1" />}
                        {sigStatus.verified ? 'Signature Verified' : 'Signature Invalid'}
                      </Badge>
                      <Badge className={`text-[9px] ${sigStatus.integrityOk ? 'bg-primary/10 text-primary border-primary/30' : 'bg-destructive/10 text-destructive border-destructive/30'}`}>
                        {sigStatus.integrityOk ? 'Integrity OK' : 'Integrity Failed'}
                      </Badge>
                    </div>
                  )}

                  {attachments.length > 0 && profile?.kyber_private_key && (
                    <AttachmentViewer attachments={attachments} privateKey={profile.kyber_private_key} />
                  )}

                  <button onClick={() => setDecryptedBody(null)} className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors">
                    <EyeOff className="h-3.5 w-3.5" />
                    Re-encrypt view
                  </button>
                </div>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
            <Lock className="h-10 w-10 mb-4 text-primary/20" />
            <p className="text-xs">Select an email to view</p>
          </div>
        )}
      </div>

    </div>
  );
}
