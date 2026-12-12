import { supabase } from '@/integrations/supabase/client';

export type SecurityEventType = 
  | 'login' | 'logout' | 'signup'
  | 'key_generation' | 'key_regeneration'
  | 'email_encrypted' | 'email_decrypted' 
  | 'signature_verified' | 'signature_failed'
  | 'integrity_check_passed' | 'integrity_check_failed'
  | 'draft_saved' | 'draft_deleted'
  | 'encryption_failure' | 'suspicious_activity';

export type Severity = 'info' | 'warning' | 'critical';

export async function logSecurityEvent(
  userId: string,
  eventType: SecurityEventType,
  description: string,
  severity: Severity = 'info',
  metadata: Record<string, unknown> = {}
) {
  try {
    await supabase.from('security_events').insert({
      user_id: userId,
      event_type: eventType,
      description,
      severity,
      metadata,
    } as any);
  } catch {
    // Silently fail - don't break app for logging
  }
}
