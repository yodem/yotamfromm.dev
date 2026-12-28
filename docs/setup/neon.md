# Neon (Postgres)

`DATABASE_URL` backs comments, the newsletter subscriber list, digest runs, pipeline runs and analytics. When it is
unset, each of those answers "not configured" (tests use an in-memory database). Click-paths are as of 2026-10.

## 1. Create the database

1. Go to console.neon.tech, then **New Project**. Pick the region closest to the Vercel functions (Frankfurt
   `aws-eu-central-1` is a reasonable default for Israel). Postgres version: the default.
2. Keep the default database and role, or name them yourself.

## 2. Connection string

1. Open the project **Dashboard** and click **Connect**.
2. Choose the branch `main`, then turn **Connection pooling** ON. Use the **pooled** string: its host contains
   `-pooler`. Serverless functions open many short connections, which is what the pooler is for.
3. Copy the string. Do not paste it anywhere except the prompt in the next step.

## 3. Put it on Vercel

Pick one of the two:
- **Integration:** in Vercel, open Project → **Storage** (or **Integrations**) → **Neon** and connect this project.
  It sets `DATABASE_URL` for you.
- **By hand:** `! vercel env add DATABASE_URL production`, then paste at the prompt.

Tables are created by the app on first use. No migration command is needed.

## 4. Dev server (optional)

Only if a dev-server job must write to the same database: add `DATABASE_URL` to the dev-server env file
([dev-server.md](dev-server.md)). A separate Neon **branch** (Branches → **New branch**) keeps test runs away from
production data. Use that branch's pooled string there.

## Rotate

Neon → **Roles** → reset the password. Then `vercel env rm DATABASE_URL production`, `vercel env add DATABASE_URL production`,
and `vercel --prod`.
