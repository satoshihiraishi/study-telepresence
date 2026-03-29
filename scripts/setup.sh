#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."

echo "=== 1. kind クラスタ作成 ==="
kind create cluster --config kind-config.yaml

echo ""
echo "=== 2. Docker イメージビルド ==="
docker build -t backend:local ./backend
docker build -t frontend:local ./frontend

echo ""
echo "=== 3. イメージを kind にロード ==="
kind load docker-image backend:local --name telepresence-demo
kind load docker-image frontend:local --name telepresence-demo

echo ""
echo "=== 4. Kubernetes マニフェスト適用 ==="
kubectl apply -f k8s/

echo ""
echo "=== 5. Pod 起動待ち ==="
kubectl wait --for=condition=ready pod -l app=backend --timeout=120s
kubectl wait --for=condition=ready pod -l app=frontend --timeout=120s

echo ""
echo "=== セットアップ完了 ==="
echo "Frontend: http://localhost:30080"
echo ""
kubectl get pods
