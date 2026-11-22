# Build + install the 3 Capacitor apps onto the connected Android device.
#
# Usage (from repo root):
#   .\install-to-phone.ps1            # build all 3 + install
#   .\install-to-phone.ps1 -Only donor
#
# Requires: Node 20+, JDK 21 (JAVA_HOME), Android SDK at %LOCALAPPDATA%\Android\Sdk
# The API URL each app uses comes from <app>\.env.local  ->  VITE_API_URL
# (phone reaches the PC over the hotspot LAN; `adb reverse` is broken on this device)
# The script refreshes VITE_API_URL with the PC's current LAN IP before building,
# so a DHCP/hotspot IP change cannot leave the apps pointing at a dead address.

param(
  [ValidateSet('all','aegis','donor','request')]
  [string]$Only = 'all',
  [switch]$SkipBuild
)

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$adb = "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe"
$env:JAVA_HOME = 'C:\Program Files\Eclipse Adoptium\jdk-21.0.13.9-hotspot'

$apps = @(
  @{ Dir = 'Aegis-Frontend';         Id = 'com.lifesaver.admin';   Name = 'Life Saver Admin' },
  @{ Dir = 'Donor-Frontend';         Id = 'com.lifesaver.donor';   Name = 'Life Saver Donor' },
  @{ Dir = 'Blood-Request-Frontend'; Id = 'com.lifesaver.request'; Name = 'Life Saver Blood Request' }
)
if ($Only -ne 'all') {
  $apps = $apps | Where-Object { $_.Dir -like "*$Only*" }
}

# --- device check -------------------------------------------------------
if (-not (Test-Path $adb)) { throw "adb not found at $adb" }
$devices = (& $adb devices | Select-Object -Skip 1 | Where-Object { $_.Trim() })
if (-not $devices) { throw "No Android device connected over USB (enable USB debugging)." }
Write-Host "Device: $devices" -ForegroundColor Cyan

# --- refresh the LAN API URL in each app's .env.local -------------------
$lanIp = (Get-NetIPConfiguration |
  Where-Object { $_.NetAdapter.Status -eq 'Up' -and $_.IPv4DefaultGateway } |
  Select-Object -First 1).IPv4Address.IPAddress
if (-not $lanIp) { throw "Could not detect the PC's LAN IPv4 address." }
$apiUrl = "http://${lanIp}:5000"
Write-Host "API URL for the phone: $apiUrl" -ForegroundColor Cyan

foreach ($a in $apps) {
  $envFile = Join-Path (Join-Path $root $a.Dir) '.env.local'
  if (Test-Path $envFile) {
    $content = [System.IO.File]::ReadAllText($envFile)
  } else {
    $content = "# Local machine API for on-device (Capacitor) testing.`r`n"
  }
  if ($content -match '(?m)^VITE_API_URL=') {
    $content = $content -replace '(?m)^VITE_API_URL=.*$', "VITE_API_URL=$apiUrl"
  } else {
    if ($content -and -not $content.EndsWith("`n")) { $content += "`r`n" }
    $content += "VITE_API_URL=$apiUrl`r`n"
  }
  [System.IO.File]::WriteAllText($envFile, $content, (New-Object System.Text.UTF8Encoding($false)))
}

foreach ($a in $apps) {
  $dir = Join-Path $root $a.Dir
  Write-Host "`n=== $($a.Name) ===" -ForegroundColor Cyan

  if (-not $SkipBuild) {
    Push-Location $dir
    npm run build
    if ($LASTEXITCODE -ne 0) { Pop-Location; throw "web build failed for $($a.Dir)" }
    npx cap sync android
    Push-Location android
    .\gradlew.bat assembleDebug --no-daemon
    $g = $LASTEXITCODE
    Pop-Location
    Pop-Location
    if ($g -ne 0) { throw "gradle build failed for $($a.Dir)" }
  }

  $apk = Join-Path $dir 'android\app\build\outputs\apk\debug\app-debug.apk'
  if (-not (Test-Path $apk)) { throw "APK not found: $apk" }
  # IMPORTANT: always target the primary profile (user 0) explicitly.
  # A bare `adb install` lands in whatever profile is in the foreground (this phone has
  # "System Clone" = user 10), so the icon never shows in the normal launcher.
  & $adb install --user 0 -r $apk
  # keep the cloned profile in sync too
  & $adb shell pm install-existing --user 10 $a.Id 2>&1 | Out-Null
  & $adb shell dumpsys package $a.Id | Select-String 'lastUpdateTime' | Select-Object -First 1
}

Write-Host "`nDone. API base is read from each app's .env.local (VITE_API_URL)." -ForegroundColor Green
Write-Host "Backend must be running on the PC:  cd Backend; npm start" -ForegroundColor Yellow
