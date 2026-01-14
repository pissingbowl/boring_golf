// client/src/pages/auth-callback.tsx
import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { supabase } from '@/lib/supabase';

export default function AuthCallback() {
  const [, setLocation] = useLocation();
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState('Checking authentication...');

  useEffect(() => {
    console.log('=== AUTH CALLBACK PAGE MOUNTED ===');
    console.log('Full URL:', window.location.href);
    console.log('Hash:', window.location.hash);
    console.log('Search:', window.location.search);

    // Check for error in URL first
    const hashParams = new URLSearchParams(window.location.hash.substring(1));
    const errorDescription = hashParams.get('error_description');
    if (errorDescription) {
      console.error('Auth error in hash:', errorDescription);
      setError(errorDescription);
      return;
    }

    async function handleAuth() {
      try {
        setStatus('Processing authentication...');
        
        // First, check if there are tokens in the hash that need to be processed
        const hash = window.location.hash;
        if (hash && hash.includes('access_token')) {
          console.log('Hash contains access_token, letting Supabase process it...');
          setStatus('Setting up session...');
          
          // Supabase client automatically processes the hash when we call getSession
          // But we can also manually extract and set the session
          const hashParams = new URLSearchParams(hash.substring(1));
          const accessToken = hashParams.get('access_token');
          const refreshToken = hashParams.get('refresh_token');
          
          if (accessToken && refreshToken) {
            console.log('Manually setting session from hash tokens...');
            const { error: setSessionError } = await supabase.auth.setSession({
              access_token: accessToken,
              refresh_token: refreshToken,
            });
            
            if (setSessionError) {
              console.error('Error setting session:', setSessionError);
              setError('Failed to set session: ' + setSessionError.message);
              return;
            }
            console.log('Session set successfully from hash tokens');
          }
        }
        
        // Wait a moment for Supabase to process
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // Now get the session
        setStatus('Verifying session...');
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        
        console.log('Session check result:', { 
          hasSession: !!session, 
          userEmail: session?.user?.email,
          error: sessionError 
        });
        
        if (sessionError) {
          console.error('Session error:', sessionError);
          setError('Session error: ' + sessionError.message);
          return;
        }
        
        if (session) {
          setStatus('Syncing with server...');
          console.log('Session found, syncing with server for user:', session.user.email);
          
          // Sync with our server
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
            console.log('Session synced successfully, redirecting to /my-trips');
            setStatus('Success! Redirecting...');
            // Use window.location for a full page navigation to ensure session cookie is used
            window.location.href = '/my-trips';
          } else {
            const errorText = await response.text();
            console.error('Failed to sync session:', response.status, errorText);
            setError('Failed to sync session with server');
          }
        } else {
          console.log('No session found after processing');
          setError('No session found. Please try signing in again.');
        }
      } catch (err) {
        console.error('Auth callback error:', err);
        setError('Authentication failed: ' + (err as Error).message);
      }
    }

    handleAuth();
  }, [setLocation]);

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4" style={{ background: 'var(--bg-background)' }}>
        <p className="text-lg text-red-600" data-testid="text-auth-error">{error}</p>
        <button 
          onClick={() => window.location.href = '/'}
          className="px-4 py-2 bg-primary text-primary-foreground rounded"
          data-testid="button-return-home"
        >
          Return Home
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen gap-2" style={{ background: 'var(--bg-background)' }}>
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      <p className="text-lg" style={{ color: 'var(--color-fairway)', fontFamily: 'var(--font-serif)' }} data-testid="text-auth-status">
        {status}
      </p>
    </div>
  );
}
