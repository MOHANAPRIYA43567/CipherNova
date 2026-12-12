import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export interface TrustContact {
  id: string;
  contact_id: string;
  trust_level: string;
  verified_key: boolean;
  manually_verified: boolean;
  interaction_count: number;
  last_interaction_at: string | null;
  // joined from profiles
  display_name: string | null;
  email: string | null;
  avatar_url: string | null;
  kyber_public_key: string | null;
}

export function computeTrustScore(contact: {
  verified_key: boolean;
  manually_verified: boolean;
  interaction_count: number;
}): number {
  let score = 0;
  if (contact.verified_key) score += 40;
  if (contact.manually_verified) score += 30;
  score += Math.min(contact.interaction_count * 3, 30);
  return Math.min(score, 100);
}

export function getTrustLevel(score: number): 'quantum-trusted' | 'partially-trusted' | 'unverified' {
  if (score >= 70) return 'quantum-trusted';
  if (score >= 30) return 'partially-trusted';
  return 'unverified';
}

export function getTrustBadge(level: string) {
  switch (level) {
    case 'quantum-trusted':
      return { label: 'Quantum Trusted', color: 'text-primary', bg: 'bg-primary/10 border-primary/30' };
    case 'partially-trusted':
      return { label: 'Partially Trusted', color: 'text-warning', bg: 'bg-warning/10 border-warning/30' };
    default:
      return { label: 'Unverified', color: 'text-destructive', bg: 'bg-destructive/10 border-destructive/30' };
  }
}

export function useTrustNetwork() {
  const { user } = useAuth();
  const [contacts, setContacts] = useState<TrustContact[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchContacts = useCallback(async () => {
    if (!user) return;
    setLoading(true);

    const { data: trustData } = await supabase
      .from('trust_network')
      .select('*')
      .eq('user_id', user.id) as any;

    if (!trustData || trustData.length === 0) {
      setContacts([]);
      setLoading(false);
      return;
    }

    const contactIds = trustData.map((t: any) => t.contact_id);
    const { data: profiles } = await supabase
      .from('profiles')
      .select('user_id, display_name, email, avatar_url, kyber_public_key')
      .in('user_id', contactIds);

    const profileMap = new Map((profiles || []).map((p: any) => [p.user_id, p]));

    const merged: TrustContact[] = trustData.map((t: any) => {
      const p = profileMap.get(t.contact_id) || {};
      const score = computeTrustScore(t);
      return {
        ...t,
        trust_level: getTrustLevel(score),
        display_name: (p as any).display_name || null,
        email: (p as any).email || null,
        avatar_url: (p as any).avatar_url || null,
        kyber_public_key: (p as any).kyber_public_key || null,
      };
    });

    setContacts(merged);
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchContacts(); }, [fetchContacts]);

  const verifyContact = useCallback(async (contactId: string) => {
    if (!user) return;
    // Check if already in network
    const existing = contacts.find(c => c.contact_id === contactId);
    if (existing) {
      await supabase.from('trust_network').update({
        manually_verified: true,
        updated_at: new Date().toISOString(),
      } as any).eq('user_id', user.id).eq('contact_id', contactId);
    } else {
      await supabase.from('trust_network').insert({
        user_id: user.id,
        contact_id: contactId,
        manually_verified: true,
        verified_key: true,
      } as any);
    }
    await fetchContacts();
  }, [user, contacts, fetchContacts]);

  const removeContact = useCallback(async (contactId: string) => {
    if (!user) return;
    await supabase.from('trust_network').delete().eq('user_id', user.id).eq('contact_id', contactId);
    await fetchContacts();
  }, [user, fetchContacts]);

  // Auto-update trust when sending/receiving
  const recordInteraction = useCallback(async (contactId: string) => {
    if (!user) return;
    const existing = contacts.find(c => c.contact_id === contactId);
    if (existing) {
      await supabase.from('trust_network').update({
        interaction_count: existing.interaction_count + 1,
        last_interaction_at: new Date().toISOString(),
        verified_key: true,
        updated_at: new Date().toISOString(),
      } as any).eq('user_id', user.id).eq('contact_id', contactId);
    } else {
      await supabase.from('trust_network').insert({
        user_id: user.id,
        contact_id: contactId,
        verified_key: true,
        interaction_count: 1,
        last_interaction_at: new Date().toISOString(),
      } as any);
    }
  }, [user, contacts]);

  const getTrustForContact = useCallback((contactId: string) => {
    return contacts.find(c => c.contact_id === contactId) || null;
  }, [contacts]);

  const overallScore = contacts.length > 0
    ? Math.round(contacts.reduce((sum, c) => sum + computeTrustScore(c), 0) / contacts.length)
    : 0;

  return {
    contacts,
    loading,
    verifyContact,
    removeContact,
    recordInteraction,
    getTrustForContact,
    overallScore,
    refresh: fetchContacts,
  };
}
