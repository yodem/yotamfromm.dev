# GitHub OAuth (admin sign-in), and optional Google

Admin is open only to the GitHub account whose numeric id is `ADMIN_GITHUB_ID`. Admin needs `AUTH_SECRET`,
`AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET` and `ADMIN_GITHUB_ID`. Without them `/admin` stays closed. Click-paths are as of 2026-10.

## 1. Create the OAuth app

1. On github.com: your avatar → **Settings → Developer settings → OAuth Apps → New OAuth App**.
2. **Application name:** anything, e.g. the site name.
3. **Homepage URL:** the value of `SITE_URL`, e.g. `https://your-domain`.
4. **Authorization callback URL:** `https://your-domain/api/auth/callback/github`
   - Auth.js serves its routes under `/api/auth`, and the GitHub provider's id is `github`.
   - The site runs with `trailingSlash: true`. GitHub accepts a redirect that is the registered URL or a path below
     it, so registering it without the trailing slash covers both forms.
5. **Register application**. Then **Generate a new client secret**.

## 2. Store the values

- `! vercel env add AUTH_GITHUB_ID production` (paste the **Client ID**)
- `! vercel env add AUTH_GITHUB_SECRET production` (paste the client secret, which GitHub shows only once)
- `! openssl rand -base64 32 | vercel env add AUTH_SECRET production` (skip this if it is already set)

## 3. Your numeric GitHub id

The id is a number, not your login. Get it with a public, unauthenticated call:
`! curl -s https://api.github.com/users/<your-login> | grep '"id"' | head -1`
Then run `! vercel env add ADMIN_GITHUB_ID production` and paste the number.

## 4. Preview deployments (optional)

An OAuth app has one callback URL. To sign in on preview URLs, create a second OAuth app whose callback URL is the
preview origin plus `/api/auth/callback/github`. Store its values with `vercel env add AUTH_GITHUB_ID preview` and
`vercel env add AUTH_GITHUB_SECRET preview`.

## 5. Optional: Google sign-in for comments

Use this only if you want readers to sign in with Google (`COMMENTS_SSO_ONLY=1` makes sign-in required to comment).
1. Go to console.cloud.google.com, then **APIs & Services → OAuth consent screen**. Choose External and set the app name.
2. **Credentials → Create credentials → OAuth client ID**. Application type: Web application.
3. **Authorized redirect URI:** `https://your-domain/api/auth/callback/google`
4. Run `! vercel env add AUTH_GOOGLE_ID production` and `! vercel env add AUTH_GOOGLE_SECRET production`.

Redeploy after any change: `! vercel --prod`.
