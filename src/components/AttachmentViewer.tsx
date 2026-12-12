import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { kyberDecrypt, verifyIntegrity } from '@/lib/pqc';
import { FileText, Image, File, Download, Lock, ShieldCheck, ShieldAlert, Loader2, Eye, EyeOff } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface Attachment {
  id: string;
  file_name: string;
  file_size: number;
  file_type: string;
  storage_path: string;
  integrity_hash: string;
  encryption_algorithm: string;
  is_verified: boolean | null;
}

interface AttachmentViewerProps {
  attachments: Attachment[];
  privateKey: string;
}

function getFileIcon(type: string) {
  if (type.startsWith('image/')) return <Image className="h-4 w-4" />;
  if (type === 'application/pdf') return <FileText className="h-4 w-4" />;
  return <File className="h-4 w-4" />;
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function decodeMessageFromImage(imageData: ImageData): string | null {
  const data = imageData.data;
  // Read 32-bit length header from LSBs
  let lengthBits = '';
  let bitIndex = 0;
  for (let i = 0; i < data.length && bitIndex < 32; i++) {
    if (i % 4 === 3) continue; // skip alpha
    lengthBits += (data[i] & 1).toString();
    bitIndex++;
  }
  const msgLength = parseInt(lengthBits, 2);
  if (msgLength <= 0 || msgLength > data.length) return null;

  // Read message bits
  let msgBits = '';
  bitIndex = 0;
  let totalBitsNeeded = 32 + msgLength;
  for (let i = 0; i < data.length && bitIndex < totalBitsNeeded; i++) {
    if (i % 4 === 3) continue;
    if (bitIndex >= 32) {
      msgBits += (data[i] & 1).toString();
    }
    bitIndex++;
  }

  // Convert bits to bytes
  const bytes = [];
  for (let i = 0; i < msgBits.length; i += 8) {
    const byte = msgBits.slice(i, i + 8);
    if (byte.length === 8) bytes.push(parseInt(byte, 2));
  }
  try {
    return new TextDecoder().decode(new Uint8Array(bytes));
  } catch {
    return null;
  }
}

export default function AttachmentViewer({ attachments, privateKey }: AttachmentViewerProps) {
  const [decrypting, setDecrypting] = useState<string | null>(null);
  const [results, setResults] = useState<Record<string, { integrityOk: boolean; url?: string; stegoMessage?: string; error?: string }>>({});

  const isStegoFile = (att: Attachment) => att.file_name.startsWith('stego-');

  const handleDecryptStego = async (att: Attachment) => {
    setDecrypting(att.id);
    try {
      const { data, error } = await supabase.storage
        .from('encrypted-attachments')
        .download(att.storage_path);
      if (error || !data) throw error || new Error('Download failed');

      // Load as image and extract LSB data
      const arrayBuffer = await data.arrayBuffer();
      const blob = new Blob([arrayBuffer], { type: 'image/png' });
      const url = URL.createObjectURL(blob);

      const img = new window.Image();
      img.crossOrigin = 'anonymous';
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to load stego image'));
        img.src = url;
      });

      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

      const extractedEncrypted = decodeMessageFromImage(imageData);
      if (!extractedEncrypted) throw new Error('No hidden message found in image');

      // The extracted text is Kyber-encrypted, decrypt it
      const decryptedMessage = kyberDecrypt(extractedEncrypted, privateKey);
      if (!decryptedMessage) throw new Error('Failed to decrypt hidden message');

      const integrityOk = verifyIntegrity(decryptedMessage, att.integrity_hash);
      setResults(prev => ({ ...prev, [att.id]: { integrityOk, stegoMessage: decryptedMessage } }));
    } catch (err: any) {
      setResults(prev => ({ ...prev, [att.id]: { integrityOk: false, error: err.message } }));
    }
    setDecrypting(null);
  };

  const handleDecryptDownload = async (att: Attachment) => {
    if (isStegoFile(att)) {
      return handleDecryptStego(att);
    }

    setDecrypting(att.id);
    try {
      const { data, error } = await supabase.storage
        .from('encrypted-attachments')
        .download(att.storage_path);
      if (error || !data) throw error || new Error('Download failed');

      const encryptedText = await data.text();
      const decryptedBase64 = kyberDecrypt(encryptedText, privateKey);
      if (!decryptedBase64) throw new Error('Decryption failed');

      const integrityOk = verifyIntegrity(decryptedBase64, att.integrity_hash);

      const binaryStr = atob(decryptedBase64);
      const bytes = new Uint8Array(binaryStr.length);
      for (let i = 0; i < binaryStr.length; i++) {
        bytes[i] = binaryStr.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: att.file_type });
      const url = URL.createObjectURL(blob);

      setResults(prev => ({ ...prev, [att.id]: { integrityOk, url } }));

      const a = document.createElement('a');
      a.href = url;
      a.download = att.file_name;
      a.click();
    } catch (err: any) {
      setResults(prev => ({ ...prev, [att.id]: { integrityOk: false, error: err.message } }));
    }
    setDecrypting(null);
  };

  if (attachments.length === 0) return null;

  return (
    <div className="space-y-2">
      <p className="text-[10px] text-muted-foreground font-label tracking-wider uppercase flex items-center gap-1.5">
        <Lock className="h-3 w-3 text-primary" />
        Encrypted Attachments ({attachments.length})
      </p>
      {attachments.map(att => {
        const result = results[att.id];
        const stego = isStegoFile(att);
        return (
          <div
            key={att.id}
            className="flex flex-col gap-2 rounded border border-border bg-secondary/30 px-3 py-2.5 text-xs"
          >
            <div className="flex items-center gap-3">
              <div className="text-primary/70">{stego ? <EyeOff className="h-4 w-4" /> : getFileIcon(att.file_type)}</div>
              <div className="flex-1 min-w-0">
                <p className="truncate text-foreground">{att.file_name}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[10px] text-muted-foreground">{formatSize(att.file_size)}</span>
                  <Badge variant="outline" className="text-[8px] border-primary/25 text-primary px-1 py-0">
                    <Lock className="h-2 w-2 mr-0.5" />
                    {stego ? 'Steganography' : att.encryption_algorithm}
                  </Badge>
                </div>
                {result?.error && (
                  <p className="text-[9px] text-destructive mt-1">{result.error}</p>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {result && !result.error && (
                  <Badge className={`text-[8px] px-1.5 py-0 ${result.integrityOk ? 'bg-primary/10 text-primary border-primary/30' : 'bg-destructive/10 text-destructive border-destructive/30'}`}>
                    {result.integrityOk ? <ShieldCheck className="h-2.5 w-2.5 mr-0.5" /> : <ShieldAlert className="h-2.5 w-2.5 mr-0.5" />}
                    {result.integrityOk ? 'Intact' : 'Modified'}
                  </Badge>
                )}
                <button
                  onClick={() => handleDecryptDownload(att)}
                  disabled={decrypting === att.id}
                  className="flex items-center gap-1 rounded bg-primary/10 border border-primary/25 px-2 py-1 text-[10px] text-primary hover:bg-primary/20 transition-colors disabled:opacity-50"
                >
                  {decrypting === att.id ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : stego && result?.stegoMessage ? (
                    <><Eye className="h-3 w-3" /> Decoded</>
                  ) : result?.url ? (
                    <><Download className="h-3 w-3" /> Save</>
                  ) : (
                    <><Eye className="h-3 w-3" /> {stego ? 'Extract' : 'Decrypt'}</>
                  )}
                </button>
              </div>
            </div>
            {/* Show decoded stego message */}
            {stego && result?.stegoMessage && (
              <div className="rounded bg-primary/5 border border-primary/20 p-3 text-xs text-foreground">
                <p className="text-[9px] text-primary font-label tracking-wider uppercase mb-1 flex items-center gap-1">
                  <EyeOff className="h-2.5 w-2.5" /> Hidden Message
                </p>
                <p className="whitespace-pre-wrap">{result.stegoMessage}</p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
