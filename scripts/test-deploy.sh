#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."

PASS=0
FAIL=0
CLUSTER_NAME="telepresence-demo"

pass() { echo "  PASS: $1"; PASS=$((PASS + 1)); }
fail() { echo "  FAIL: $1"; FAIL=$((FAIL + 1)); }

wait_for_rollout() {
  local deployment=$1
  local timeout=${2:-120}
  kubectl rollout status deployment/"$deployment" --timeout="${timeout}s" >/dev/null 2>&1
}

check_response() {
  local url=$1
  local expected=$2
  local label=$3
  local response
  response=$(curl -sf --max-time 10 "$url" 2>/dev/null || echo "CURL_FAILED")
  if echo "$response" | grep -q "$expected"; then
    pass "$label"
  else
    fail "$label (expected: '$expected', got: '$response')"
  fi
}

echo "============================================"
echo "  統合テスト: 環境切り替えデプロイ"
echo "============================================"

# --- 前提チェック ---
echo ""
echo "--- 前提条件チェック ---"
if kind get clusters 2>/dev/null | grep -q "$CLUSTER_NAME"; then
  pass "kind クラスタ '$CLUSTER_NAME' が存在する"
else
  echo "  ERROR: kind クラスタが見つかりません。先に ./scripts/setup.sh を実行してください"
  exit 1
fi

if kubectl get deployment backend >/dev/null 2>&1; then
  pass "backend Deployment が存在する"
else
  fail "backend Deployment が存在しない"
fi

if kubectl get deployment frontend >/dev/null 2>&1; then
  pass "frontend Deployment が存在する"
else
  fail "frontend Deployment が存在しない"
fi

# --- テスト1: デフォルト環境 (cluster) ---
echo ""
echo "--- テスト1: デフォルト環境 (APP_VERSION=cluster) ---"

kubectl wait --for=condition=ready pod -l app=backend --timeout=60s >/dev/null 2>&1
kubectl wait --for=condition=ready pod -l app=frontend --timeout=60s >/dev/null 2>&1

check_response "http://localhost:30080" "Telepresence Demo" "frontend ページが表示される"
check_response "http://localhost:30080" '"version": "cluster"' "version が cluster になっている"

# --- テスト2: APP_VERSION を local に切り替え ---
echo ""
echo "--- テスト2: APP_VERSION=local に切り替え ---"

kubectl set env deployment/backend APP_VERSION=local
wait_for_rollout backend
kubectl wait --for=condition=ready pod -l app=backend --timeout=60s >/dev/null 2>&1
sleep 2

check_response "http://localhost:30080" '"version": "local"' "version が local に切り替わった"

# --- テスト3: APP_VERSION を staging に切り替え ---
echo ""
echo "--- テスト3: APP_VERSION=staging に切り替え ---"

kubectl set env deployment/backend APP_VERSION=staging
wait_for_rollout backend
kubectl wait --for=condition=ready pod -l app=backend --timeout=60s >/dev/null 2>&1
sleep 2

check_response "http://localhost:30080" '"version": "staging"' "version が staging に切り替わった"

# --- テスト4: ヘルスチェック ---
echo ""
echo "--- テスト4: ヘルスチェックエンドポイント ---"

BACKEND_POD=$(kubectl get pod -l app=backend -o jsonpath='{.items[0].metadata.name}')
HEALTH=$(kubectl exec "$BACKEND_POD" -- wget -qO- http://localhost:3001/api/health 2>/dev/null || echo "FAILED")
if echo "$HEALTH" | grep -q '"status":"ok"'; then
  pass "backend /api/health が ok を返す"
else
  # curl がない場合は kubectl port-forward で試す
  fail "backend /api/health (got: $HEALTH)"
fi

check_response "http://localhost:30080/health" '"status":"ok"' "frontend /health が ok を返す"

# --- テスト5: 元に戻す (cluster) ---
echo ""
echo "--- テスト5: APP_VERSION を cluster に戻す ---"

kubectl set env deployment/backend APP_VERSION=cluster
wait_for_rollout backend
kubectl wait --for=condition=ready pod -l app=backend --timeout=60s >/dev/null 2>&1
sleep 2

check_response "http://localhost:30080" '"version": "cluster"' "version が cluster に戻った"

# --- 結果サマリ ---
echo ""
echo "============================================"
echo "  結果: ${PASS} passed / ${FAIL} failed"
echo "============================================"

if [ "$FAIL" -gt 0 ]; then
  exit 1
fi
