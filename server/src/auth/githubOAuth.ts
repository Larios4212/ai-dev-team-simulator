import { Router } from 'express';

const router = Router();

// Read env at runtime (not import time) so dotenv has loaded by then
function env() {
  return {
    clientId: process.env.GITHUB_CLIENT_ID ?? '',
    clientSecret: process.env.GITHUB_CLIENT_SECRET ?? '',
    clientUrl: process.env.CLIENT_URL ?? 'http://localhost:5173',
    serverUrl: process.env.SERVER_URL ?? 'http://localhost:3001',
  };
}

/**
 * GET /auth/github
 * Redirects the user to GitHub OAuth authorization page.
 */
router.get('/github', (_req, res) => {
  const { clientId, serverUrl } = env();
  if (!clientId) {
    res.status(500).json({ error: 'GITHUB_CLIENT_ID not configured' });
    return;
  }

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: `${serverUrl}/auth/github/callback`,
    scope: 'repo read:user',
    allow_signup: 'true',
  });

  res.redirect(`https://github.com/login/oauth/authorize?${params.toString()}`);
});

/**
 * GET /auth/github/callback
 * GitHub redirects here after the user authorizes.
 * Exchanges the code for an access token, then redirects to client with token.
 */
router.get('/github/callback', async (req, res) => {
  const { clientId, clientSecret, clientUrl } = env();
  const code = req.query.code as string | undefined;

  if (!code) {
    res.status(400).send('Missing code parameter');
    return;
  }

  if (!clientId || !clientSecret) {
    res.status(500).send('GitHub OAuth not configured on server');
    return;
  }

  try {
    // Exchange code for access token
    const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code,
      }),
    });

    const tokenData = await tokenResponse.json() as { access_token?: string; error?: string; error_description?: string };

    if (tokenData.error || !tokenData.access_token) {
      console.error('[OAuth] Token exchange failed:', tokenData.error_description ?? tokenData.error);
      res.redirect(`${clientUrl}?github_error=${encodeURIComponent(tokenData.error_description ?? 'Authentication failed')}`);
      return;
    }

    // Redirect to client with token
    res.redirect(`${clientUrl}?github_token=${tokenData.access_token}`);
  } catch (err) {
    console.error('[OAuth] Error:', err);
    res.redirect(`${clientUrl}?github_error=${encodeURIComponent('Server error during authentication')}`);
  }
});

/**
 * GET /auth/github/status
 * Returns whether GitHub OAuth is configured on the server.
 */
router.get('/github/status', (_req, res) => {
  const { clientId, clientSecret } = env();
  res.json({
    oauthEnabled: !!clientId && !!clientSecret,
    clientId: clientId ? clientId.slice(0, 6) + '...' : null,
  });
});

export { router as authRouter };
