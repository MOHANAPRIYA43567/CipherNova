import { useState, useRef } from 'react';
import { Eye, EyeOff, Lock, Image, Upload, Loader2, CheckCircle, AlertTriangle } from 'lucide-react';
import { kyberEncrypt, computeIntegrityHash } from '@/lib/pqc';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

interface SteganographyAttachmentProps {
  disabled?: boolean;
  recipientPublicKey: string | null;
  onStegoReady: (data: { carrierImage: File; hiddenMessage: string; encodedBlob: Blob; integrityHash: string }) => void;
}

// Simple LSB steganography: encode message bits into least significant bits of image pixels
function encodeMessageInImage(imageData: ImageData, message: string): ImageData {
  const encrypted = message;
  const binaryMsg = Array.from(new TextEncoder().encode(encrypted))
    .map(b => b.toString(2).padStart(8, '0'))
    .join('');
  
  // Prepend 32-bit length header
  const lengthBits = binaryMsg.length.toString(2).padStart(32, '0');
  const fullBits = lengthBits + binaryMsg;
  
  const data = new Uint8ClampedArray(imageData.data);
  
  if (fullBits.length > data.length * 0.75) {
    throw new Error('Message too large for this carrier image');
  }
  
  let bitIndex = 0;
  for (let i = 0; i < data.length && bitIndex < fullBits.length; i++) {
    // Skip alpha channel (every 4th byte)
    if (i % 4 === 3) continue;
    data[i] = (data[i] & 0xFE) | parseInt(fullBits[bitIndex], 2);
    bitIndex++;
  }
  
  return new ImageData(data, imageData.width, imageData.height);
}

export default function SteganographyAttachment({ disabled, recipientPublicKey, onStegoReady }: SteganographyAttachmentProps) {
  const [carrierImage, setCarrierImage] = useState<File | null>(null);
  const [carrierPreview, setCarrierPreview] = useState<string>('');
  const [hiddenMessage, setHiddenMessage] = useState('');
  const [encoding, setEncoding] = useState(false);
  const [encoded, setEncoded] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    setCarrierImage(file);
    setCarrierPreview(URL.createObjectURL(file));
    setEncoded(false);
    setError('');
  };

  const handleEncode = async () => {
    if (!carrierImage || !hiddenMessage || !recipientPublicKey) return;
    setEncoding(true);
    setError('');

    try {
      // Encrypt the hidden message first
      const encryptedMessage = kyberEncrypt(hiddenMessage, recipientPublicKey);
      const integrityHash = computeIntegrityHash(hiddenMessage);

      // Load image into canvas
      const img = new window.Image();
      img.crossOrigin = 'anonymous';
      
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to load image'));
        img.src = URL.createObjectURL(carrierImage);
      });

      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0);

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const encodedData = encodeMessageInImage(imageData, encryptedMessage);
      ctx.putImageData(encodedData, 0, 0);

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(b => b ? resolve(b) : reject(new Error('Failed to encode')), 'image/png');
      });

      onStegoReady({
        carrierImage,
        hiddenMessage,
        encodedBlob: blob,
        integrityHash,
      });

      setEncoded(true);
    } catch (err: any) {
      setError(err.message);
    }

    setEncoding(false);
  };

  return (
    <div className="space-y-3 rounded border border-border bg-secondary/30 p-4">
      <div className="flex items-center gap-2 text-xs font-label text-primary">
        <EyeOff className="h-3.5 w-3.5" />
        <span>Steganography</span>
        <span className="text-[9px] text-muted-foreground ml-1 font-normal normal-case tracking-normal">Hide encrypted message inside an image</span>
      </div>

      {/* Carrier image selection */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={disabled || encoding}
          className="flex items-center gap-2 text-xs text-muted-foreground hover:text-primary transition-colors disabled:opacity-50 border border-dashed border-border rounded px-3 py-2"
        >
          <Image className="h-3.5 w-3.5" />
          {carrierImage ? 'Change carrier image' : 'Select carrier image'}
        </button>
        {carrierImage && (
          <span className="text-[10px] text-muted-foreground truncate max-w-[200px]">{carrierImage.name}</span>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={handleImageSelect}
        className="hidden"
      />

      {carrierPreview && (
        <div className="relative">
          <img
            src={carrierPreview}
            alt="Carrier"
            className="h-24 rounded border border-border object-cover"
          />
          {encoded && (
            <div className="absolute inset-0 flex items-center justify-center bg-background/60 rounded">
              <div className="flex items-center gap-1.5 text-[10px] text-primary font-label">
                <Lock className="h-3 w-3" />
                Message Embedded
              </div>
            </div>
          )}
        </div>
      )}

      {/* Hidden message input */}
      {carrierImage && (
        <div>
          <label className="text-[10px] text-muted-foreground mb-1 block">Hidden message to embed:</label>
          <Textarea
            value={hiddenMessage}
            onChange={(e) => { setHiddenMessage(e.target.value); setEncoded(false); }}
            placeholder="Type your secret hidden message..."
            rows={3}
            disabled={disabled || encoding}
            className="bg-secondary/60 border-border text-xs placeholder:text-muted-foreground/40"
          />
        </div>
      )}

      {error && (
        <p className="text-[10px] text-destructive flex items-center gap-1">
          <AlertTriangle className="h-3 w-3" /> {error}
        </p>
      )}

      {carrierImage && hiddenMessage && !encoded && (
        <button
          type="button"
          onClick={handleEncode}
          disabled={disabled || encoding || !recipientPublicKey}
          className="flex items-center gap-2 text-xs btn-gradient rounded px-4 py-2 disabled:opacity-50"
        >
          {encoding ? (
            <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Encoding...</>
          ) : (
            <><EyeOff className="h-3.5 w-3.5" /> Encrypt & Embed</>
          )}
        </button>
      )}

      {encoded && (
        <p className="text-[10px] text-primary flex items-center gap-1">
          <CheckCircle className="h-3 w-3" /> Steganographic message ready — will be sent with your email
        </p>
      )}

      {!recipientPublicKey && carrierImage && (
        <p className="text-[10px] text-warning flex items-center gap-1">
          <AlertTriangle className="h-3 w-3" /> Select a recipient with PQC keys first
        </p>
      )}
    </div>
  );
}
