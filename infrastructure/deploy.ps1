<#
.SYNOPSIS
    Deploy DBT Ready to AWS (SAM Backend + S3/CloudFront Frontend).
.EXAMPLE
    .\infrastructure\deploy.ps1 -StackName dbt-ready -Region ap-south-1 -AlertEmail you@example.com
#>

param(
    [string]$StackName = "dbt-ready",
    [string]$Region = "ap-south-1",
    [string]$AlertEmail = $env:ALERT_EMAIL,
    [switch]$UseCloudFront = $false
)

$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectRoot = Split-Path -Parent $ScriptDir
$TemplateFile = Join-Path $ScriptDir "template.yaml"
$BuildDir = Join-Path $ScriptDir ".aws-sam\build"
$FrontendDir = Join-Path $ProjectRoot "frontend"

function Invoke-Checked {
    param(
        [string]$Description,
        [scriptblock]$Command
    )
    & $Command
    if ($LASTEXITCODE -ne 0) {
        throw "Step failed ($Description) with exit code $LASTEXITCODE."
    }
}

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "  DBT Ready — AWS Deployment (Windows PowerShell)" -ForegroundColor Cyan
Write-Host "  Stack  : $StackName"
Write-Host "  Region : $Region"
Write-Host "============================================================" -ForegroundColor Cyan

# Verify required CLIs
foreach ($cmd in @("aws", "sam", "npm")) {
    if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) {
        throw "Required CLI '$cmd' is not installed or not in PATH."
    }
}

Write-Host "`n[1/5] Checking AWS credentials..." -ForegroundColor Yellow
Invoke-Checked "aws sts get-caller-identity" {
    aws sts get-caller-identity --region $Region | Out-Null
}

# Check if an existing failed stack is stuck in ROLLBACK_COMPLETE and delete it
$ExistingStatus = aws cloudformation describe-stacks --stack-name $StackName --region $Region --query "Stacks[0].StackStatus" --output text 2>$null
if ($ExistingStatus -eq "ROLLBACK_COMPLETE") {
    Write-Host "Detected previous failed stack in ROLLBACK_COMPLETE state. Deleting stack before redeploying..." -ForegroundColor Yellow
    aws cloudformation delete-stack --stack-name $StackName --region $Region
    aws cloudformation wait stack-delete-complete --stack-name $StackName --region $Region
    Write-Host "Previous stack cleaned up successfully." -ForegroundColor Green
}

Write-Host "[2/5] Building AWS SAM backend package..." -ForegroundColor Yellow
$SamBuildArgs = @(
    "build",
    "--template-file", $TemplateFile,
    "--build-dir", $BuildDir
)
if ($env:SAM_USE_CONTAINER -eq "1") {
    $SamBuildArgs += "--use-container"
}
Invoke-Checked "sam build" {
    & sam @SamBuildArgs
}

Write-Host "[3/5] Deploying SAM infrastructure & Lambda functions..." -ForegroundColor Yellow
$CfParam = if ($UseCloudFront) { "true" } else { "false" }
$ParamOverrides = @("Environment=prod", "BedrockRegion=$Region", "EnableCloudFront=$CfParam")
if (-not [string]::IsNullOrWhiteSpace($AlertEmail)) {
    $ParamOverrides += "AlertEmail=$AlertEmail"
}

$BuiltTemplate = Join-Path $BuildDir "template.yaml"
$SamDeployArgs = @(
    "deploy",
    "--template-file", $BuiltTemplate,
    "--stack-name", $StackName,
    "--region", $Region,
    "--capabilities", "CAPABILITY_NAMED_IAM",
    "--resolve-s3",
    "--no-confirm-changeset",
    "--no-fail-on-empty-changeset",
    "--parameter-overrides"
) + $ParamOverrides

Invoke-Checked "sam deploy" {
    & sam @SamDeployArgs
}

function Get-StackOutput {
    param([string]$OutputKey)
    $val = aws cloudformation describe-stacks `
        --stack-name $StackName `
        --region $Region `
        --query "Stacks[0].Outputs[?OutputKey=='$OutputKey'].OutputValue" `
        --output text
    if ($LASTEXITCODE -ne 0) {
        throw "Failed to query CloudFormation output '$OutputKey'."
    }
    return $val.Trim()
}

$ApiEndpoint = Get-StackOutput "ApiEndpoint"
$FrontendUrl = Get-StackOutput "FrontendUrl"
$UploadsBucket = Get-StackOutput "S3BucketName"
$FrontendBucket = Get-StackOutput "FrontendBucketName"
$CfDistId = Get-StackOutput "CloudFrontDistributionId"
$StatsTable = Get-StackOutput "StatsTableName"

Write-Host "[4/5] Building React frontend with API endpoint ($ApiEndpoint)..." -ForegroundColor Yellow
$PrevViteApiUrl = $env:VITE_API_URL
Push-Location $FrontendDir
try {
    $LockFile = Join-Path $FrontendDir "package-lock.json"
    if (Test-Path $LockFile) {
        Invoke-Checked "npm ci" { npm ci }
    } else {
        Invoke-Checked "npm install" { npm install }
    }
    $env:VITE_API_URL = $ApiEndpoint
    Invoke-Checked "npm run build" { npm run build }
} finally {
    if ($null -eq $PrevViteApiUrl) {
        Remove-Item Env:\VITE_API_URL -ErrorAction SilentlyContinue
    } else {
        $env:VITE_API_URL = $PrevViteApiUrl
    }
    Pop-Location
}

Write-Host "[5/5] Uploading frontend bundle to S3 and invalidating CloudFront cache..." -ForegroundColor Yellow
$DistDir = Join-Path $FrontendDir "dist"
Invoke-Checked "aws s3 sync" {
    aws s3 sync $DistDir "s3://$FrontendBucket/" --region $Region --delete
}
if ($CfDistId -and $CfDistId -ne "NONE") {
    Invoke-Checked "aws cloudfront create-invalidation" {
        aws cloudfront create-invalidation --distribution-id $CfDistId --paths "/*" | Out-Null
    }
}

Write-Host ""
Write-Host "============================================================" -ForegroundColor Green
Write-Host "  Deployment Complete!" -ForegroundColor Green
Write-Host "============================================================" -ForegroundColor Green
Write-Host "  Frontend URL (HTTPS) : $FrontendUrl"
Write-Host "  API Endpoint         : $ApiEndpoint"
Write-Host "  Uploads S3 Bucket    : $UploadsBucket (1-day auto-delete)"
Write-Host "  Frontend S3 Bucket   : $FrontendBucket"
Write-Host "  DynamoDB Stats Table : $StatsTable"
Write-Host "  Health Check         : Invoke-RestMethod $ApiEndpoint/health"
Write-Host "============================================================" -ForegroundColor Green
