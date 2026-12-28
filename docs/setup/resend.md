# Resend (mail)

The code sends mail through Resend when `RESEND_API_KEY` is set. With no key, there is no real mail at all. The stub
mailer runs only with `E2E_STUB=1` and never on Vercel. Click-paths are as of 2026-10.

## Test mode is the default

Until `NEWSLETTER_LIVE=1`, every real send is checked in `web/src/lib/email.ts`:
- A message goes out only if **every** recipient is `OWNER_EMAIL`. Without `OWNER_EMAIL`, the site's contact
  address is used. Anything else is refused whole: no partial send and no fake success.
- Broadcasts to a segment are refused, because no allowlist can check a segment.
- Contact-form mail, comment notifications and draft-ready mail all go to the owner, so they work in test mode.
  Subscriber confirmations and digests are held.

Set `NEWSLETTER_LIVE=1` only when you decide the newsletter goes live.

## 1. Account and domain

1. Sign up at resend.com.
2. **Domains → Add Domain**. Use a subdomain of your site's domain, e.g. `mail.your-domain` or the apex, and pick
   the region closest to you (EU).
3. Resend then shows the DNS records for **this** domain: SPF (`TXT`/`MX` on a `send.` subdomain), DKIM (`TXT`), and an
   optional DMARC record. Add each one at your DNS host exactly as shown. The records are per account, so take them
   from the Resend page, not from these docs.
4. Click **Verify DNS records** and wait for **Verified**. That can take minutes or hours.

## 2. API key

1. **API Keys → Create API Key**. Permission: **Sending access**. Limit it to the verified domain.
2. `! vercel env add RESEND_API_KEY production`, paste at the prompt. Resend shows the key only once.

## 3. Sender, owner and segment

- `! vercel env add MAIL_FROM production`, e.g. `יותם פרום <news@mail.your-domain>`. The address **must** be on the
  verified domain. The code's fallback, `onboarding@resend.dev`, delivers only to your Resend account's own email.
- `! vercel env add OWNER_EMAIL production` (your own address).
- **Audience → Segments** (formerly "Audiences"): create one segment and copy its id.
  `! vercel env add RESEND_SEGMENT_ID production`
- Optional: `! openssl rand -base64 32 | vercel env add NEWSLETTER_SECRET production`. Unsubscribe links fall back to
  `AUTH_SECRET` if it is unset.

Redeploy: `! vercel --prod`.

## 4. Test send (only to you)

With test mode on (no `NEWSLETTER_LIVE`), send the contact form on the deployed site. The message arrives at
`OWNER_EMAIL`. In Resend, **Emails** lists the send, and **Logs** shows refusals.

## 5. Going live (your click)

`! vercel env add NEWSLETTER_LIVE production` (value `1`), then `! vercel --prod`. To turn it off again:
`! vercel env rm NEWSLETTER_LIVE production` and redeploy.

## Rotate

Create a new key, swap it on Vercel (`vercel env rm` then `vercel env add`), redeploy, then delete the old key in **API Keys**.
