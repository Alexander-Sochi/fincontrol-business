# VPS deploy

This repository contains a GitHub Actions workflow that deploys the app to:

- Host: `185.250.46.251`
- User: `root`
- Project directory: `/var/www/fincontrol-business`

## One-time server setup

Install the required packages:

```bash
apt update
apt install -y nginx rsync curl git
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs
```

Create the production env file:

```bash
mkdir -p /var/www/fincontrol-business
nano /var/www/fincontrol-business/.env.production
```

Install the `systemd` service:

```bash
cp /var/www/fincontrol-business/deploy/fincontrol-business.service /etc/systemd/system/fincontrol-business.service
systemctl daemon-reload
systemctl enable --now fincontrol-business
systemctl status fincontrol-business
```

## GitHub setup

Add this repository secret:

- `DEPLOY_SSH_KEY`: private SSH key that can log in to `root@185.250.46.251`

The matching public key must be present in:

```bash
/root/.ssh/authorized_keys
```

## How deploy works

On every push to `main` or `master`, GitHub Actions:

1. creates a release archive;
2. uploads it to the server over SSH;
3. runs `deploy/remote-deploy.sh` on the server;
4. installs dependencies;
5. builds the Next.js app;
6. restarts `fincontrol-business`.

## Important note

The project currently uses Google Fonts in `src/app/layout.tsx`. If the server cannot access `fonts.googleapis.com`, `npm run build` will fail during deployment.
