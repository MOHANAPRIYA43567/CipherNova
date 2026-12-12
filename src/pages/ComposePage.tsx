import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { kyberEncrypt, dilithiumSign, computeIntegrityHash } from '@/lib/pqc';
import { logSecurityEvent } from '@/lib/securityEvents';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Send, Lock, KeyRound, Loader2, CheckCircle, ShieldCheck, Timer, AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import FileAttachment, { AttachmentFile, uploadAttachments } from '@/components/FileAttachment';
import RecipientSearch from '@/components/RecipientSearch';
import SteganographyAttachment from '@/components/SteganographyAttachment';
import SentAnimation from '@/components/SentAnimation';
import TrustBadge from '@/components/TrustBadge';
import { useTrustNetwork, computeTrustScore, getTrustLevel } from '@/hooks/useTrustNetwork';

interface Recipient {
  user_id: string;
  email: string;
  display_name: string | null;
  kyber_public_key: string | null;
  avatar_url: string | null;
}

export default function ComposePage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [selectedRecipient, setSelectedRecipient] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [expiresIn, setExpiresIn] = useState('');
  const [attachments, setAttachments] = useState<AttachmentFile[]>([]);
  const [sending, setSending] = useState(false);
  const [step, setStep] = useState<'compose' | 'encrypting' | 'signing' | 'sending' | 'done'>('compose');
  const [showSentAnimation, setShowSentAnimation] = useState(false);
  const [stegoData, setStegoData] = useState<{ carrierImage: File; hiddenMessage: string; encodedBlob: Blob; integrityHash: string } | null>(null);
  const trust = useTrustNetwork();

  useEffect(() => {
    if (!user) return;
    supabase
      .from('profiles')
      .select('user_id, email, display_name, kyber_public_key')
      .neq('user_id', user.id)
      .then(({ data }) => {
        if (data) setRecipients(data.map((d: any) => ({ ...d, avatar_url: d.avatar_url || null })) as Recipient[]);
      });
  }, [user]);

  const selectedRecipientObj = recipients.find(r => r.user_id === selectedRecipient);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedRecipient) return;
    setSending(true);

    try {
      const receiver = selectedRecipientObj;
      if (!receiver || !receiver.kyber_public_key) {
        toast({ title: 'Recipient error', description: 'Recipient has no PQC keys.', variant: 'destructive' });
        setSending(false);
        return;
      }

      const { data: senderProfile } = await supabase
        .from('profiles')
        .select('dilithium_private_key, email')
        .eq('user_id', user.id)
        .single();

      if (!senderProfile?.dilithium_private_key) {
        toast({ title: 'Keys not ready', description: 'Please generate your keys first.', variant: 'destructive' });
        logSecurityEvent(user.id, 'encryption_failure', 'Send failed: keys not generated', 'warning');
        setSending(false);
        return;
      }

      setStep('encrypting');
      await new Promise(r => setTimeout(r, 800));
      const encryptedBody = kyberEncrypt(message, receiver.kyber_public_key);

      setStep('signing');
      await new Promise(r => setTimeout(r, 600));
      const signature = dilithiumSign(message, senderProfile.dilithium_private_key);
      const integrityHash = computeIntegrityHash(message);

      setStep('sending');
      await new Promise(r => setTimeout(r, 400));

      let expiresAt: string | null = null;
      if (expiresIn) {
        const mins = parseInt(expiresIn);
        if (mins > 0) expiresAt = new Date(Date.now() + mins * 60000).toISOString();
      }

      const insertData: any = {
        sender_id: user.id,
        receiver_id: receiver.user_id,
        sender_email: senderProfile.email || user.email || '',
        receiver_email: receiver.email || '',
        subject,
        encrypted_body: encryptedBody,
        signature,
        integrity_hash: integrityHash,
      };
      if (expiresAt) insertData.expires_at = expiresAt;

      let attachmentResults: { fileName: string; fileSize: number; fileType: string; storagePath: string; integrityHash: string }[] = [];
      if (attachments.length > 0) {
        attachmentResults = await uploadAttachments(attachments, user.id, receiver.kyber_public_key, setAttachments);
      }

      // Upload steganography image if present
      if (stegoData) {
        const stegoPath = `${user.id}/${Date.now()}-stego.png`;
        await supabase.storage.from('encrypted-attachments').upload(stegoPath, stegoData.encodedBlob);
        attachmentResults.push({
          fileName: `stego-${stegoData.carrierImage.name}`,
          fileSize: stegoData.encodedBlob.size,
          fileType: 'image/png',
          storagePath: stegoPath,
          integrityHash: stegoData.integrityHash,
        });
      }

      const { data: emailData, error } = await supabase.from('emails').insert(insertData).select('id').single();
      if (error) throw error;

      if (attachmentResults.length > 0 && emailData) {
        const attachmentRows = attachmentResults.map(a => ({
          email_id: emailData.id,
          sender_id: user.id,
          file_name: a.fileName,
          file_size: a.fileSize,
          file_type: a.fileType,
          storage_path: a.storagePath,
          integrity_hash: a.integrityHash,
        }));
        await supabase.from('email_attachments').insert(attachmentRows as any);
      }

      setStep('done');
      setShowSentAnimation(true);
      trust.recordInteraction(receiver.user_id);
      logSecurityEvent(user.id, 'email_encrypted', `Encrypted email sent to ${receiver.email}${expiresAt ? ' (self-destructing)' : ''}${stegoData ? ' (steganography)' : ''}`);

    } catch (err: any) {
      toast({ title: 'Failed to send', description: err.message, variant: 'destructive' });
      logSecurityEvent(user.id, 'encryption_failure', `Send failed: ${err.message}`, 'critical');
      setStep('compose');
    }

    setSending(false);
  };

  const handleSentAnimationComplete = useCallback(() => {
    setShowSentAnimation(false);
    setSelectedRecipient('');
    setSubject('');
    setMessage('');
    setExpiresIn('');
    setAttachments([]);
    setStegoData(null);
    setStep('compose');
    toast({ title: 'Message sent!', description: 'Quantum-safe encrypted and signed.' });
  }, [toast]);

  return (
    <div className="max-w-2xl mx-auto">
      <SentAnimation show={showSentAnimation} onComplete={handleSentAnimationComplete} />

      <h2 className="font-heading text-base tracking-[0.15em] mb-6 text-foreground">
        Compose Secure Message
      </h2>

      <div className="mb-6 flex items-center gap-3 rounded bg-secondary/50 border border-border px-4 py-3 text-xs">
        <ShieldCheck className="h-4 w-4 text-primary shrink-0" />
        <p className="text-muted-foreground">
          Encrypts with recipient's <span className="text-primary font-bold">Kyber-1024</span> public key · Signs with your <span className="text-primary font-bold">Dilithium3</span> private key
        </p>
      </div>

      {step !== 'compose' && (
        <div className="mb-6 flex items-center gap-4 rounded border border-primary/20 bg-primary/5 px-4 py-3 text-xs">
          <PipelineStep label="Encrypt" active={step === 'encrypting'} done={['signing', 'sending', 'done'].includes(step)} icon={<Lock className="h-3.5 w-3.5" />} />
          <div className="h-px flex-1 bg-border" />
          <PipelineStep label="Sign" active={step === 'signing'} done={['sending', 'done'].includes(step)} icon={<KeyRound className="h-3.5 w-3.5" />} />
          <div className="h-px flex-1 bg-border" />
          <PipelineStep label="Send" active={step === 'sending'} done={step === 'done'} icon={<Send className="h-3.5 w-3.5" />} />
        </div>
      )}

      <Card className="border-glow bg-card/90">
        <CardContent className="p-6">
          <form onSubmit={handleSend} className="space-y-5">
            <div>
              <label className="font-label text-muted-foreground mb-2 block">Recipient</label>
              <RecipientSearch
                value={selectedRecipient}
                onChange={(id) => { setSelectedRecipient(id); }}
                recipients={recipients}
                disabled={step !== 'compose'}
              />
              {/* Trust warning */}
              {selectedRecipient && (() => {
                const contact = trust.getTrustForContact(selectedRecipient);
                const level = contact ? getTrustLevel(computeTrustScore(contact)) : 'unverified';
                if (level === 'unverified') {
                  return (
                    <div className="flex items-center gap-2 mt-2 rounded bg-destructive/10 border border-destructive/20 px-3 py-2 text-[10px] text-destructive">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      <span>Recipient is not in your Trust Network. Key verification recommended.</span>
                      <button
                        type="button"
                        onClick={() => trust.verifyContact(selectedRecipient)}
                        className="ml-auto shrink-0 rounded border border-destructive/30 px-2 py-0.5 text-[9px] hover:bg-destructive/20 transition-colors"
                      >
                        Verify Now
                      </button>
                    </div>
                  );
                }
                return (
                  <div className="flex items-center gap-2 mt-2">
                    <TrustBadge level={level} showLabel />
                  </div>
                );
              })()}
            </div>
            <div>
              <label className="font-label text-muted-foreground mb-2 block">Subject</label>
              <Input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Subject..."
                required
                disabled={step !== 'compose'}
                className="bg-secondary/60 border-border h-12 placeholder:text-muted-foreground/40"
              />
            </div>
            <div>
              <label className="font-label text-muted-foreground mb-2 block">Message</label>
              <Textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Your secure message..."
                required
                rows={8}
                disabled={step !== 'compose'}
                className="bg-secondary/60 border-border placeholder:text-muted-foreground/40"
              />
            </div>

            <FileAttachment
              attachments={attachments}
              setAttachments={setAttachments}
              disabled={step !== 'compose'}
            />

            {/* Steganography */}
            <SteganographyAttachment
              disabled={step !== 'compose'}
              recipientPublicKey={selectedRecipientObj?.kyber_public_key || null}
              onStegoReady={setStegoData}
            />

            {/* Self-destruct timer */}
            <div>
              <label className="font-label text-muted-foreground mb-2 block flex items-center gap-2">
                <Timer className="h-3.5 w-3.5 text-warning" />
                Self-Destruct (optional)
              </label>
              <select
                value={expiresIn}
                onChange={(e) => setExpiresIn(e.target.value)}
                disabled={step !== 'compose'}
                className="w-full h-10 rounded bg-secondary/60 border border-border px-3 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary appearance-none"
              >
                <option value="">No expiration</option>
                <option value="5">5 minutes</option>
                <option value="15">15 minutes</option>
                <option value="30">30 minutes</option>
                <option value="60">1 hour</option>
                <option value="1440">24 hours</option>
                <option value="10080">7 days</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={sending || step === 'done'}
              className="btn-gradient h-12 rounded px-8 flex items-center gap-3 text-sm disabled:opacity-50"
            >
              {step === 'done' ? (
                <><CheckCircle className="h-4 w-4" /><span>Sent Securely</span></>
              ) : sending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <><Send className="h-4 w-4" /><span>Encrypt & Send</span></>
              )}
            </button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

function PipelineStep({ label, active, done, icon }: { label: string; active: boolean; done: boolean; icon: React.ReactNode }) {
  return (
    <div className={`flex items-center gap-1.5 transition-colors font-label ${done ? 'text-primary' : active ? 'text-accent animate-pulse' : 'text-muted-foreground'}`}>
      {done ? <CheckCircle className="h-3.5 w-3.5" /> : icon}
      <span>{label}</span>
    </div>
  );
}
