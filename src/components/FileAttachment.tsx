import { useState, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { kyberEncrypt, computeIntegrityHash } from '@/lib/pqc';
import { Paperclip, X, FileText, Image, File, Lock, CheckCircle, Loader2, ShieldCheck } from 'lucide-react';
import { Progress } from '@/components/ui/progress';

export interface AttachmentFile {
  file: File;
  id: string;
  status: 'pending' | 'encrypting' | 'uploading' | 'done' | 'error';
  progress: number;
  storagePath?: string;
  integrityHash?: string;
  encryptedName?: string;
  error?: string;
}

interface FileAttachmentProps {
  attachments: AttachmentFile[];
  setAttachments: React.Dispatch<React.SetStateAction<AttachmentFile[]>>;
  disabled?: boolean;
}

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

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

export async function uploadAttachments(
  attachments: AttachmentFile[],
  userId: string,
  recipientPublicKey: string,
  setAttachments: React.Dispatch<React.SetStateAction<AttachmentFile[]>>,
): Promise<{ fileName: string; fileSize: number; fileType: string; storagePath: string; integrityHash: string }[]> {
  const results: { fileName: string; fileSize: number; fileType: string; storagePath: string; integrityHash: string }[] = [];

  for (const att of attachments) {
    try {
      // Step 1: Encrypt
      setAttachments(prev => prev.map(a => a.id === att.id ? { ...a, status: 'encrypting', progress: 20 } : a));
      
      const arrayBuffer = await att.file.arrayBuffer();
      const uint8 = new Uint8Array(arrayBuffer);
      // Chunked base64 conversion to avoid stack overflow
      let binary = '';
      const chunkSize = 8192;
      for (let i = 0; i < uint8.length; i += chunkSize) {
        binary += String.fromCharCode.apply(null, Array.from(uint8.subarray(i, i + chunkSize)));
      }
      const base64 = btoa(binary);
      const integrityHash = computeIntegrityHash(base64);
      const encrypted = kyberEncrypt(base64, recipientPublicKey);

      setAttachments(prev => prev.map(a => a.id === att.id ? { ...a, progress: 50 } : a));

      // Step 2: Upload
      setAttachments(prev => prev.map(a => a.id === att.id ? { ...a, status: 'uploading', progress: 60 } : a));
      
      const storagePath = `${userId}/${Date.now()}-${att.file.name}.enc`;
      const blob = new Blob([encrypted], { type: 'application/octet-stream' });

      const { error } = await supabase.storage
        .from('encrypted-attachments')
        .upload(storagePath, blob);

      if (error) throw error;

      setAttachments(prev => prev.map(a => a.id === att.id ? { ...a, status: 'done', progress: 100, storagePath, integrityHash } : a));

      results.push({
        fileName: att.file.name,
        fileSize: att.file.size,
        fileType: att.file.type,
        storagePath,
        integrityHash,
      });
    } catch (err: any) {
      setAttachments(prev => prev.map(a => a.id === att.id ? { ...a, status: 'error', error: err.message } : a));
    }
  }

  return results;
}

export default function FileAttachment({ attachments, setAttachments, disabled }: FileAttachmentProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const valid = files.filter(f => f.size <= MAX_FILE_SIZE);

    const newAttachments: AttachmentFile[] = valid.map(f => ({
      file: f,
      id: crypto.randomUUID(),
      status: 'pending',
      progress: 0,
    }));

    setAttachments(prev => [...prev, ...newAttachments]);
    if (inputRef.current) inputRef.current.value = '';
  };

  const removeAttachment = (id: string) => {
    setAttachments(prev => prev.filter(a => a.id !== id));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={disabled}
          className="flex items-center gap-2 text-xs text-muted-foreground hover:text-primary transition-colors disabled:opacity-50"
        >
          <Paperclip className="h-3.5 w-3.5" />
          Attach Files
        </button>
        <span className="text-[10px] text-muted-foreground/50">All file types · Max 10MB</span>
      </div>

      <input
        ref={inputRef}
        type="file"
        multiple
        accept="*/*"
        onChange={handleFiles}
        className="hidden"
      />

      {attachments.length > 0 && (
        <div className="space-y-2">
          {attachments.map(att => (
            <div
              key={att.id}
              className="flex items-center gap-3 rounded border border-border bg-secondary/40 px-3 py-2 text-xs"
            >
              <div className="text-primary/70">{getFileIcon(att.file.type)}</div>
              <div className="flex-1 min-w-0">
                <p className="truncate text-foreground">{att.file.name}</p>
                <p className="text-[10px] text-muted-foreground">{formatSize(att.file.size)}</p>
                {(att.status === 'encrypting' || att.status === 'uploading') && (
                  <div className="mt-1.5">
                    <Progress value={att.progress} className="h-1" />
                    <p className="text-[9px] text-primary mt-0.5 flex items-center gap-1">
                      {att.status === 'encrypting' ? (
                        <><Lock className="h-2.5 w-2.5" /> Encrypting...</>
                      ) : (
                        <><Loader2 className="h-2.5 w-2.5 animate-spin" /> Uploading...</>
                      )}
                    </p>
                  </div>
                )}
                {att.status === 'done' && (
                  <p className="text-[9px] text-primary mt-0.5 flex items-center gap-1">
                    <ShieldCheck className="h-2.5 w-2.5" /> Encrypted & uploaded
                  </p>
                )}
                {att.status === 'error' && (
                  <p className="text-[9px] text-destructive mt-0.5">{att.error}</p>
                )}
              </div>
              <div className="flex items-center gap-2">
                {att.status === 'done' && <CheckCircle className="h-3.5 w-3.5 text-primary" />}
                {att.status === 'pending' && (
                  <button type="button" onClick={() => removeAttachment(att.id)} className="text-muted-foreground hover:text-destructive transition-colors">
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
