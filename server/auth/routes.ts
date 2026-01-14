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

      console.log('Auth callback received:', { 
        hasTokenHash: !!token_hash, 
        type, 
        hasCode: !!code,
        fullUrl: req.url 
      });

      let session;
      let supabaseUser;

      if (token_hash && type === 'magiclink') {
        console.log('Verifying magic link with token_hash...');
        const { data, error } = await supabaseAdmin.auth.verifyOtp({
          token_hash,
          type: 'magiclink',
        });

        if (error || !data.session) {
          console.error('Error verifying magic link:', error);
          return res.redirect('/?error=auth_failed');
        }

        session = data.session;
        supabaseUser = data.user;
        console.log('Magic link verified successfully for:', supabaseUser?.email);
      } else if (code) {
        console.log('Exchanging code for session...');
        const { data, error } = await supabaseAdmin.auth.exchangeCodeForSession(code);

        if (error || !data.session) {
          console.error('Error exchanging code for session:', error);
          return res.redirect('/?error=auth_failed');
        }

        session = data.session;
        supabaseUser = data.session.user;
        console.log('Code exchanged successfully for:', supabaseUser?.email);
      } else {
        console.error('No token_hash or code provided in callback');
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
        console.log('Session saved successfully, redirecting to /onboarding');
        res.redirect('/onboarding');
      });
    } catch (error) {
      console.error('Callback error:', error);
      res.redirect('/?error=callback_error');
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
