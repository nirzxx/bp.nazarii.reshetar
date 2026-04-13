param(
  [string]$BaseUrl = "http://127.0.0.1:4000",
  [string]$StudentEmail = "student1@techlearn.edu",
  [string]$StudentPassword = "student123",
  [string]$StudentRole = "student",
  [int]$SampleCourseId = 3,
  [int]$OtherUserId = 2
)

$ErrorActionPreference = 'Stop'

function Get-StatusCode {
  param(
    [Parameter(Mandatory = $true)][string]$Method,
    [Parameter(Mandatory = $true)][string]$Url,
    [hashtable]$Headers,
    [string]$Body,
    [string]$ContentType = 'application/json'
  )

  try {
    $params = @{
      Uri = $Url
      Method = $Method
      UseBasicParsing = $true
    }

    if ($Headers) { $params.Headers = $Headers }
    if ($Body) {
      $params.Body = $Body
      $params.ContentType = $ContentType
    }

    $response = Invoke-WebRequest @params
    return [int]$response.StatusCode
  } catch {
    if ($_.Exception.Response -and $_.Exception.Response.StatusCode) {
      return [int]$_.Exception.Response.StatusCode.value__
    }
    throw
  }
}

$script:results = @()
$script:failed = 0

function Assert-Status {
  param(
    [string]$Name,
    [int]$Actual,
    [int]$Expected
  )

  $ok = $Actual -eq $Expected
  if (-not $ok) { $script:failed++ }

  $script:results += [PSCustomObject]@{
    Test = $Name
    Expected = $Expected
    Actual = $Actual
    Passed = $ok
  }
}

Write-Output "Security smoke test started: $BaseUrl"

$studentLoginBody = @{
  email = $StudentEmail
  password = $StudentPassword
  role = $StudentRole
} | ConvertTo-Json

$studentLogin = Invoke-RestMethod -Uri "$BaseUrl/auth/login" -Method Post -ContentType 'application/json' -Body $studentLoginBody
if (-not $studentLogin.accessToken) {
  throw "Student login did not return accessToken"
}

$studentHeaders = @{ Authorization = "Bearer $($studentLogin.accessToken)" }

$status = Get-StatusCode -Method Patch -Url "$BaseUrl/courses/$SampleCourseId" -Body '{"title":"smoke-test"}'
Assert-Status -Name 'PATCH /courses/:id without token' -Actual $status -Expected 401

$status = Get-StatusCode -Method Patch -Url "$BaseUrl/courses/$SampleCourseId" -Headers $studentHeaders -Body '{"title":"smoke-test"}'
Assert-Status -Name 'PATCH /courses/:id as student' -Actual $status -Expected 403

$verifyBody = @{ courseId = $SampleCourseId; password = 'x' } | ConvertTo-Json
$status = Get-StatusCode -Method Post -Url "$BaseUrl/verify-password" -Body $verifyBody
Assert-Status -Name 'POST /verify-password without token' -Actual $status -Expected 401

$status = Get-StatusCode -Method Get -Url "$BaseUrl/enrollments/user/$OtherUserId" -Headers $studentHeaders
Assert-Status -Name 'GET /enrollments/user/:otherUserId as student' -Actual $status -Expected 403

$status = Get-StatusCode -Method Post -Url "$BaseUrl/courses/$SampleCourseId/lessons" -Headers $studentHeaders -Body '{"title":"L","content":"C"}'
Assert-Status -Name 'POST /courses/:id/lessons as student' -Actual $status -Expected 403

$script:results | Format-Table -AutoSize | Out-String | Write-Output

if ($script:failed -gt 0) {
  Write-Output "Security smoke test FAILED: $($script:failed) test(s) failed."
  exit 1
}

Write-Output 'Security smoke test PASSED.'
exit 0
