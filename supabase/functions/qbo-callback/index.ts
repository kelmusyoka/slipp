// Supabase Edge Function: qbo-callback
// QuickBooks Online OAuth 2.0 redirect handler. Exchanges the auth code for tokens
// and stores them on the integrations row (server-side only; tokens never reach the apps).
//
// Deploy: supabase functions deploy qbo-callback
// Secrets: QBO_CLIENT_ID, QBO_CLIENT_SECRET, QBO_REDIRECT_URI, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY

import { createClient } from 'jsr:@supabase/supabase-js@2';
import { json } from '../_shared/cors.ts';

const TOKEN_URL = 'https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer';

Deno.serve(async (req: Request) => {
  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  const realmId = url.searchParams.get('realmId');
  const state = url.searchParams.get('state'); // we pass business_id in state

  if (!code || !realmId || !state) return json({ error: 'Missing code/realmId/state' }, 400);

  const clientId = Deno.env.get('QBO_CLIENT_ID')!;
  const clientSecret = Deno.env.get('QBO_CLIENT_SECRET')!;
  const redirectUri = Deno.env.get('QBO_REDIRECT_URI')!;

  const basic = btoa(`${clientId}:${clientSecret}`);
  const tokenResp = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basic}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
    },
    body: new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: redirectUri }),
  });
  if (!tokenResp.ok) return json({ error: 'Token exchange failed', detail: await tokenResp.text() }, 502);

  const tok = await tokenResp.json();
  const expiresAt = new Date(Date.now() + tok.expires_in * 1000).toISOString();

  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { error } = await sb.from('integrations').upsert(
    {
      business_id: state,
      provider: 'quickbooks',
      status: 'connected',
      realm_id: realmId,
      access_token: tok.access_token,
      refresh_token: tok.refresh_token,
      expires_at: expiresAt,
    },
    { onConflict: 'business_id,provider' }
  );
  if (error) return json({ error: error.message }, 500);

  // Redirect back into the app.
  return new Response(null, { status: 302, headers: { Location: 'slipp://integrations?connected=quickbooks' } });
});
