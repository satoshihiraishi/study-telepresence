#!/bin/bash
set -euo pipefail

echo "=== Telepresence 切断 ==="
telepresence quit -s 2>/dev/null || true

echo ""
echo "=== kind クラスタ削除 ==="
kind delete cluster --name telepresence-demo

echo ""
echo "=== クリーンアップ完了 ==="
