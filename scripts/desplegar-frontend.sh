#!/usr/bin/env bash
# Compila el frontend y lo publica en AWS Amplify Hosting (despliegue manual, sin conexión a Git).
# Uso: scripts/desplegar-frontend.sh <APP_ID> <API_URL> [region]
set -euo pipefail
APP_ID=$1; API_URL=$2; REGION=${3:-us-east-2}
cd "$(dirname "$0")/../frontend"
VITE_API_URL="$API_URL" npm run build
ZIP=$(mktemp -d)/sitio.zip
(cd dist && zip -qr "$ZIP" .)
read -r JOB URL < <(aws amplify create-deployment --region "$REGION" --app-id "$APP_ID" --branch-name main --query '[jobId,zipUploadUrl]' --output text)
curl -sf -X PUT -H "Content-Type: application/zip" --data-binary @"$ZIP" "$URL"
aws amplify start-deployment --region "$REGION" --app-id "$APP_ID" --branch-name main --job-id "$JOB" >/dev/null
echo "Desplegando trabajo $JOB en https://main.$(aws amplify get-app --region "$REGION" --app-id "$APP_ID" --query app.defaultDomain --output text)"
