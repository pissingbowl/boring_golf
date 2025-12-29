// client/src/pages/auth-callback.tsx
import { useEffect } from 'react';
import { useLocation } from 'wouter';
import { supabase } from '@/lib/supabase';

export default function AuthCallback() {
  const [, setLocation] = useLocation();

  useEffect(() => {
    const handleCallback = async () => {
      const { data: { session }, error } = await supabase.auth.getSession();
      
      if (error) {
        console.error('Auth error:', error);
        setLocation('/');
        return;
      }

      if (session?.user) {
        // Check if user profile exists
        const { data: existingUser } = await supabase
          .from('users')
          .select('id')
          .eq('id', session.user.id)
          .single();

        if (!existingUser) {
          // New user — check for pending profile data
          const pendingProfile = localStorage.getItem('pendingProfile');
          if (pendingProfile) {
            const profile = JSON.parse(pendingProfile);
            await supabase.from('users').upsert({
              id: session.user.id,
              email: session.user.email,
              name: profile.name,
              handicap: profile.handicap,
              home_airport: profile.home_airport,
              shirt_size: profile.shirt_size
            });
            localStorage.removeItem('pendingProfile');
          }
        }

        setLocation('/dashboard');
      } else {
        setLocation('/');
      }
    };

    handleCallback();
  }, [setLocation]);

  return (
    <div className="flex items-center justify-center min-h-screen" style={{ background: 'var(--bg-background)' }}>
      <p className="text-lg" style={{ color: 'var(--color-fairway)', fontFamily: 'var(--font-serif)' }}>
        Setting up your account...
      </p>
    </div>
  );
}
