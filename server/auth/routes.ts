import type { Express } from 'express';
import { z } from 'zod';
import { isAuthenticated, getUser, updateUserProfile, upsertUser, supabaseAdmin } from './supabaseAuth';

const profileUpdateSchema = z.object({
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  handicap: z.string().nullable().optional(),
  dietary: z.string().optional(),
  tshirtSize: z.string().optional(),
  homeAirport: z.string().optional(),
  shippingStreet: z.string().optional(),
  shippingCity: z.string().optional(),
  shippingState: z.string().optional(),
  shippingZip: z.string().optional(),
  shippingCountry: z.string().optional(),
  profileComplete: z.boolean().optional(),
});

export function registerAuthRoutes(app: Express): void {
  // HARDCODED TEST USER - Remove auth requirement for now
  const TEST_USER_ID = "f07cd069-8a65-400e-bd3c-9d6d3417147a";
  
  // Check if user is authenticated (always returns test user for now)
  app.get('/api/auth/me', async (req: any, res) => {
    try {
      const userId = req.session?.userId || TEST_USER_ID;
      const user = await getUser(userId);
      if (!user) {
        // Return a mock user if not found in DB
        return res.json({
          id: TEST_USER_ID,
          email: 'test@boringgolf.com',
          firstName: 'Test',
          lastName: 'User',
          profileComplete: true
        });
      }
      res.json(user);
    } catch (error) {
      console.error('Error in /api/auth/me:', error);
      // Return mock user on error
      res.json({
        id: TEST_USER_ID,
        email: 'test@boringgolf.com',
        firstName: 'Test',
        lastName: 'User',
        profileComplete: true
      });
    }
  });

  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const user = await getUser(userId);
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }
      res.json(user);
    } catch (error) {
      console.error('Error fetching user:', error);
      res.status(500).json({ message: 'Failed to fetch user' });
    }
  });

  app.patch('/api/auth/profile', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const data = profileUpdateSchema.parse(req.body);
      
      const updatedUser = await updateUserProfile(userId, data);
      
      if (!updatedUser) {
        return res.status(404).json({ message: 'User not found' });
      }
      
      res.json(updatedUser);
    } catch (error) {
      console.error('Error updating profile:', error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: 'Invalid profile data', errors: error.errors });
      }
      res.status(500).json({ message: 'Failed to update profile' });
    }
  });

  app.get('/api/auth/callback', async (req, res) => {
    try {
      const token_hash = req.query.token_hash as string;
      const type = req.query.type as string;
      const code = req.query.code as string;

      console.log('=== AUTH CALLBACK START ===');
      console.log('Auth callback received:', { 
        hasTokenHash: !!token_hash, 
        type, 
        hasCode: !!code,
        fullUrl: req.url,
        queryParams: req.query
      });

      let session;
      let supabaseUser;

      if (token_hash && (type === 'magiclink' || type === 'email' || type === 'signup')) {
        console.log('Verifying OTP with token_hash, type:', type);
        const otpType = type === 'signup' ? 'signup' : type === 'email' ? 'email' : 'magiclink';
        const { data, error } = await supabaseAdmin.auth.verifyOtp({
          token_hash,
          type: otpType as any,
        });

        if (error || !data.session) {
          console.error('Error verifying OTP:', error);
          console.error('Error details:', JSON.stringify(error, null, 2));
          return res.redirect('/?error=auth_failed&reason=otp_verify');
        }

        session = data.session;
        supabaseUser = data.user;
        console.log('OTP verified successfully for:', supabaseUser?.email);
      } else if (token_hash) {
        // Try with email type as fallback
        console.log('Verifying OTP with token_hash (fallback email type)');
        const { data, error } = await supabaseAdmin.auth.verifyOtp({
          token_hash,
          type: 'email',
        });

        if (error || !data.session) {
          console.error('Error verifying OTP (fallback):', error);
          console.error('Error details:', JSON.stringify(error, null, 2));
          return res.redirect('/?error=auth_failed&reason=otp_fallback');
        }

        session = data.session;
        supabaseUser = data.user;
        console.log('OTP verified (fallback) successfully for:', supabaseUser?.email);
      } else if (code) {
        console.log('Exchanging code for session with code:', code.substring(0, 10) + '...');
        const { data, error } = await supabaseAdmin.auth.exchangeCodeForSession(code);

        if (error || !data.session) {
          console.error('Error exchanging code for session:', error);
          console.error('Error details:', JSON.stringify(error, null, 2));
          return res.redirect('/?error=auth_failed&reason=code_exchange');
        }

        session = data.session;
        supabaseUser = data.session.user;
        console.log('Code exchanged successfully for:', supabaseUser?.email);
      } else {
        console.error('No token_hash or code provided in callback. Query params:', JSON.stringify(req.query));
        return res.redirect('/?error=missing_token');
      }

      if (!supabaseUser) {
        console.error('No user returned from auth');
        return res.redirect('/?error=no_user');
      }

      await upsertUser({
        id: supabaseUser.id,
        email: supabaseUser.email || '',
        firstName: supabaseUser.user_metadata?.first_name,
        lastName: supabaseUser.user_metadata?.last_name,
      });

      req.session.userId = supabaseUser.id;
      req.session.email = supabaseUser.email || '';
      req.session.accessToken = session.access_token;
      req.session.refreshToken = session.refresh_token;

      console.log('Saving session for user:', supabaseUser.id);

      req.session.save((err) => {
        if (err) {
          console.error('Session save error:', err);
          return res.redirect('/?error=session_error');
        }
        console.log('Session saved successfully, redirecting to /my-trips');
        res.redirect('/my-trips');
      });
    } catch (error) {
      console.error('Callback error:', error);
      res.redirect('/?error=callback_error');
    }
  });

  // Sync client-side Supabase session with server session
  app.post('/api/auth/sync', async (req, res) => {
    try {
      const { access_token, refresh_token, user } = req.body;
      
      console.log('=== AUTH SYNC START ===');
      console.log('Syncing session for user:', user?.email);
      
      if (!user || !access_token) {
        return res.status(400).json({ error: 'Missing user or token data' });
      }
      
      // Upsert user in our database
      await upsertUser({
        id: user.id,
        email: user.email || '',
        firstName: user.user_metadata?.first_name,
        lastName: user.user_metadata?.last_name,
      });
      
      // Create server session
      req.session.userId = user.id;
      req.session.email = user.email || '';
      req.session.accessToken = access_token;
      req.session.refreshToken = refresh_token;
      
      req.session.save((err) => {
        if (err) {
          console.error('Session save error during sync:', err);
          return res.status(500).json({ error: 'Failed to save session' });
        }
        console.log('Session synced successfully for:', user.email);
        res.json({ success: true });
      });
    } catch (error) {
      console.error('Sync error:', error);
      res.status(500).json({ error: 'Failed to sync session' });
    }
  });

  app.get('/api/logout', (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        console.error('Logout error:', err);
      }
      res.redirect('/');
    });
  });
}
