# AGENTS.md

このドキュメントは、本リポジトリでAIコーディングエージェント（Codex CLI / Claude Code / Copilot 等）や人間の開発者が、一貫して安全・高品質に作業するための行動規範と運用ルールを定めます。各スタックの詳細は該当ディレクトリの `AGENTS.md` からたどります。

## 適用範囲と優先順位

- スコープ: 本ファイルは配置ディレクトリ（リポジトリルート）配下の全ツリーに適用されます。
- 優先順位: 直接のユーザー/開発者指示 > より深い階層の AGENTS.md > 本ファイル（ルート AGENTS.md）。
- 各階層の `AGENTS.md` を正本とする。複数の領域にまたがる変更では、該当する各ガイドを読む。

## 共通ルール（全エージェント共通）

- 言語: 回答・説明・コミットメッセージは原則として日本語。
- 変更は最小限・局所的に。無関係なリファクタや抱き合わせ変更は避ける。
- `.gitignore` 厳守。`git add -f` 等による強制追加は禁止。除外対象（`node_modules/`、ビルド成果物、`.env*`、`.vscode/settings.json` 他）をコミットしない。
- 機密情報を生成・記録・開示しない。環境差異に依存する値は環境変数で扱う。
- ライセンスや著作権ヘッダーを無断で追加しない。
- 破壊的操作（大規模削除、履歴改変等）は明示の依頼がない限り実施しない。

## 作業プロセス

- プレアンブル: まとまった処理単位ごとに「今から何をするか」を 1–2 文で簡潔に共有。
- 計画管理: マルチステップ作業は `update_plan` など利用できる計画管理機能で短い TODO を管理（常に 1 つが `in_progress`）。
- 変更適用: `apply_patch` で最小差分パッチを作成。不要なファイル変更や整形だけの差分は避ける。
- 検証: 変更範囲に応じてビルド/テスト/リンタを実行し、失敗の早期発見を優先。
- 出力スタイル: 箇条書き中心、コマンド/パス/識別子はバッククォート。過剰な装飾や長文は避ける。

## セキュリティ / 承認

- スキルの指定やツールの利用許可だけで、外部保存・送信・公開・本番変更の承認を得たとは扱わない。自動保存を含め、本人が明示的に承認した対象・内容・範囲を守り、同じ範囲は承認を取り直さない。
- 作業用ブランチで検証し、レビューと承認を経てPRで `main` に取り込む。Issue作成・更新、push、PR、マージ、本番反映は承認された範囲で行う。

- 秘密情報（鍵・トークン・パスワード・顧客データ等）は扱わない/生成しない/露出しない。
- ネットワークアクセスや破壊的変更が必要な操作は、事前に根拠・影響・ロールバック方針を提示し、承認を得てから実行。
- ハーネスのサンドボックス/承認ポリシーに従い、制約下で代替手段を検討。

## リポジトリ概要（要点）

- フロントエンド: Next.js 15 + TypeScript、Sass(CSS Modules)、App Router、SSR/SPA ハイブリッド、Zod、Storybook。MUI は原則アイコンのみ使用。
- バックエンド: Go + Gorilla Mux、sqlx、MySQL、S3 画像保存（UUID）、Railway デプロイ、golang-migrate によるスキーマ管理。
- インフラ: OpenTofu による AWS / Railway / Amplify 管理と運用系 Lambda。

## リポジトリ構成

ハンドメイドアクセサリー作家「とこりり」の商品販売サイト（`tocoriri.com`）です。

```text
tocoriri/
├── frontend/   # Next.js アプリ
├── backend/    # Go API
└── infra/      # 定期実行タスクなどの IaC
```

## ローカル開発

### 全体起動

```bash
docker-compose up
```

起動対象:

- フロントエンド: `http://localhost:3000`
- バックエンド API: `http://localhost:8080`
- MySQL: `localhost:3306`
- MinIO: `http://localhost:9000`

### 補足

- backend のローカル開発では `backend/.env` を利用する
- Docker 構成には `db` / `migrate` / `minio` / `api` / `frontend` が含まれる
- ローカルでも S3 互換ストレージを使った検証ができる

## アーキテクチャの要点

### frontend

- App Router ベースの SSR / SPA ハイブリッド
- 公開サイトと管理画面を同一アプリ内で運用
- Storybook / Vitest を使った UI 品質管理

### backend

- フレームワークに依存しすぎない Go + Gorilla Mux
- `domain / usecase / interface / infra` で責務分離
- `internal/app/di` を Composition Root として依存関係を集約
- product は Query / Command を分離
- S3 / Slack / Creema 連携を usecase から抽象化

### infra

- OpenTofu による本番インフラ管理
- フロントエンド warmup 用 Lambda
- API ヘルスチェック用 Lambda
- セキュリティ監視用 Lambda

## 主要機能

- 商品管理（CRUD）
- 商品画像アップロード
- CSV による商品データ入出力
- Creema 商品情報を使った複製補助
- 管理者ログイン / セッション認証
- お問い合わせ保存 + Slack 通知
- 動的 OGP を含む SEO 対応

## デプロイ / 運用

- フロントエンド: AWS Amplify
- バックエンド: Railway
- 商品画像: AWS S3
- お問い合わせ通知: Slack
- 定期実行: AWS Lambda + EventBridge

- コンテンツや UI 文言は日本語で書く。
- 大きな構成変更の前に該当領域のガイドと関連する設計資料を確認する。

## ディレクトリ別の要点

### frontend/

- Sass は `@use` を使用。`next.config.ts` の `sassOptions.prependData` と重複読み込み禁止。
- CSS クラスはケバブケース。CSS Modules の参照は `styles['class-name']` 形式。
- MUI は基本的にアイコンのみ使用。UI コンポーネントは自前実装を優先。
- 型安全: `useState<Type>()` で型明示。Zod + React Hook Form でスキーマ検証。
- SEO: `generateMetadata` を活用。`app/admin/` 配下は必ず `noindex, nofollow`。
- インポート順序は perfectionist/sort-imports に準拠する。
- UI部品を新設・変更したら Storybook を追加・更新する。旧部品を削除したら、専用ストーリーとスタイル、ガイドの記載も整理する。
- 主要な画面遷移やフォーム送信など、画面・APIをまたぐ動作を変更したら、CIで再実行できるPlaywright E2Eを追加・更新する。テスト層と実行方法は [frontend/DEVELOPMENT.md](frontend/DEVELOPMENT.md) を参照。

参照: `frontend/DEVELOPMENT.md`

### backend/

- 既存の構造（domain/usecase/interface/infra）に準拠。新規フレームワーク導入は避ける。
- エラーハンドリングと HTTP ステータスの整合性を重視。構造化ログを推奨。
- マイグレーションは golang-migrate。S3 連携/UUID 前提を崩さない。

参照: `backend/DEVELOPMENT.md`

### infra/

- フロー: `plan → review → apply → 検証` を厳守。State 管理の健全性を保つ。
- 環境分離（development / production）、最小権限、暗号化、ネットワーク分離、コスト最適化。

参照: `infra/DEVELOPMENT.md`

## ローカル実行/検証コマンド（代表）

- ルート / Docker
  - `docker-compose up`
- frontend
  - `pnpm install` / `pnpm dev` / `pnpm build` / `pnpm lint` / `pnpm test` / `pnpm test-e2e` / `pnpm sb`
- backend
  - `sh ./docker/api/script/local/command.sh` / `go run ./cmd/api` / `go build -o ./bin/main ./cmd/api`
- infra
  - `infra/lambda/` で `pnpm install` / `pnpm build`。`infra/opentofu/` の本番 state 操作は事前承認を得てから行う。

詳細は各領域の開発ガイドを参照。

## 禁止事項・要承認事項

- 禁止
  - `.gitignore` 対象のコミット、`git add -f` による強制追加。
  - 機密情報の生成・記録・露出。大規模な破壊的変更や履歴改変。
  - 安易な依存の大規模更新、MUI の乱用（frontend）。
- 要承認
  - 依存のメジャー更新、破壊的スキーマ変更、SEO/運用に影響する設定変更。
  - インフラコスト/構成に影響を与える変更。ネットワークアクセスを伴う操作。

## 変更提案の出し方（PR テンプレ）

- 目的/背景
- 変更点（要点箇条書き）
- 影響範囲（UI/SEO/DB/インフラ）
- 検証手順（実行コマンドと観点）
- リスクとロールバック
- 参照資料（関連する AGENTS.md 節、Issue など）

## 参考

- フロントエンド: `frontend/AGENTS.md`
- バックエンド: `backend/AGENTS.md`
- インフラ: `infra/AGENTS.md`
- GitHub Issue と PR の進行: `.codex/skills/github-issue-pr-workflow/SKILL.md`
