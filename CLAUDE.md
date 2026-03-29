# study-telepresence

kind + Telepresence を使ったローカル Kubernetes 開発のサンプルプロジェクト。

## プロジェクト構成

- `backend/` - Express.js バックエンド API (port 3001)
- `frontend/` - Express.js フロントエンド (port 3000) → backend を呼び出す
- `k8s/` - Kubernetes マニフェスト (Deployment + Service)
- `scripts/` - セットアップ・インターセプト・クリーンアップ用スクリプト
- `kind-config.yaml` - kind クラスタ設定 (NodePort 30080)

## 環境構築

```bash
# クラスタ作成 + デプロイ
./scripts/setup.sh

# クラスタ削除
./scripts/teardown.sh
```

## Telepresence ワークフロー

```bash
# クラスタに接続 + backend インターセプト
./scripts/intercept.sh

# 手動操作
telepresence connect                          # クラスタ接続
telepresence intercept backend --port 3001:3001  # インターセプト開始
telepresence leave backend                    # インターセプト停止
telepresence quit                             # 切断
```

## 開発時の注意

- Docker イメージタグは `*:local` を使用。kind load でクラスタにロードする
- frontend は環境変数 `BACKEND_URL` で backend の URL を指定 (デフォルト: `http://backend:3001`)
- backend は環境変数 `APP_VERSION` でバージョンを切り替え可能 (cluster / local)
- NodePort 30080 で frontend にアクセス可能
