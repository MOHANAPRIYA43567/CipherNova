import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Save, Loader2, User, Shield, Calendar, Mail, Pencil, KeyRound, Eye, EyeOff } from 'lucide-react';
import { format } from 'date-fns';

export default function ProfilePage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [displayName, setDisplayName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [createdAt, setCreatedAt] = useState<string>('');
  const fileRef = useRef<HTMLInputElement>(null);

  // Password change
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    if (!user) return;
    if (user.created_at) setCreatedAt(user.created_at);

    supabase
      .from('profiles')
      .select('display_name, avatar_url')
      .eq('user_id', user.id)
      .single()
      .then(({ data }) => {
        if (data) {
          setDisplayName(data.display_name || '');
          if (data.avatar_url) {
            setAvatarUrl(data.avatar_url);
            const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(data.avatar_url);
            setAvatarPreview(urlData.publicUrl);
          }
        }
      });
  }, [user]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    if (file.size > 2 * 1024 * 1024) {
      toast({ title: 'File too large', description: 'Max 2MB', variant: 'destructive' });
      return;
    }

    setUploading(true);
    try {
      const path = `${user.id}/avatar-${Date.now()}.${file.name.split('.').pop()}`;
      const { error } = await supabase.storage.from('avatars').upload(path, file, { upsert: true });
      if (error) throw error;

      await supabase.from('profiles').update({ avatar_url: path } as any).eq('user_id', user.id);
      setAvatarUrl(path);
      const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(path);
      setAvatarPreview(urlData.publicUrl);
      toast({ title: 'Avatar updated!' });
    } catch (err: any) {
      toast({ title: 'Upload failed', description: err.message, variant: 'destructive' });
    }
    setUploading(false);
  };

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ display_name: displayName } as any)
        .eq('user_id', user.id);
      if (error) throw error;
      toast({ title: 'Profile saved!' });
    } catch (err: any) {
      toast({ title: 'Save failed', description: err.message, variant: 'destructive' });
    }
    setSaving(false);
  };

  const handleChangePassword = async () => {
    if (!newPassword || newPassword.length < 6) {
      toast({ title: 'Password too short', description: 'Minimum 6 characters', variant: 'destructive' });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({ title: 'Passwords do not match', variant: 'destructive' });
      return;
    }
    setChangingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      toast({ title: 'Password updated successfully!' });
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      toast({ title: 'Failed to change password', description: err.message, variant: 'destructive' });
    }
    setChangingPassword(false);
  };

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <h2 className="font-heading text-base tracking-[0.15em] mb-6 text-foreground flex items-center gap-2">
        <Shield className="h-4 w-4 text-primary" />
        Profile
      </h2>

      <Card className="border-glow bg-card/90 overflow-hidden">
        {/* Header Banner */}
        <div className="h-20 bg-gradient-to-r from-primary/20 via-primary/10 to-transparent relative">
          <div className="absolute -bottom-12 left-6">
            <div className="relative group">
              {avatarPreview ? (
                <img
                  src={avatarPreview}
                  alt="Avatar"
                  className="h-24 w-24 rounded-full object-cover border-4 border-card"
                  style={{ boxShadow: '0 0 20px hsl(170 100% 42% / 0.2)' }}
                />
              ) : (
                <div className="h-24 w-24 rounded-full bg-secondary flex items-center justify-center border-4 border-card">
                  <User className="h-10 w-10 text-muted-foreground" />
                </div>
              )}
              <button
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="absolute bottom-0 right-0 h-8 w-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-lg hover:bg-primary/90 transition-colors"
              >
                {uploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Pencil className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>
        </div>

        <CardContent className="pt-16 pb-6 px-6 space-y-5">
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleAvatarUpload}
            className="hidden"
          />

          <div>
            <label className="text-[10px] font-heading tracking-wider text-muted-foreground mb-1.5 block uppercase">
              Full Name
            </label>
            <Input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your display name"
              className="bg-secondary/60 border-border h-11"
            />
          </div>

          <div>
            <label className="text-[10px] font-heading tracking-wider text-muted-foreground mb-1.5 block uppercase flex items-center gap-1.5">
              <Mail className="h-3 w-3" /> Email Address
            </label>
            <Input
              value={user?.email || ''}
              readOnly
              className="bg-secondary/40 border-border h-11 text-muted-foreground cursor-not-allowed"
            />
          </div>

          <div>
            <label className="text-[10px] font-heading tracking-wider text-muted-foreground mb-1.5 block uppercase flex items-center gap-1.5">
              <Calendar className="h-3 w-3" /> Account Created
            </label>
            <div className="bg-secondary/40 border border-border rounded-md h-11 flex items-center px-3">
              <span className="text-sm text-muted-foreground">
                {createdAt ? format(new Date(createdAt), 'MMMM d, yyyy') : '—'}
              </span>
            </div>
          </div>

          <Button onClick={handleSave} disabled={saving} className="h-11 w-full gap-2">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Profile
          </Button>
        </CardContent>
      </Card>

      {/* Change Password */}
      <Card className="border-glow bg-card/90">
        <CardContent className="p-6 space-y-4">
          <h3 className="font-heading text-sm tracking-[0.12em] text-foreground flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-primary" />
            Change Password
          </h3>

          <div>
            <label className="text-[10px] font-heading tracking-wider text-muted-foreground mb-1.5 block uppercase">
              New Password
            </label>
            <div className="relative">
              <Input
                type={showPassword ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                className="bg-secondary/60 border-border h-11 pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="text-[10px] font-heading tracking-wider text-muted-foreground mb-1.5 block uppercase">
              Confirm Password
            </label>
            <Input
              type={showPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              className="bg-secondary/60 border-border h-11"
            />
          </div>

          <Button
            onClick={handleChangePassword}
            disabled={changingPassword || !newPassword || !confirmPassword}
            variant="outline"
            className="h-11 w-full gap-2 border-primary/30 text-primary hover:bg-primary/10"
          >
            {changingPassword ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
            Update Password
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
