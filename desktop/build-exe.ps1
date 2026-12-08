$ErrorActionPreference = 'Stop'

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$RootDir = (Resolve-Path (Join-Path $ScriptDir '..\..')).Path
$HtmlSource = Join-Path $RootDir '完整应用-双击打开.html'
$OutExe = Join-Path $RootDir '光伏工程计算工具箱.exe'

if (-not (Test-Path -LiteralPath $HtmlSource)) {
    throw "未找到内嵌网页源文件: $HtmlSource"
}

# 1. Ensure Microsoft.Web.WebView2 1.0.4370.26 NuGet package is cached under 源代码\desktop\packages\
$Wv2Version = '1.0.4370.26'
$PackagesDir = Join-Path $ScriptDir 'packages'
$PkgDir = Join-Path $PackagesDir "Microsoft.Web.WebView2.$Wv2Version"
$Wv2Include = Join-Path $PkgDir 'build\native\include'
$Wv2LibDir = Join-Path $PkgDir 'build\native\x64'
$Wv2Header = Join-Path $Wv2Include 'WebView2.h'
$Wv2StaticLib = Join-Path $Wv2LibDir 'WebView2LoaderStatic.lib'

if (-not ((Test-Path -LiteralPath $Wv2Header) -and (Test-Path -LiteralPath $Wv2StaticLib))) {
    Write-Host "[1/4] Downloading Microsoft.Web.WebView2 $Wv2Version NuGet package..."
    New-Item -ItemType Directory -Path $PackagesDir -Force | Out-Null
    $NupkgZip = Join-Path $PackagesDir "Microsoft.Web.WebView2.$Wv2Version.zip"
    $NugetUrl = "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$Wv2Version/microsoft.web.webview2.$Wv2Version.nupkg"
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    Invoke-WebRequest -Uri $NugetUrl -OutFile $NupkgZip -UseBasicParsing
    if (Test-Path -LiteralPath $PkgDir) {
        Remove-Item -LiteralPath $PkgDir -Recurse -Force
    }
    Expand-Archive -LiteralPath $NupkgZip -DestinationPath $PkgDir -Force
    Remove-Item -LiteralPath $NupkgZip -Force
} else {
    Write-Host "[1/4] Using cached Microsoft.Web.WebView2 $Wv2Version."
}

if (-not (Test-Path -LiteralPath $Wv2Header)) {
    throw "Missing WebView2.h at $Wv2Header"
}
if (-not (Test-Path -LiteralPath $Wv2StaticLib)) {
    throw "Missing WebView2LoaderStatic.lib at $Wv2StaticLib"
}

# 2. Locate Visual Studio BuildTools / vcvars64.bat
$VsWhere = "${env:ProgramFiles(x86)}\Microsoft Visual Studio\Installer\vswhere.exe"
$VcVars64 = $null
if (Test-Path -LiteralPath $VsWhere) {
    $VsInstall = & $VsWhere -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath | Select-Object -First 1
    if ($VsInstall) {
        $Candidate = Join-Path $VsInstall 'VC\Auxiliary\Build\vcvars64.bat'
        if (Test-Path -LiteralPath $Candidate) {
            $VcVars64 = $Candidate
        }
    }
}
if (-not $VcVars64) {
    $Fallbacks = @(
        "${env:ProgramFiles(x86)}\Microsoft Visual Studio\2022\BuildTools\VC\Auxiliary\Build\vcvars64.bat",
        "${env:ProgramFiles}\Microsoft Visual Studio\2022\Community\VC\Auxiliary\Build\vcvars64.bat",
        "${env:ProgramFiles}\Microsoft Visual Studio\2022\Professional\VC\Auxiliary\Build\vcvars64.bat",
        "${env:ProgramFiles}\Microsoft Visual Studio\2022\Enterprise\VC\Auxiliary\Build\vcvars64.bat"
    )
    $VcVars64 = $Fallbacks | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
}
if (-not $VcVars64) {
    throw "未找到 vcvars64.bat (Visual Studio C++ x64 工具链)。"
}

# 3. Stage HTML to ASCII build/app.html so rc.exe avoids any codepage path issues
$BuildDir = Join-Path $ScriptDir 'build'
New-Item -ItemType Directory -Path $BuildDir -Force | Out-Null
$StagedHtml = Join-Path $BuildDir 'app.html'
Copy-Item -LiteralPath $HtmlSource -Destination $StagedHtml -Force

$ResFile = Join-Path $BuildDir 'resource.res'
$ObjFile = Join-Path $BuildDir 'main.obj'
$TempExe = Join-Path $BuildDir 'pvtoolbox.exe'

Write-Host "[2/4] Compiling resources with rc.exe..."
Write-Host "[3/4] Compiling & linking main.cpp with cl.exe (static CRT /MT + WebView2LoaderStatic.lib)..."

$RelInclude = "packages\Microsoft.Web.WebView2.$Wv2Version\build\native\include"
$RelLibDir = "packages\Microsoft.Web.WebView2.$Wv2Version\build\native\x64"

$CmdScript = @"
@echo off
call "$VcVars64" >nul
if errorlevel 1 exit /b 1
rc.exe /nologo /fo build\resource.res resource.rc
if errorlevel 1 exit /b 1
cl.exe /nologo /utf-8 /O2 /EHsc /MT /std:c++17 /DUNICODE /D_UNICODE /W3 /I"$RelInclude" main.cpp build\resource.res /Fo:build\main.obj /Fe:build\pvtoolbox.exe /link /SUBSYSTEM:WINDOWS /LIBPATH:"$RelLibDir" WebView2LoaderStatic.lib user32.lib gdi32.lib ole32.lib oleaut32.lib shlwapi.lib dwmapi.lib advapi32.lib shell32.lib
if errorlevel 1 exit /b 1
"@

$CmdPath = Join-Path $BuildDir 'compile.cmd'
[System.IO.File]::WriteAllText($CmdPath, $CmdScript, [System.Text.Encoding]::ASCII)

Push-Location $ScriptDir
try {
    & cmd.exe /c "build\compile.cmd"
    if ($LASTEXITCODE -ne 0) {
        throw "Native build failed with exit code $LASTEXITCODE"
    }
} finally {
    Pop-Location
}

Write-Host "[4/4] Deploying output executable..."
Copy-Item -LiteralPath $TempExe -Destination $OutExe -Force

$ExeInfo = Get-Item -LiteralPath $OutExe
$SizeKB = [Math]::Round($ExeInfo.Length / 1KB, 1)
$SizeMB = [Math]::Round($ExeInfo.Length / 1MB, 2)
Write-Host "Build succeeded: $($ExeInfo.FullName) ($($ExeInfo.Length) bytes | ${SizeKB} KB / ${SizeMB} MB)"
