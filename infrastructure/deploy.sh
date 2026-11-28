#!/bin/bash
# Deploy DBT Ready to AWS (SAM Backend + S3/CloudFront Frontend)
# Usage: ./deploy.sh [stack-name] [region] [alert-email]

set -euo pipefail

STACK_NAME="${1:-dbt-ready}"
REGION="${2:-ap-south-1}"
ALERT_EMAIL="${3:-${ALERT_EMAIL:-}}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
TEMPLATE_FILE="${SCRIPT_DIR}/template.yaml"
FRONTEND_DIR="${PROJECT_ROOT}/frontend"

echo "============================================================"
echo "  DBT Ready — AWS Deployment"
echo "  Stack  : ${STACK_NAME}"
echo "  Region : ${REGION}"
echo "============================================================"

# Verify required tools
for cmd in aws sam npm; do
  if ! command -v "${cmd}" >/dev/null 2>&1; then
    echo "Error: '${cmd}' is required but not installed." >&2
    exit 1
  fi
done

echo "[1/5] Checking AWS credentials..."
aws sts get-caller-identity --region "${REGION}" >/dev/null

echo "[2/5] Building AWS SAM backend package..."
# Note: Pass SAM_USE_CONTAINER=1 if building on macOS/Windows with C-extension deps
SAM_BUILD_FLAGS=()
if [[ "${SAM_USE_CONTAINER:-0}" == "1" ]]; then
  SAM_BUILD_FLAGS+=("--use-container")
fi

sam build \
  --template-file "${TEMPLATE_FILE}" \
  --build-dir "${SCRIPT_DIR}/.aws-sam/build" \
  "${SAM_BUILD_FLAGS[@]}"

echo "[3/5] Deploying SAM infrastructure & Lambda functions..."
PARAM_OVERRIDES="Environment=prod BedrockRegion=${REGION}"
if [[ -n "${ALERT_EMAIL}" ]]; then
  PARAM_OVERRIDES="${PARAM_OVERRIDES} AlertEmail=${ALERT_EMAIL}"
fi

sam deploy \
  --template-file "${SCRIPT_DIR}/.aws-sam/build/template.yaml" \
  --stack-name "${STACK_NAME}" \
  --region "${REGION}" \
  --capabilities CAPABILITY_NAMED_IAM \
  --resolve-s3 \
  --no-confirm-changeset \
  --no-fail-on-empty-changeset \
  --parameter-overrides ${PARAM_OVERRIDES}

# Fetch stack outputs
get_output() {
  aws cloudformation describe-stacks \
    --stack-name "${STACK_NAME}" \
    --region "${REGION}" \
    --query "Stacks[0].Outputs[?OutputKey=='$1'].OutputValue" \
    --output text
}

API_ENDPOINT="$(get_output ApiEndpoint)"
FRONTEND_URL="$(get_output FrontendUrl)"
UPLOADS_BUCKET="$(get_output S3BucketName)"
FRONTEND_BUCKET="$(get_output FrontendBucketName)"
CF_DIST_ID="$(get_output CloudFrontDistributionId)"
STATS_TABLE="$(get_output StatsTableName)"

echo "[4/5] Building React frontend with API endpoint (${API_ENDPOINT})..."
pushd "${FRONTEND_DIR}" >/dev/null
if [[ -f package-lock.json ]]; then
  npm ci
else
  npm install
fi
VITE_API_URL="${API_ENDPOINT}" npm run build
popd >/dev/null

echo "[5/5] Uploading frontend bundle to S3 and invalidating CloudFront cache..."
aws s3 sync "${FRONTEND_DIR}/dist/" "s3://${FRONTEND_BUCKET}/" \
  --region "${REGION}" \
  --delete

aws cloudfront create-invalidation \
  --distribution-id "${CF_DIST_ID}" \
  --paths "/*" >/dev/null

echo ""
echo "============================================================"
echo "  Deployment Complete!"
echo "============================================================"
echo "  Frontend URL (HTTPS) : ${FRONTEND_URL}"
echo "  API Endpoint         : ${API_ENDPOINT}"
echo "  Uploads S3 Bucket    : ${UPLOADS_BUCKET} (1-day auto-delete)"
echo "  Frontend S3 Bucket   : ${FRONTEND_BUCKET}"
echo "  DynamoDB Stats Table : ${STATS_TABLE}"
echo "  Health Check         : curl ${API_ENDPOINT}/health"
echo "============================================================"
