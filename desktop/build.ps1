param([switch]$Test)
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
$cache=Join-Path (Split-Path -Parent $root) '.build\sticker-mask'
$sdk=Join-Path $cache 'webview2'
$package=Join-Path $cache 'webview2.zip'
$compiler=Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
New-Item -ItemType Directory -Path $cache -Force | Out-Null
if (!(Test-Path -LiteralPath $package)) {
    Invoke-WebRequest -Uri 'https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.3405.78/microsoft.web.webview2.1.0.3405.78.nupkg' -OutFile $package
}
if ((Get-FileHash -LiteralPath $package).Hash -ne 'D035807B2AABA871E8C014759626F566E96934E6CE6F0587056EE81D5228C373') {
    throw 'WebView2 SDK checksum mismatch'
}
if (!(Test-Path -LiteralPath "$sdk\lib\net462\Microsoft.Web.WebView2.Core.dll")) {
    Expand-Archive -LiteralPath $package -DestinationPath $sdk -Force
}
$output=if ($Test) { Join-Path $cache 'verify' } else { $root }
New-Item -ItemType Directory -Path $output -Force | Out-Null
foreach ($dll in @('lib\net462\Microsoft.Web.WebView2.Core.dll','lib\net462\Microsoft.Web.WebView2.WinForms.dll','runtimes\win-x64\native\WebView2Loader.dll')) {
    Copy-Item -LiteralPath (Join-Path $sdk $dll) -Destination $output -Force
}
Copy-Item -LiteralPath "$sdk\LICENSE.txt" -Destination "$output\WebView2-LICENSE.txt" -Force
Copy-Item -LiteralPath "$sdk\NOTICE.txt" -Destination "$output\WebView2-NOTICE.txt" -Force
$flags=@('/nologo','/optimize+','/target:winexe','/platform:x64','/codepage:65001',"/win32icon:$root\app\MASKIT.ico","/win32manifest:$PSScriptRoot\app.manifest","/out:$output\MASKIT.exe",'/r:System.Windows.Forms.dll','/r:System.Drawing.dll',"/r:$output\Microsoft.Web.WebView2.Core.dll","/r:$output\Microsoft.Web.WebView2.WinForms.dll")
if ($Test) { $flags+=@('/main:Verify',"$root\test\Verify.cs") }
& $compiler @flags "$PSScriptRoot\Maskit.cs"
if ($LASTEXITCODE -ne 0) {throw 'Compilation failed'}
Get-Item -LiteralPath "$output\MASKIT.exe" | Format-List FullName,Length,LastWriteTime
