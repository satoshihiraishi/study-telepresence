#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."

echo "=== Telepresence: クラスタに接続 ==="
telepresence connect

echo ""
echo "=== クラスタ内 DNS 確認 ==="
curl -s http://backend:3001/api/hello | python3 -m json.tool

echo ""
echo "=== backend サービスをインターセプト ==="
echo "ローカルの backend (port 3001) にトラフィックが転送されます"
echo ""
echo "先にローカルで backend を起動してください:"
echo "  cd backend && npm install && APP_VERSION=local npm start"
echo ""

read -p "ローカル backend 起動済み? (y/n): " answer
if [ "$answer" = "y" ]; then
  telepresence intercept backend --port 3001:3001
  echo ""
  echo "=== インターセプト開始 ==="
  echo "http://localhost:30080 にアクセスすると、ローカルの backend が応答します"
  echo ""
  echo "インターセプト停止: telepresence leave backend"
  echo "切断: telepresence quit"
fi
