# Deploying THE KEETON TAXFLOW to Cloudflare

This codebase has been engineered with zero Google/Gemini/Firebase SDK dependencies so it deploys directly onto Cloudflare's global network using Web Standard APIs (`Request`, `Response`, `crypto.subtle`, and `fetch`).

## Option A: Cloudflare Workers + Static Assets (Recommended)

1. **Build the static frontend**:
   ```bash
   npm run build:cloudflare
   ```
   This outputs the compiled React + Tailwind bundle to `./dist`.

2. **Create a Cloudflare D1 SQLite Database** (for persistent email/password logins, paid orders, tax returns, section DBs, audit logs, and Form 8879 receipts):
   ```bash
   npx wrangler d1 create keeton-taxflow-db
   ```
   Copy the returned `database_id` into `wrangler.toml` and uncomment the `[[d1_databases]]` block.

3. **Apply the Database Schema**:
   ```bash
   npx wrangler d1 execute keeton-taxflow-db --remote --file=./cloudflare/d1-schema.sql
   ```

4. **Set Production Secrets**:
   ```bash
   npx wrangler secret put SESSION_SECRET
   # Optional live Stripe key:
   npx wrangler secret put STRIPE_SECRET_KEY
   ```

5. **Deploy**:
   ```bash
   npx wrangler deploy
   ```

## Option B: Cloudflare Pages + Pages Functions

The repository also includes `/functions/api/[[route]].ts`, which routes all `/api/*` requests into the same `src/edge/apiHandler.ts` engine.

- **Build command**: `npm run build:cloudflare`
- **Build output directory**: `dist`
- **Bindings**: Attach your D1 database as variable `DB` (or a KV namespace as `TAXFLOW_KV`) and set `SESSION_SECRET` in Pages Settings > Environment variables.
