# Systematic Zero-Cost AWS Docker Deployment Guide

This guide deploys the full MedToken stack (`apps/web`, `apps/api`, `Redis`, `PostgreSQL`, and `apps/mobile` APK) using **pre-built Docker images** on AWS Free Tier.

> **Why pre-built images (`ghcr.io`)?**  
> An AWS Free Tier `t3.micro` (1 GB RAM) will run out of memory compiling Angular/NestJS from source. Building images in GitHub Actions (`.github/workflows/docker-images.yml`) or locally and pulling them on EC2 keeps EC2 memory usage low and deployments deterministic.

---

## Architecture Overview

```text
Internet (HTTPS / WSS)
   │
   ▼
Amazon CloudFront (Free Tier: 1 TB/mo, Free ACM SSL *.cloudfront.net)
   │
   ▼ (HTTP / WebSocket)
EC2 t3.micro (750 hrs/mo Free Tier)
   ├── medtoken-web   (nginx:1.27-alpine, port 80)
   │      ├── /           -> Angular Web SPA (/usr/share/nginx/html)
   │      ├── /api/       -> proxy_pass http://api:3000/api/
   │      └── /socket.io/ -> WebSocket upgrade -> http://api:3000/socket.io/
   ├── medtoken-api   (node:22-alpine, port 3000, Prisma + NestJS)
   └── medtoken-redis (redis:7-alpine, 64MB cap, AOF persistence)
          │
          ▼ (TCP 5432, private SG-to-SG)
Amazon RDS PostgreSQL 16 (db.t4g.micro, 20 GB SSD, 750 hrs/mo Free Tier)
```

---

## Phase 1: AWS Account & Safety Guardrails

1. Select region **`ap-south-1` (Mumbai)**.
2. Open **AWS Billing & Cost Management → Budgets → Create budget** and set a **\$1.00 monthly alert**.
3. Note on Public IPv4: AWS charges `\$0.005/hr` (~`\$3.60/mo`) for a public IPv4 on EC2 unless covered by new-account Free Tier credits (or if using IPv6-only EC2 behind CloudFront).

---

## Phase 2: Provision RDS PostgreSQL 16 (Free Tier)

1. Create Security Group **`medtoken-rds-sg`**:
   - Inbound: **PostgreSQL (`5432`)** from **`medtoken-ec2-sg`** (created in Phase 3, or attach after creating EC2 SG).
2. Open **RDS → Create database**:
   - Engine: **PostgreSQL 16**
   - Template: **Free tier** (`db.t4g.micro` or `db.t3.micro`)
   - DB identifier: `medtoken-db`
   - Initial database name: `medical_db`
   - Storage: `20 GB gp2/gp3`, **Disable storage autoscaling** (prevents unexpected growth charges)
   - Public access: **No**
   - VPC security group: **`medtoken-rds-sg`**
3. Copy the RDS **Endpoint** (e.g. `medtoken-db.xxxx.ap-south-1.rds.amazonaws.com`).

---

## Phase 3: Provision EC2 `t3.micro`

1. Create Security Group **`medtoken-ec2-sg`**:
   - Inbound: `22` (SSH from **My IP**), `80` (HTTP), `443` (HTTPS).
2. Launch **EC2 `t3.micro`**:
   - AMI: **Ubuntu Server 24.04 LTS**
   - Storage: **20 GB gp3** (Free Tier gives up to 30 GB EBS)
   - Security group: **`medtoken-ec2-sg`**
3. SSH into EC2 and install Docker + Docker Compose:
   ```bash
   sudo apt-get update && sudo apt-get install -y docker.io docker-compose-v2
   sudo usermod -aG docker $USER
   newgrp docker
   ```
4. Add a 2 GB swapfile (safety net for `t3.micro` 1 GB RAM):
   ```bash
   sudo fallocate -l 2G /swapfile
   sudo chmod 600 /swapfile
   sudo mkswap /swapfile
   sudo swapon /swapfile
   echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
   ```

---

## Phase 4: Build & Push Images (`ghcr.io`)

- Trigger `.github/workflows/docker-images.yml` (push to `main` or **Run workflow** in GitHub Actions).
- Wait for both `ghcr.io/<github-user>/medtoken-api:latest` and `ghcr.io/<github-user>/medtoken-web:latest` to finish pushing.

---

## Phase 5: Deploy on EC2

1. On EC2, create `/opt/medtoken/deploy/` and copy `deploy/docker-compose.prod.yml` and `deploy/.env.prod.example`.
2. Create `deploy/.env.prod`:
   ```bash
   cp deploy/.env.prod.example deploy/.env.prod
   nano deploy/.env.prod
   ```
   Fill in:
   - `API_IMAGE` & `WEB_IMAGE` (your `ghcr.io/<github-user>/...` tags)
   - `DATABASE_URL` (RDS endpoint + password + `?schema=public&sslmode=require`)
   - `JWT_ACCESS_SECRET` & `JWT_REFRESH_SECRET` (`openssl rand -hex 32`)
   - `ALLOWED_ORIGINS` (your `https://...cloudfront.net` or custom domain)
3. Log in to GHCR (if private repo) and start the stack:
   ```bash
   docker login ghcr.io -u <github-user>
   docker compose -f deploy/docker-compose.prod.yml --env-file deploy/.env.prod pull
   docker compose -f deploy/docker-compose.prod.yml --env-file deploy/.env.prod up -d
   ```
4. Push the Prisma schema to RDS and verify container health:
   ```bash
   docker exec -it medtoken-api npx prisma db push --schema=./prisma/schema.prisma
   docker compose -f deploy/docker-compose.prod.yml ps
   curl -i http://localhost/api
   ```

---

## Phase 6: Free HTTPS (`*.cloudfront.net`) & Mobile APK Update

1. Create a **CloudFront Distribution**:
   - Origin domain: EC2 Public DNS (HTTP port `80`).
   - Viewer protocol policy: **Redirect HTTP to HTTPS**.
   - Cache policy: **CachingDisabled** for `/api/*` and `/socket.io/*` (forward all headers, query strings, cookies), and **CachingOptimized** for default static web routes.
2. Copy the CloudFront HTTPS URL (e.g. `https://d1234abcd.cloudfront.net`) into `ALLOWED_ORIGINS` in `deploy/.env.prod` and restart `api`:
   ```bash
   docker compose -f deploy/docker-compose.prod.yml --env-file deploy/.env.prod up -d api
   ```
3. Point `apps/mobile/src/environments/environment.prod.ts` to the same HTTPS URL:
   ```ts
   export const environment = {
     production: true,
     apiUrl: 'https://d1234abcd.cloudfront.net',
   };
   ```
4. Rebuild the Android APK locally:
   ```bash
   CI=true npx nx build mobile --configuration=production --skip-nx-cache
   cd apps/mobile && npx cap sync android
   cd android && ./gradlew assembleDebug
   ```
