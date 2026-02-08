# 共通モジュール 詳細参照

## 完全なガイドライン

ワークスペースルートの **`guidelines/Shared_Module_Guidelines.md`** に以下が記載されています。

- 共通モジュールの判断基準（実装すべきもの・すべきでないもの）
- ディレクトリ構成の詳細（ファイル名・役割）
- 型定義・バリデーション・エラーメッセージ・定数の実装例（TypeScript コード）
- API / Next.js / Mobile 各プロジェクトでのインポートと使用例
- package.json（`@web3app/shared`）と tsconfig の paths（`@shared/*`）の設定
- 実装フロー（AI 向けチェックリスト）とコーディング規約

## クイック参照：配置とインポート

| 種類 | 配置 | インポート例 |
|------|------|--------------|
| 型 | `src/shared/src/types/api/`, `types/domain/` | `import type { Fan } from '@shared/types/domain/fan'` |
| Zod スキーマ | `src/shared/src/validation/schemas/` | `import { signInSchema } from '@shared/validation/schemas/auth'` |
| エラーメッセージ | `src/shared/src/messages/errors.ts` | `import { getErrorMessage } from '@shared/messages/errors'` |
| 定数 | `src/shared/src/constants/` | `import { HTTP_STATUS } from '@shared/constants/status-codes'` |

## 技術スタック（共通モジュール）

- 言語: TypeScript
- バリデーション: Zod
- パッケージ: pnpm workspace（`@web3app/shared`: `workspace:*`）

詳細は必ず `guidelines/Shared_Module_Guidelines.md` を参照してください。
