$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot

function Invoke-Step {
	param(
		[string]$Label,
		[string]$Path,
		[string]$Command
	)

	Write-Host $Label -ForegroundColor Cyan
	Set-Location $Path
	Invoke-Expression $Command
	if ($LASTEXITCODE -ne 0) {
		throw "Step failed with exit code ${LASTEXITCODE}: $Command"
	}
}

Invoke-Step "[1/4] Boundary checks" $root "npm run boundaries:check"
Invoke-Step "[2/4] Student mobile validation" "$root\student-mobile" "npm run validate:mobile"
Invoke-Step "[3/4] Teacher typecheck" "$root\teacher-web" "npm run typecheck"
Invoke-Step "[4/4] Server syntax checks" "$root\server" "npm run check"

Write-Host "Quality checks completed successfully." -ForegroundColor Green
