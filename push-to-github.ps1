# ============================================================================
#  Electro Sir Noor - one-time helper to create the local repo and push it
#  to GitHub. Run this file from the site folder:
#
#      powershell -ExecutionPolicy Bypass -File .\push-to-github.ps1 `
#          -RepoUrl "https://github.com/USERNAME/electro-sir-noor-site.git"
#
#  Requirements: Git for Windows (includes Git Credential Manager, so the
#  first push opens a browser window to sign in - no token needed).
# ============================================================================
[CmdletBinding()]
param(
    [Parameter(Mandatory = $true, HelpMessage = "Repository URL, e.g. https://github.com/user/repo.git")]
    [string]$RepoUrl,

    [string]$Branch = "main",

    [string]$CommitMessage = "Backup: static single-page site"
)

$ErrorActionPreference = "Stop"
Set-Location -LiteralPath $PSScriptRoot

function Fail([string]$message) {
    Write-Host ""
    Write-Host $message -ForegroundColor Red
    exit 1
}

# --- 1. Git present? --------------------------------------------------------
if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    Write-Host "Git is not installed." -ForegroundColor Yellow
    Write-Host "Download it from https://git-scm.com/download/win  (or install GitHub Desktop),"
    Write-Host "then open a new terminal and run this script again."
    exit 1
}

# --- 2. Init repo -----------------------------------------------------------
if (-not (Test-Path ".git")) {
    git init -b $Branch 2>$null
    if ($LASTEXITCODE -ne 0) {
        git init 2>$null | Out-Null
        git checkout -b $Branch 2>$null | Out-Null
    }
    Write-Host "Created a new git repository." -ForegroundColor Green
}
else {
    Write-Host "Using the existing git repository." -ForegroundColor Green
}

# --- 3. Identity (only if missing) -----------------------------------------
if (-not (git config user.name)) {
    git config user.name "Electro Sir Noor"
}
if (-not (git config user.email)) {
    git config user.email "info@electrosirnoor.ir"
}

# --- 4. Stage + commit ------------------------------------------------------
git add -A

$pending = git status --porcelain
if ($pending) {
    git commit -m $CommitMessage | Out-Null
    if ($LASTEXITCODE -ne 0) { Fail "Commit failed. Check the messages above." }
    Write-Host "Changes committed." -ForegroundColor Green
}
else {
    Write-Host "Nothing new to commit." -ForegroundColor Green
}

# --- 5. Ensure the branch name ---------------------------------------------
git branch -M $Branch

# --- 6. Remote --------------------------------------------------------------
$existing = git remote get-url origin 2>$null
if ($LASTEXITCODE -eq 0 -and $existing) {
    git remote set-url origin $RepoUrl
}
else {
    git remote add origin $RepoUrl
}

# --- 7. Push ----------------------------------------------------------------
Write-Host ""
Write-Host "Pushing to $RepoUrl ..." -ForegroundColor Cyan
Write-Host "(the first time, a browser window may open asking you to sign in)"
git push -u origin $Branch

if ($LASTEXITCODE -ne 0) {
    Fail @"
Push failed.

Common causes:
  * The repository does not exist yet -> create it on github.com first (empty, no README).
  * Wrong URL -> it must end with .git
  * Not signed in -> run: git credential-manager configure
  * The repository already has commits (e.g. a README) -> run:
        git pull --rebase origin $Branch
    and then run this script again.
"@
}

Write-Host ""
Write-Host "Done. Your site is backed up on GitHub." -ForegroundColor Green
