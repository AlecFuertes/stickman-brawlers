param(
    [Parameter(Mandatory = $true)]
    [string]$ProjectId,

    [string]$ServiceName = "stickman-rivals",
    [string]$Region = "us-central1"
)

$ErrorActionPreference = "Stop"

if (-not (Get-Command gcloud -ErrorAction SilentlyContinue)) {
    Write-Error "Google Cloud CLI (gcloud) is not installed or not on PATH. Install it via: winget install Google.CloudSDK"
    exit 1
}

Write-Host "Setting project to $ProjectId..." -ForegroundColor Cyan
gcloud config set project $ProjectId

Write-Host "Enabling required APIs (Cloud Run, Cloud Build, Artifact Registry)..." -ForegroundColor Cyan
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com

Write-Host "Deploying $ServiceName to Google Cloud Run ($Region) with free-tier settings..." -ForegroundColor Cyan
gcloud run deploy $ServiceName `
    --source . `
    --region $Region `
    --platform managed `
    --allow-unauthenticated `
    --port 8080 `
    --memory 128Mi `
    --cpu 1 `
    --min-instances 0 `
    --max-instances 1 `
    --concurrency 80

Write-Host "`nDone! Your Stickman Rivals Cloud Run URL is printed above." -ForegroundColor Green
