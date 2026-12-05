import type { IncomingMessage, ServerResponse } from 'node:http';

const XERO_AUTH_URL = 'https://login.xero.com/identity/connect/authorize';
const XERO_SCOPES = [
  'openid',
  'profile',
  'email',
  'accounting.transactions',
  'accounting.journals.read',
  'accounting.settings.read',
  'offline_access',
].join(' ');

/**
 * Vercel Serverless Function: GET /api/xero/connect
 * Redirects the practice partner to Xero OAuth 2.0 consent screen when XERO_CLIENT_ID is set,
 * or returns structured setup instructions in sandbox/demo mode.
 */
export default function handler(
  _req: IncomingMessage,
  res: ServerResponse
) {
  const clientId = process.env.XERO_CLIENT_ID;
  const redirectUri = process.env.XERO_REDIRECT_URI;

  if (!clientId || !redirectUri) {
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        mode: 'sandbox_not_configured',
        provider: 'Xero OAuth 2.0',
        message:
          'Set XERO_CLIENT_ID, XERO_CLIENT_SECRET, and XERO_REDIRECT_URI in Vercel Project Settings to enable live Xero OAuth.',
        requiredScopes: XERO_SCOPES.split(' '),
        authorizeEndpoint: XERO_AUTH_URL,
      })
    );
    return;
  }

  const state = crypto.randomUUID();
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: XERO_SCOPES,
    state,
  });

  res.statusCode = 302;
  res.setHeader('Location', `${XERO_AUTH_URL}?${params.toString()}`);
  res.end();
}
