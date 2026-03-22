# ========================================
#   ゲーム起動スクリプト
#   ダブルクリック厳禁 → start.bat から実行してください
# ========================================

$ErrorActionPreference = "Stop"
$gameDir = Join-Path $PSScriptRoot "game"

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  ゲーム起動中..." -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# ----------------------------------------
# 1. Node.js チェック & 自動インストール
# ----------------------------------------
function Install-NodeJS {
    Write-Host "Node.js が見つかりません。自動インストールを開始します..." -ForegroundColor Yellow
    Write-Host ""

    # winget が使えるか確認（Windows 10/11 標準搭載）
    if (-not (Get-Command winget -ErrorAction SilentlyContinue)) {
        Write-Host "【エラー】自動インストールに対応していない環境です。" -ForegroundColor Red
        Write-Host ""
        Write-Host "以下のURLから手動でインストールしてください：" -ForegroundColor White
        Write-Host "  https://nodejs.org/ja/" -ForegroundColor Green
        Write-Host ""
        Write-Host "インストール後、もう一度 start.bat をダブルクリックしてください。"
        Read-Host "Enterキーを押して終了"
        exit 1
    }

    Write-Host "Node.js (LTS) をインストールしています。数分かかる場合があります..." -ForegroundColor Yellow
    winget install OpenJS.NodeJS.LTS --silent --accept-source-agreements --accept-package-agreements

    # PATH を現在のセッションに反映
    $env:PATH = `
        [System.Environment]::GetEnvironmentVariable("PATH", "Machine") + ";" + `
        [System.Environment]::GetEnvironmentVariable("PATH", "User")

    if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
        Write-Host ""
        Write-Host "インストールは完了しましたが、PCの再起動が必要な場合があります。" -ForegroundColor Yellow
        Write-Host "再起動後、もう一度 start.bat をダブルクリックしてください。"
        Read-Host "Enterキーを押して終了"
        exit 1
    }

    Write-Host ""
    Write-Host "Node.js のインストールが完了しました！" -ForegroundColor Green
    Write-Host ""
}

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Install-NodeJS
}

$nodeVersion = node --version
Write-Host "Node.js $nodeVersion を確認しました。" -ForegroundColor Green

# ----------------------------------------
# 2. npm install（初回のみ）
# ----------------------------------------
$nodeModules = Join-Path $gameDir "node_modules"
if (-not (Test-Path $nodeModules)) {
    Write-Host ""
    Write-Host "初回セットアップ中（少し時間がかかります）..." -ForegroundColor Yellow
    Set-Location $gameDir
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Host ""
        Write-Host "【エラー】セットアップに失敗しました。" -ForegroundColor Red
        Write-Host "インターネット接続を確認して、もう一度 start.bat を試してください。"
        Read-Host "Enterキーを押して終了"
        exit 1
    }
    Write-Host "セットアップ完了！" -ForegroundColor Green
}

Set-Location $gameDir

# ----------------------------------------
# 3. ポート 5173 が使用中なら解放
# ----------------------------------------
$usedPort = Get-NetTCPConnection -LocalPort 5173 -ErrorAction SilentlyContinue
if ($usedPort) {
    Write-Host "ポート 5173 を解放しています..." -ForegroundColor Yellow
    $usedPort | Select-Object -ExpandProperty OwningProcess -Unique | ForEach-Object {
        Stop-Process -Id $_ -Force -ErrorAction SilentlyContinue
    }
    Start-Sleep -Seconds 1
}

# ----------------------------------------
# 4. ブラウザを少し待ってから開く
# ----------------------------------------
Start-Job -ScriptBlock {
    Start-Sleep -Seconds 3
    Start-Process "http://localhost:5173/"
} | Out-Null

# ----------------------------------------
# 5. Vite 開発サーバー起動
# ----------------------------------------
Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  ブラウザでゲームが開きます！" -ForegroundColor Cyan
Write-Host "  終了するには Ctrl+C を押してください" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

node node_modules\vite\bin\vite.js

Write-Host ""
Write-Host "サーバーを停止しました。"
