import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function Auth() {
  const { user, loading, signIn, signUp } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { toast } = useToast();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (user) return <Navigate to="/dashboard" replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    if (isLogin) {
      const { error } = await signIn(email, password);
      if (error) {
        toast({ title: 'Login failed', description: error.message, variant: 'destructive' });
      } else {
        toast({ title: 'Welcome back!', description: 'Quantum-safe session established.' });
      }
    } else {
      const { error } = await signUp(email, password, displayName);
      if (error) {
        toast({ title: 'Signup failed', description: error.message, variant: 'destructive' });
      } else {
        toast({ title: 'Account created!', description: 'Check your email to confirm, then log in to generate your PQC keys.' });
      }
    }

    setSubmitting(false);
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4 grid-bg scanline relative">
      <div className="relative z-10 w-full max-w-md">
        {/* Logo */}
        <div className="mb-10 text-center">
          <div className="flex items-center justify-center gap-3 mb-3">
            <img src="/favicon.png" alt="CipherNova" className="h-10 w-10" />
            <h1 className="text-3xl" style={{ fontFamily: "'Audiowide', cursive", letterSpacing: '0.15em' }}>
              <span className="text-foreground" style={{ textShadow: '0 0 14px hsl(170 100% 42% / 0.5), 0 0 30px hsl(170 100% 42% / 0.2)' }}>Cipher</span>
              <span className="text-accent" style={{ textShadow: '0 0 14px hsl(185 100% 50% / 0.6), 0 0 30px hsl(185 100% 50% / 0.25)' }}>Nova</span>
            </h1>
          </div>
          <p className="font-label text-muted-foreground text-[11px] tracking-[0.2em]">
            Post-Quantum Encrypted Email · NIST FIPS 203/204
          </p>
        </div>

        <Card className="border-glow bg-card/90 backdrop-blur-sm">
          <CardContent className="p-8">
            {/* Tabs */}
            <div className="flex mb-8 border border-border rounded overflow-hidden">
              <button
                onClick={() => setIsLogin(true)}
                className={`flex-1 py-3 font-label text-xs tracking-[0.15em] transition-colors ${
                  isLogin
                    ? 'bg-secondary text-primary'
                    : 'bg-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                Login
              </button>
              <button
                onClick={() => setIsLogin(false)}
                className={`flex-1 py-3 font-label text-xs tracking-[0.15em] transition-colors ${
                  !isLogin
                    ? 'bg-secondary text-primary'
                    : 'bg-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                Register
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {!isLogin && (
                <div>
                  <Input
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Display Name"
                    required={!isLogin}
                    className="bg-secondary/60 border-border font-label placeholder:text-muted-foreground/50 h-12"
                  />
                </div>
              )}
              <div>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address"
                  required
                  className="bg-secondary/60 border-border font-label placeholder:text-muted-foreground/50 h-12"
                />
              </div>
              <div>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  required
                  minLength={6}
                  className="bg-secondary/60 border-border font-label placeholder:text-muted-foreground/50 h-12"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-12 btn-gradient rounded flex items-center justify-center gap-2 text-sm disabled:opacity-50"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <span>{isLogin ? 'Authenticate' : 'Register & Generate Keys'}</span>
                )}
              </button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
