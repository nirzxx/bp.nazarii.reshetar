$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$failed = $false

function Fail($message) {
  Write-Host "[FAIL] $message" -ForegroundColor Red
  $script:failed = $true
}

function Pass($message) {
  Write-Host "[OK]   $message" -ForegroundColor Green
}

$forbiddenDirs = @(
  "$root\student-mobile\src\screens\teacher",
  "$root\student-mobile\src\web\teacher",
  "$root\teacher-web\src\screens\student"
)

foreach ($dir in $forbiddenDirs) {
  if (Test-Path $dir) {
    Fail "Forbidden directory exists: $dir"
  } else {
    Pass "Forbidden directory is absent: $dir"
  }
}

$searchTargets = @(
  "$root\student-mobile\src\**\*.ts",
  "$root\student-mobile\src\**\*.tsx",
  "$root\teacher-web\src\**\*.ts",
  "$root\teacher-web\src\**\*.tsx"
)

$patternRules = @(
  @{ Pattern = 'teacher-web/'; ViolatesIfPathLike = '*\student-mobile\src\*' },
  @{ Pattern = 'student-mobile/'; ViolatesIfPathLike = '*\teacher-web\src\*' },
  @{ Pattern = 'src/screens/teacher'; ViolatesIfPathLike = '*\student-mobile\src\*' },
  @{ Pattern = 'src/web/teacher'; ViolatesIfPathLike = '*\student-mobile\src\*' },
  @{ Pattern = 'src/screens/student'; ViolatesIfPathLike = '*\teacher-web\src\*' }
)

foreach ($rule in $patternRules) {
  $pattern = $rule.Pattern
  $matches = Select-String -Path $searchTargets -Pattern $pattern -SimpleMatch -ErrorAction SilentlyContinue
  if (-not $matches) {
    Pass "No occurrences for pattern: '$pattern'"
    continue
  }

  $violations = @()
  foreach ($m in $matches) {
    $path = $m.Path.Replace('/', '\\')
    if ($path -like $rule.ViolatesIfPathLike) {
      $violations += $m
    }
  }

  if ($violations.Count -gt 0) {
    Fail "Forbidden import/reference pattern found: '$pattern'"
    $violations | Select-Object -First 10 | ForEach-Object {
      Write-Host "  - $($_.Path):$($_.LineNumber)" -ForegroundColor Yellow
    }
  } else {
    Pass "No violating imports for pattern: '$pattern'"
  }
}

if ($failed) {
  exit 1
}

Write-Host "Boundary checks passed." -ForegroundColor Green
