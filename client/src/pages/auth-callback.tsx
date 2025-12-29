// client/src/pages/auth-callback.tsx
import { useEffect } from 'react';
import { useLocation } from 'wouter';

export default function AuthCallback() {
  const [, setLocation] = useLocation();

  useEffect(() => {
    // DEV MODE: Skip auth, go straight to dashboard
    setLocation('/dashboard');
  }, [setLocation]);

  return (
    <div className="flex items-center justify-center min-h-screen" style={{ background: 'var(--bg-background)' }}>
      <p className="text-lg" style={{ color: 'var(--color-fairway)', fontFamily: 'var(--font-serif)' }}>
        Setting up your account...
      </p>
    </div>
  );
}
