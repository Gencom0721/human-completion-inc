[CmdletBinding()]
param(
 [ValidateSet('detect','build','render','import','all','validate')][string]$Task='detect',
 [string]$BlenderPath='',[string]$InputFile='',[string]$Views='front,right,back,iso,game,solid,wire',[int]$Size=900,[int]$Samples=12,[string]$Device='AUTO',[float]$TargetHeight=4.5
)
$ErrorActionPreference='Stop'
$Project=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
$Config=Join-Path $Project 'local/blender.json'
$Candidates=New-Object 'System.Collections.Generic.List[string]'
if ($BlenderPath) {$Candidates.Add($BlenderPath)}
if ($env:BLENDER_EXE) {$Candidates.Add($env:BLENDER_EXE)}
if (Test-Path -LiteralPath $Config){$Candidates.Add((Get-Content -LiteralPath $Config -Raw -Encoding utf8 | ConvertFrom-Json).executable)}
$command=Get-Command blender.exe -ErrorAction SilentlyContinue
if($command){$Candidates.Add($command.Source)}
foreach($drive in (Get-PSDrive -PSProvider FileSystem)){
 foreach($path in 'SteamLibrary/steamapps/common/Blender','Steam/steamapps/common/Blender','Program Files (x86)/Steam/steamapps/common/Blender'){
  $Candidates.Add((Join-Path $drive.Root "$path/blender.exe"))
 }
 foreach($dir in (Get-ChildItem -LiteralPath (Join-Path $drive.Root 'Program Files/Blender Foundation') -Directory -ErrorAction SilentlyContinue | Sort-Object Name -Descending)){$Candidates.Add((Join-Path $dir.FullName 'blender.exe'))}
}
$Blender=$Candidates | Where-Object { Test-Path -LiteralPath $_ -PathType Leaf } | Select-Object -First 1
if(-not $Blender){throw 'Blender not found. Specify -BlenderPath or BLENDER_EXE.'}
$Blender=(Get-Item -LiteralPath $Blender).FullName
New-Item -ItemType Directory -Force -Path (Join-Path $Project 'local') | Out-Null
@{executable=$Blender} | ConvertTo-Json | Set-Content -LiteralPath $Config -Encoding utf8
function Invoke-AssetStep([string]$scriptFile,[string[]]$paramsList){
 $script=Join-Path $Project $scriptFile
 Write-Host "Blender / $scriptFile"
 & $Blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python $script -- --root $Project @paramsList
 if($LASTEXITCODE -ne 0){throw "Blender failed during $scriptFile ($LASTEXITCODE)"}
}
if($Task -in 'detect','all'){Invoke-AssetStep 'tools/blender/probe.py' @()}
if($Task -in 'build','all'){Invoke-AssetStep 'art/blender/scripts/incubator.py' @()}
if($Task -in 'import'){
 if(!(Test-Path -LiteralPath $InputFile -PathType Leaf)){throw 'Pass a valid -InputFile for import.'}
 Invoke-AssetStep 'tools/blender/import_asset.py' @('--source',(Get-Item -LiteralPath $InputFile).FullName,'--height',$TargetHeight.ToString([Globalization.CultureInfo]::InvariantCulture))
}
if($Task -in 'render','all'){Invoke-AssetStep 'tools/blender/render.py' @('--views',$Views,'--size',"$Size",'--samples',"$Samples",'--device',$Device)}
if($Task -in 'validate','all'){Invoke-AssetStep 'tools/validation/roundtrip.py' @()}
