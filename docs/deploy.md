---
title: Build and deploy
description: How Haq is tested, built, signed and deployed to haq.abhisek-goswami.com, and how to set it up.
order: 8
---

**In one line:** change → pull request → tests → owner approval → merge → build with fingerprinted packs → Cloudflare deploy → every app updates itself.

## What runs where

| When | What | Where |
| --- | --- | --- |
| Every push and pull request | Pack validation, Python and JavaScript tests, a test build | GitHub Actions (`tests.yml`) |
| Every Monday | Check official sources for changes; open an issue if any changed | GitHub Actions (`watch-sources.yml`) |
| Merge to `main` | Build `dist/` and deploy to haq.abhisek-goswami.com | Cloudflare Workers Builds |
| Docs change on `main` | Rebuild abhisek-goswami.com so its Haq docs pages update | GitHub Actions (`docs-hook.yml`) |

## The build

`npm run build` (or `node scripts/build.mjs`):

1. Validates every rule pack and stops on any problem.
2. Copies the app, packs and examples into `dist/`.
3. Writes `dist/manifest.json`, listing every pack with its version, review and **SHA-256 fingerprint**. The app refuses any pack whose fingerprint does not match.
4. Signs the manifest with Ed25519 if the `HAQ_SIGNING_KEY` secret is set (optional, below).

## One-time setup

**1. GitHub repository settings**

- **Settings → Branches → Add rule** for `main`: turn on *Require a pull request before merging*, *Require review from Code Owners* and *Require status checks to pass* (pick `test`).
- **Settings → Actions → General → Workflow permissions:** *Read and write*, so the weekly watcher can open issues.

**2. Cloudflare**

- **Workers & Pages → Create → Import a repository** → choose `haq`.
- Build command `npm run build`, deploy command `npx wrangler deploy`.
- After the first deploy: **haq → Settings → Domains & Routes → Add → Custom domain** → `haq.abhisek-goswami.com`.

**3. Docs on abhisek-goswami.com**

- In Cloudflare, open the **portfolio** Worker → **Settings → Builds → Deploy hooks** → create one and copy its URL.
- In the `haq` GitHub repo: **Settings → Secrets and variables → Actions → New secret**, named `PORTFOLIO_DEPLOY_HOOK`, with that URL.

**4. Manifest signing (optional)**

On your own computer, run `node scripts/keygen.mjs`. Save the **private** key only as a Cloudflare build secret named `HAQ_SIGNING_KEY` (haq Worker → Settings → Variables and secrets, type Secret). Save the **public** key as `app/public-key.txt` and commit it. The app then shows *manifest signature verified* in its footer.
