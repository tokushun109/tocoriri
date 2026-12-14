# サイト監視を非公開Slack「サイト監視」に集約する手順

#1074 の切り替えはマージと別に行う。各段階で対象環境・費用・権限を確認し、plan → レビュー → 承認後のapply → 検証の順で進める。開発と本番は別の接続先・state・認証情報を使用する。既存の毎時関数名は環境共通なので、開発テストで本番アカウントを使わない。

## 通知先と権限

1. Slackで同名チャンネル、利用プラン、アプリ枠、インストール権限を確認する。承認後に非公開・外部共有なしのチャンネルを用意し、運用担当だけに限定する。管理APIの専用Incoming WebhookとAWS連携の宛先をIDで照合する。問い合わせや発送の通知は変更しない。
2. [AWSの手順](https://docs.aws.amazon.com/chatbot/latest/adminguide/slack-setup.html)に沿って対象ワークスペースを承認し、非公開チャンネルにAmazon Qを招待する。site_monitor_slack に slack_team_id と slack_channel_id を指定する。初期値では専用SNSとSlack連携を準備し、アラームを作らない。SNSの購読はAmazon Qだけとし、メール・SMS・LINE・他チャンネルへの転送がないことを確認する。チャンネルロールには操作権限を付けず、ガードレールでコマンドを拒否する。初回のサービスリンクロール作成権限も確認する。
3. Lambda、CloudWatch（最大3アラーム）、ログ、SNS、Railwayの利用増とSlackの契約を確認する。以前の月約60円は概算で、実額は未確認。state は環境変数を含み得るため閲覧を制限する。秘密や実際のURLをGit・通知・作業ログへ書かない。

## 毎時確認を先に切り替える

- infra/lambda で pnpm type-check、pnpm test、pnpm build を実行する。dist/health-check/archive.zip を既存のアーカイブバケットの新しい固有キーに配置する。現在のコードの保存先・ハッシュ・設定の復元方法を確認する。旧コードとLINE設定を残す。
- health_enabled=true にし、health_actions=false のままアラームを準備する。既存の毎時実行は日本時間6〜20時。初回OKやテスト通知も含め宛先と内容の承認を得る。稼働中の障害がないことを確認し、health_actions=true にして、承認済みの模擬状態変更（CloudWatch SetAlarmState の ALARM → OK）で履歴とSlack到達を確認する。実障害を起こさない。未達なら切り替えを中止する。
- 既存関数はコードと環境変数が ignore_changes 対象。OpenTofuだけでは更新されない。旧設定を保持して API_HEALTH_URL（対象APIのHTTPS /api/health_check）を追加し、設定反映後に Lambda UpdateFunctionCode で新しいS3キーを指定する。更新完了とハッシュを照合する。正常応答と次の定時実行を確認する。安定後にこの関数だけから旧LINE設定を外す。共用トークンや別用途のアカウントは削除しない。
- 失敗時は旧設定を復元してから直前のZIPへ戻し、旧経路の稼働を確認する。health_actions を止め、欠測期間と重複を記録する。

## 監査の開始に合わせて毎分確認を追加する

- dist/security-monitor/archive.zip を同じバケットの tku/security-monitor/ 配下の固有キーに置く。security_monitor に archive_key と enabled=false を指定する。probeだけを用意し、[監査の導入手順](../../backend/docs/security-monitoring.md)に従い環境変数を設定する。
- 監査のみの開始後に enabled=true とする。probe_actions=false で毎分の成功と2アラームのOKを確認し、異常があれば先に調査する。通知を有効にしても既存の異常は再通知されない。承認後に probe_actions=true とし、模擬異常・復旧と管理API経由の到達を照合する。停止時は probe_actions を無効化し、必要に応じて enabled=false に戻す。毎時確認は維持する。

## 判定と未達時の確認

- health と probe は Lambda Errors の1分合計が1以上で異常。欠測時は状態を維持する。正常時の毎分投稿はない。毎時確認の実行自体の欠測は対象外。
- missing は probe の Invocations が1未満の1分枠を3回評価する。欠測は異常扱い。評価範囲や配信遅延により3分ちょうどの通知は保証しない。OKは実行再開だけを示す。probe の結果も確認する。
- 開発環境で承認後、模擬APIの失敗 → 定期実行停止 → 失敗のまま再開 → 正常応答を試す。probe の異常が欠測中も続き、再開で missing だけがOKになり、正常応答後に probe がOKになることを確認する。非同期再試行・複数アラームによる重複は環境、アラーム名、時刻で照合する。
- Slack障害時の予備通知はない。CloudWatchのアラーム履歴とLambdaメトリクス、SNSの配信成功・失敗件数、Amazon Qのエラーログ、管理APIの監査・配信記録を確認する。AWS側の成功だけでは閲覧先への到達を証明できない。復旧後は未達期間を照合し、承認済みのテストで両経路を再確認する。
