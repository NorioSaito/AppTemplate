# コミットメッセージ詳細リファレンス

プロジェクトの `.gitmessage` および `.husky/commit-msg` に基づく補足です。

## Subject の書き方ルール

- **50文字以内を推奨**（72文字以内が必須）
- **命令形**で記述（「追加」であって「追加しました」ではない）
- **文頭は小文字**（大文字にしない）
- **末尾にピリオドを付けない**

## type 別の日本語例

| type | 例 |
|------|-----|
| feat | feat: ダッシュボード画面を追加 / feat(api): 認証エンドポイントを実装 |
| fix | fix: ログイン時のエラーハンドリングを修正 / fix(web): メモリリークを修正 |
| docs | docs: READMEにセットアップ手順を追加 |
| style | style: コードフォーマットを統一 |
| refactor | refactor: コンポーネント構造を整理 / refactor(api): サービス層をリファクタリング |
| perf | perf: データベースクエリを最適化 |
| test | test: ユーザーサービスのテストを追加 |
| chore | chore: 依存関係を更新 / chore: Biome設定を調整 |
| ci | ci: GitHub Actionsのワークフローを追加 |
| build | build: webpack設定を更新 |

## Body の書き方（任意）

1行目と空行で区切ってから記述。

```
feat: ユーザー認証機能を追加

以下の機能を実装しました:
- メールアドレスとパスワードによるログイン
- JWTトークンによる認証
```

## Footer（任意）

Issue や Breaking Change を記載。

```
Fixes #123
Closes #456
BREAKING CHANGE: API response format has changed
```

## commit-msg フックの検証内容

- 正規表現: `^(feat|fix|docs|style|refactor|perf|test|chore|ci|build)(\(.+\))?: .+`
- 1行目のみ対象（コメント行 `#` は無視）
- subject 部分が 72 文字を超えるとエラー

本プロジェクトの完全なテンプレートはリポジトリルートの `.gitmessage` を参照してください。
