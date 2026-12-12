import { useState, useEffect } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { ShieldCheck, Loader2 } from 'lucide-react';

interface SecureDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => Promise<void>;
  emailSubject: string;
}

const WIPE_STEPS = [
  'Deleting Message…',
  'Erasing Encrypted Data…',
  'Secure Wipe Complete',
];

export default function SecureDeleteDialog({ open, onOpenChange, onConfirm, emailSubject }: SecureDeleteDialogProps) {
  const [wiping, setWiping] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (!wiping) {
      setStepIndex(0);
      return;
    }
    if (stepIndex < WIPE_STEPS.length - 1) {
      const timer = setTimeout(() => setStepIndex(i => i + 1), 900);
      return () => clearTimeout(timer);
    }
    // Final step — close after a short pause
    const timer = setTimeout(() => {
      setWiping(false);
      onOpenChange(false);
    }, 700);
    return () => clearTimeout(timer);
  }, [wiping, stepIndex, onOpenChange]);

  const handleConfirm = async () => {
    setWiping(true);
    await onConfirm();
  };

  return (
    <AlertDialog open={open} onOpenChange={wiping ? undefined : onOpenChange}>
      <AlertDialogContent className="border-border bg-card">
        {wiping ? (
          <div className="flex flex-col items-center justify-center py-8 gap-4 animate-fade-in">
            {stepIndex < WIPE_STEPS.length - 1 ? (
              <Loader2 className="h-8 w-8 animate-spin text-destructive" />
            ) : (
              <ShieldCheck className="h-8 w-8 text-primary animate-scale-in" />
            )}
            <p className="text-sm font-mono text-foreground tracking-wider animate-fade-in" key={stepIndex}>
              {WIPE_STEPS[stepIndex]}
            </p>
            <div className="w-48 h-1 rounded-full bg-secondary overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-700 ease-out rounded-full"
                style={{ width: `${((stepIndex + 1) / WIPE_STEPS.length) * 100}%` }}
              />
            </div>
          </div>
        ) : (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle className="text-foreground">Permanently Delete Email?</AlertDialogTitle>
              <AlertDialogDescription className="text-muted-foreground">
                This will securely erase <span className="font-medium text-foreground">"{emailSubject}"</span> and all associated encrypted data. This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="border-border text-muted-foreground hover:text-foreground">Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleConfirm}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Delete Permanently
              </AlertDialogAction>
            </AlertDialogFooter>
          </>
        )}
      </AlertDialogContent>
    </AlertDialog>
  );
}
