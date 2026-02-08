---
name: commit-conventions
description: Generates commit messages following the project's Conventional Commits rules (.gitmessage) and passes husky pre-commit (lint, build, test). Use when committing changes, writing commit messages, or when the user asks to commit.
---

# コミット規約（Conventional Commits）

このプロジェクトでは **husky** の pre-commit / commit-msg でルールが強制されます。Cursor がコミットする際は、以下の形式と事前チェックを満たす必要があります。

## コミットメッセージ形式（必須）

**1行目（Subject）のみが commit-msg フックで検証されます。**

```
<type>(<scope>): <subject>
```

- **type**（必須）: 下表のいずれか
- **scope**（任意）: 影響範囲（例: `api`, `web`, `mobile`, `auth`）
- **subject**（必須）: 50文字推奨・72文字以内、命令形、末尾にピリオドなし、文頭は小文字

### 使用可能な type

| type | 用途 |
|------|------|
| feat | 新機能の追加 |
| fix | バグ修正 |
| docs | ドキュメントのみの変更 |
| style | フォーマット・インデントなど（挙動変更なし） |
| refactor | リファクタリング |
| perf | パフォーマンス改善 |
| test | テストの追加・修正 |
| chore | ビルド・ツール・依存関係など |
| ci | CI 設定の変更 |
| build | ビルドシステム・外部依存の変更 |

### 正しい例・間違い例

- ✅ `feat: ユーザー認証機能を追加`
- ✅ `fix(api): メモリリークを修正`
- ✅ `chore: 依存関係を更新`
- ❌ `Added user authentication`（type がない）
- ❌ `feat: ユーザー認証機能を追加しました。`（「しました」とピリオドは不要）
- ❌ `update`（type と subject が不明瞭）

### Body・Footer（任意）

2行目以降は空行で区切り、詳細説明や `Fixes #123` などを書けます。commit-msg フックは **1行目のみ** 検証します。

## pre-commit で実行されるチェック

コミット前に以下が自動実行されます。**コミット前にこれらが通る状態にする必要があります。**

1. **Lint**: ルート・api・web・mobile で `pnpm lint`（Biome）
2. **Build**: api / web の `build`、mobile の `type-check`
3. **Test**: api の `pnpm --filter api test`

失敗した場合はコミットできません。エラーメッセージに従って修正してから再度コミットしてください。

## コミット時の手順

1. 変更が pre-commit を満たすか確認（必要なら `pnpm lint` / `pnpm --filter api build` 等を実行）
2. コミットメッセージを **上記形式** で1行目に書く（scope は任意）
3. 詳細があれば Body に記述

詳細な書き方・日本語のニュアンスは [reference.md](reference.md) を参照してください。
