// client/src/pages/auth-callback.tsx
import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { supabase } from '@/lib/supabase';

export default function AuthCallback() {
  const [, setLocation] = useLocation();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function handleAuthCallback() {
      try {
        console.log('=== AUTH CALLBACK PAGE DEBUG ===');
        console.log('Full URL:', window.location.href);
        console.log('Hash:', window.location.hash);
        console.log('Search:', window.location.search);
        
        // Check URL for hash fragments (Supabase puts tokens here)
        const hashParams = new URLSearchParams(window.location.hash.substring(1));
        const accessToken = hashParams.get('access_token');
        const refreshToken = hashParams.get('refresh_token');
        const errorDescription = hashParams.get('error_description');
        const errorCode = hashParams.get('error_code');
        
        // Also check query params
        const queryParams = new URLSearchParams(window.location.search);
        const code = queryParams.get('code');
        const tokenHash = queryParams.get('token_hash');
        const type = queryParams.get('type');
        const queryError = queryParams.get('error');
        
        console.log('Parsed params:', { 
          hasAccessToken: !!accessToken, 
          hasRefreshToken: !!refreshToken,
          hasCode: !!code,
          hasTokenHash: !!tokenHash,
          type,
          errorDescription,
          errorCode,
          queryError,
          hash: window.location.hash,
          search: window.location.search
        });
        
        // Check for errors from Supabase
        if (errorDescription || errorCode || queryError) {
          console.error('Auth error from Supabase:', { errorDescription, errorCode, queryError });
          setError(`Auth error: ${errorDescription || queryError || errorCode}`);
          return;
        }

        // If we have tokens in hash, set the session client-side first
        if (accessToken && refreshToken) {
          console.log('Setting session from hash tokens...');
          const { error: sessionError } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken
          });
          
          if (sessionError) {
            console.error('Error setting session:', sessionError);
            setError('Failed to establish session');
            return;
          }
        }

        // If we have code or token_hash, redirect to server callback
        if (code || tokenHash) {
          console.log('Redirecting to server callback...');
          window.location.href = `/api/auth/callback${window.location.search}`;
          return;
        }

        // Get current session (either just set or existing)
        const { data: { session } } = await supabase.auth.getSession();
        
        if (session) {
          console.log('Session exists, syncing with server...');
          // Sync session with server
          const response = await fetch('/api/auth/sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
              access_token: session.access_token,
              refresh_token: session.refresh_token,
              user: session.user
            })
          });
          
          if (response.ok) {
            console.log('Session synced, redirecting to /my-trips');
            setLocation('/my-trips');
          } else {
            console.error('Failed to sync session with server');
            setError('Failed to sync session');
          }
        } else {
          console.log('No session found, redirecting to home');
          setLocation('/');
        }
      } catch (err) {
        console.error('Auth callback error:', err);
        setError('Authentication failed');
      }
    }

    handleAuthCallback();
  }, [setLocation]);

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4" style={{ background: 'var(--bg-background)' }}>
        <p className="text-lg text-red-600">{error}</p>
        <button 
          onClick={() => setLocation('/')}
          className="px-4 py-2 bg-primary text-primary-foreground rounded"
        >
          Return Home
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen" style={{ background: 'var(--bg-background)' }}>
      <p className="text-lg" style={{ color: 'var(--color-fairway)', fontFamily: 'var(--font-serif)' }}>
        Setting up your account...
      </p>
    </div>
  );
}
