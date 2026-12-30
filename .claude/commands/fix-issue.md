---
allowed-tools: Task, Bash(git add:*), Bash(gh *)
description: "Issue 番号を受け取り、修正 → commit → push → PR 作成まで完走します（マージはしません）"
---

## Context

- Issue 番号：$ARGUMENTS

## Your task

ルートの `AGENTS.md` と該当領域のガイドを先に読み、本人が承認した操作の範囲で次の順に進める。権限が不足する場合や拒否された場合は停止し、別のツールや委任による回避は行わない。

1. Issue番号と対象リポジトリを確認し、`gh issue view $ARGUMENTS` で内容を読む。
2. 既存差分を確認し、Issue用の作業ブランチを作成する。
3. 依頼範囲の変更を実装して検証する。コミット前に差分を確認し、対象ファイルだけを個別にstageする。
4. 許可されたClaude Codeの機能で `Issue #$ARGUMENTS: <summary>` の形式でコミットする。失敗時は原因を確認し、必要な範囲だけを修正して再検証する。
5. 承認範囲に含まれる場合のみ作業ブランチをpushし、`Issue #$ARGUMENTS: <title>` の形式でPRを作成する。自動クローズを含む承認がある場合は `Fixes #$ARGUMENTS: <title>` を使用する。テスト失敗時の再コミット・pushも同じ条件で行う。
6. PR本文には修正内容、検証結果、自己レビューの根拠、次の対応を記載する。本人の承認と自己レビューを区別する。
7. **このコマンドではマージしない。**
