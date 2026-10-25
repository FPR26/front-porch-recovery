[CmdletBinding()]
param([switch]$Plan)
$ErrorActionPreference = 'Stop'
$setupProgram = Join-Path $PSScriptRoot 'prepare-live-membership.mjs'
$nodeProgram = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $nodeProgram) {
    $nodeProgram = Join-Path $env:USERPROFILE '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node.exe'
}
if (-not (Test-Path -LiteralPath $nodeProgram)) { throw 'Node runtime was not found.' }
if ($Plan) { & $nodeProgram $setupProgram; return }
$cliProgram = Join-Path $env:USERPROFILE 'Documents/Codex/2026-10-19/referenced-chatgpt-conversation-this-is-an/work/supabase-cli/supabase.exe'
if (-not (Test-Path -LiteralPath $cliProgram)) { throw 'Supabase CLI was not found.' }
Write-Host 'This prepares live Stripe objects. It does not open payments or create a purchase/subscription.'
Write-Host 'Use your existing live setup key. It needs catalog, portal and webhook configuration permissions.'
Write-Host 'The setup key is used only for Stripe preparation; it is not saved or uploaded to Supabase.'
$secureSetupKey = Read-Host 'Paste the live Stripe setup key (hidden)' -AsSecureString
$keyPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureSetupKey)
try {
    $env:FPR_SETUP_KEY = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($keyPointer)
    $env:FPR_SUPABASE_CLI = $cliProgram
    & $nodeProgram $setupProgram --apply
    if ($LASTEXITCODE -ne 0) { throw 'Preparation stopped. Read the message above; do not change launch switches.' }
} finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($keyPointer)
    $secureSetupKey.Dispose()
    Remove-Item Env:FPR_SETUP_KEY -ErrorAction SilentlyContinue
    Remove-Item Env:FPR_SUPABASE_CLI -ErrorAction SilentlyContinue
}
