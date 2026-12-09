# ---------------------------------------------------------------
# Pity Planner: find your Warp history link
#
# What this does (and nothing else):
#   1. Reads the Star Rail log file to find where the game is installed.
#   2. Reads the game's web cache to find the most recent Warp history link.
#   3. Copies that link to your clipboard so you can paste it into the site.
#
# It does not change any files, install anything, or send anything anywhere.
# Open Warp > View Details in the game first so a fresh link is cached.
# ---------------------------------------------------------------

$ErrorActionPreference = 'Stop'

function Fail($message) {
    Write-Host ""
    Write-Host $message -ForegroundColor Red
    Write-Host ""
}

# 1. Find the game's log file (global version of the game)
$logFolder = Join-Path $env:USERPROFILE 'AppData\LocalLow\Cognosphere\Star Rail'
$logFiles = @('Player.log', 'Player-prev.log') |
    ForEach-Object { Join-Path $logFolder $_ } |
    Where-Object { Test-Path -LiteralPath $_ }

if (-not $logFiles) {
    Fail "Could not find the Star Rail log file. Open the game on this PC once, then try again."
    return
}

# 2. Find the game folder inside the log (looks like  D:/Games/Star Rail/StarRail_Data/)
$gameData = $null
foreach ($file in $logFiles) {
    $text = Get-Content -LiteralPath $file -Raw
    $match = [regex]::Match($text, '\w:/.{0,300}?/StarRail_Data/')
    if ($match.Success) { $gameData = $match.Value; break }
}

if (-not $gameData) {
    Fail "Could not find the game folder. Open the game, go to Warp > View Details, then try again."
    return
}

# 3. Find the newest web cache file
$webCaches = Join-Path $gameData 'webCaches'
if (-not (Test-Path -LiteralPath $webCaches)) {
    Fail "No web cache yet. In the game, open Warp > View Details, then try again."
    return
}

$cacheFile = Get-ChildItem -LiteralPath $webCaches -Recurse -File -Filter 'data_2' |
    Where-Object { $_.DirectoryName -like '*Cache_Data' } |
    Sort-Object LastWriteTime -Descending |
    Select-Object -First 1

if (-not $cacheFile) {
    Fail "No web cache yet. In the game, open Warp > View Details, then try again."
    return
}

# The game may be using the file, so read a temporary copy.
$copy = Join-Path $env:TEMP 'pity-planner-cache.tmp'
Copy-Item -LiteralPath $cacheFile.FullName -Destination $copy -Force
$cacheText = [System.IO.File]::ReadAllText($copy, [System.Text.Encoding]::GetEncoding('ISO-8859-1'))
Remove-Item -LiteralPath $copy -Force

# 4. Pick the newest Warp history link
$links = [regex]::Matches($cacheText, 'https://[^\x00-\x20"''<>\x7f-\xff]+?auth_appid=webview_gacha[^\x00-\x20"''<>\x7f-\xff]*') |
    ForEach-Object { $_.Value } |
    Where-Object { $_ -match 'authkey=' -and $_ -match 'game_biz=hkrpg' }

if (-not $links) {
    Fail "No Warp link found. In the game, open Warp > View Details, wait for it to load, then try again."
    return
}

$link = @($links)[-1]
Set-Clipboard -Value $link

Write-Host ""
Write-Host "Warp link copied to your clipboard!" -ForegroundColor Green
Write-Host "Go back to Pity Planner and paste it into the box (Ctrl + V)."
Write-Host ""
