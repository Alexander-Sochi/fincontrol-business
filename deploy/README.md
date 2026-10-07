# VPS deployment

Pushing to `main` or starting the `Deploy to VPS` workflow manually deploys the app to `185.250.46.251` in `/var/www/fincontrol-business`.

## Server requirements

- Node.js 20.20.0, npm, PM2, and rsync are installed for `root`.
- `/var/www/fincontrol-business/.env` contains the production settings. The workflow does not fetch this file from the server, and the deployment script preserves it.
- PM2 runs the app as `fincontrol-business` using `npm start`, which starts the standalone Next.js server.

## GitHub setup

Add the repository secret `DEPLOY_SSH_KEY_B64`: the base64-encoded private SSH key that can log in as `root` on the VPS. Its public key must be in `/root/.ssh/authorized_keys`.

## Deployment flow

GitHub Actions installs dependencies and builds the Next.js app with the Node.js version in `.nvmrc`. It removes the repository's `.env` before building. The workflow packages Next.js's smaller standalone output, static assets, and public files, uploads the archive, and runs `deploy/remote-deploy.sh` on the VPS. The script synchronizes the release while preserving `.env`, then restarts and saves the PM2 process.

The build needs access to Google Fonts because `src/app/layout.tsx` uses `next/font/google`.
