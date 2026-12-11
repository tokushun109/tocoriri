## サイト概要

ハンドメイドアクセサリー作家 **とこりり** の作品紹介・販売サイトです。
公開サイトとして運用しつつ、個人開発のポートフォリオとしても「設計」「保守性」「実運用を意識した実装」を示せる構成にしています。

## URL

<https://tocoriri.com>

## このリポジトリで重視していること

- 単なる LP ではなく、`frontend / backend / infra` を分離したフルスタック構成
- 実運用しやすい管理画面と、更新効率を上げる運用機能
- 一度作って終わりではなく、継続的に保守しやすいアーキテクチャ
- ローカルでも本番に近い構成を再現できる開発環境

## プロジェクト構成

```text
tocoriri/
├── frontend/          # Next.js フロントエンド
├── backend/           # Go REST API
└── infra/             # OpenTofu によるインフラと Lambda 運用コード
```

## 技術スタック

### frontend

- Next.js 15 + TypeScript
- App Router による SSR / SPA ハイブリッド構成
- Sass（CSS Modules）
- React Hook Form + Zod
- Storybook / Vitest / Testing Library

### backend

- Go 1.25
- Gorilla Mux
- sqlx + MySQL
- golang-migrate
- AWS S3
- Slack Incoming Webhooks

### infra

- OpenTofu
- AWS Lambda
- EventBridge

## 実装上の強み

### 1. 管理画面まで含めて自作

- 商品、カテゴリ、タグ、販売サイトなどの CRUD を管理画面から操作可能
- 管理者ログイン、セッション管理、管理者権限チェックを実装
- CSV による商品データのエクスポート / インポートに対応

### 2. 商品運用を楽にする機能を実装

- Creema の商品ページをもとに、商品情報を複製する補助機能を実装
- 商品画像は S3 に保存し、UUID ベースで管理
- カルーセル用の表示データやカテゴリ別一覧など、公開側で使いやすい API を用意

### 3. 自作コンポーネントを軸にしたフロントエンド実装

- 主要な UI コンポーネントの大体を自作し、デザインと振る舞いを細かく調整
- `components` と `features` を分け、画面単位ではなく再利用可能な部品として設計
- 公開サイトと管理画面を同一アプリ内で運用し、機能追加や改修を一元管理
- Next.js 15 + App Router により、SEO と操作性を両立しやすい構成
- Storybook / Vitest / Testing Library により、UI の確認と品質管理を継続しやすい

### 4. DDD / Clean Architecture を前提にしたバックエンド設計

- DDD / Clean Architecture を意識して責務を分離
- `domain` / `usecase` / `interface` / `infra` のレイヤを分割
- `internal/app/di` に Composition Root を置き、依存関係を集約
- product は Query / Command を分離し、読み取りと更新の責務を整理

### 5. 実運用を意識した安全性

- 管理系 API は認証・管理者権限・Origin 検証を組み合わせて保護
- お問い合わせを保存した後、運営担当者に Slack で通知
- スキーマ変更は golang-migrate で履歴管理

### 6. ローカル再現性の高い開発環境

- `docker-compose` で frontend / backend / MySQL をまとめて起動可能
- ローカルでは MinIO を使って S3 互換ストレージも再現
- migrate コンテナを分離し、マイグレーションの適用フローも本番に寄せている

## ディレクトリ別の概要

### `frontend/`

- 公開サイトと管理画面を含む Next.js アプリケーション
- レスポンシブ対応、動的 OGP、適度なアニメーションを実装
- コンポーネント設計と Storybook によって UI を管理しやすく整理

### `backend/`

- フレームワークに依存しすぎない Go 製 REST API
- 商品、画像、作家情報、問い合わせ、認証などの API を提供
- 外部連携（S3 / Slack / Creema）を usecase から抽象化して組み込み

### `infra/`

- OpenTofu で AWS / Railway / Amplify の本番インフラを管理
- フロントエンドの warmup と、バックエンドのヘルスチェックを自動化

## 品質面

- frontend は TypeScript と ESLint による静的検証に加え、Storybook とテストで UI 品質を確認
- backend はドメイン・ユースケース・HTTP 層を含めてテストを整備
- マイグレーションファイルを継続的に積み上げ、スキーマ変更履歴を管理
- AI を補助的に活用しつつ、設計判断と最終レビューは手動で実施

## 開発コマンド

### ルート

```bash
docker-compose up
```

### frontend

`cd frontend` のうえで、用途に応じて以下を実行します。

- 依存関係のインストール: `pnpm install`
- 開発サーバー起動: `pnpm dev`
- 本番ビルド: `pnpm build`
- Lint 実行: `pnpm lint`
- テスト実行: `pnpm test`

### backend

`cd backend` のうえで、用途に応じて以下を実行します。

- 起動: `go run ./cmd/api`
- ビルド確認: `go build ./...`
- テスト実行: `go test ./...`

#### お問い合わせの Slack 通知

指定の Slack チャンネルにひも付く Incoming Webhook を使います。ローカルの `backend/.env` と Railway の API サービスに、同じ通知先とメンション対象を設定します。[Slack の Webhook 設定手順](https://docs.slack.dev/messaging/sending-messages-using-incoming-webhooks/)

| 変数 | ローカル | Railway 本番 |
| --- | --- | --- |
| `CONTACT_SLACK_WEBHOOK_URL` | 指定チャンネルの Webhook URL | ローカルと同じ URL |
| `CONTACT_SLACK_MENTION_USER_IDS` | チャンネルに参加している担当者2名の Slack ユーザー ID をカンマ区切りで指定 | ローカルと同じ ID |
| `ENV` | `local` | `production` |
| `CLIENT_URL` | `http://localhost:3000` | `https://tocoriri.com` |

通知の先頭に `【local】` または `【production】` が付き、問い合わせ本文を最大120文字表示します。本文が長い場合は末尾に `…` を付けます。本文の下には、各環境の `CLIENT_URL` を使った管理画面の URL を表示します。Webhook URL は Railway のシークレット変数に設定します。問い合わせを送信した方への自動返信メールは現在停止しています。

### infra

OpenTofu の操作は `cd infra/opentofu` のうえで行います。

- 初期化: `tofu init -reconfigure -backend-config=backend.hcl`
- 差分確認: `tofu plan -var-file=production.tfvars`
- 適用: `tofu apply -var-file=production.tfvars`

Lambda のコードは `cd infra/lambda` のうえで `pnpm install && pnpm build` を実行します。
生成した ZIP を AWS CLI で対象関数へ更新します。インフラ設定の変更は OpenTofu の `plan` を確認してから適用します。

## インフラ構成

```mermaid
graph TD
    User[ユーザー]
    Slack[Slack]

    Amplify[AWS Amplify<br/>Next.js]

    subgraph Railway[Railway]
        API[Go REST API]
        MySQL[(MySQL)]
    end

    S3[AWS S3<br/>商品画像保存]
    Warmup[Lambda<br/>フロントエンド warmup]
    Health[Lambda<br/>API health check]
    OpenTofu[OpenTofu]

    User --> Amplify
    Amplify --> API
    API --> MySQL
    API --> S3
    API --> Slack

    Warmup --> Amplify
    Health --> API
    OpenTofu --> Warmup
    OpenTofu --> Health

    classDef frontend fill:#b3e5fc
    classDef backend fill:#ffcc80
    classDef infra fill:#c8e6c9
    classDef external fill:#fff9c4

    class Amplify frontend
    class API,MySQL backend
    class S3,Warmup,Health,OpenTofu infra
    class Slack external
```
