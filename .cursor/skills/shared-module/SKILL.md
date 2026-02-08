---
name: shared-module
description: API・web・mobile 間で共有する共通コード（エラーメッセージ、型定義、Zod バリデーション、定数）を src/shared/ に実装する際の判断基準と実装ガイド。@shared の追加・利用、共通モジュールの配置、複数プロジェクトでの一貫性を保つときに参照する。
license: MIT
metadata:
  version: "1.0"
---

# 共通モジュール実装ガイド

API・Next.js・mobile の 3 プロジェクト間で共有するコードを `src/shared/` にまとめ、一貫性を保つためのスキルです。

## いつ使うか

- エラーメッセージ・型・バリデーション・定数を **API / web / mobile のいずれかで使う／追加する** とき
- **共通モジュールに置くか、各プロジェクトに置くか** 判断したいとき
- `@shared` の **配置場所**（types / validation / messages / constants）を決めたいとき
- 共通モジュールの **実装フロー** や **利用方法** を確認したいとき

---

## 共通モジュールの判断基準

### 共通モジュールにする（`src/shared/` に置く）

- **2 つ以上のプロジェクトで使う**（または使う予定がある）
- **ビジネスロジックが共通**: エラーメッセージ、バリデーションルール、型、定数（HTTP ステータスなど）
- **フレームワークに依存しない**: 純粋な TypeScript（NestJS / Next.js / React Native 固有でない）
- **一貫性が重要**: 同じメッセージ・ルールを全プロジェクトで保ちたい

### 各プロジェクトに置く

- **フレームワーク固有**: デコレータ、Server Actions、React コンポーネントなど
- **プロジェクト固有**: そのプロジェクトだけのビジネスロジック・設定
- **UI コンポーネント**: MUI、React Native Paper など

---

## ディレクトリ構成（要点）

```
src/shared/
├── package.json
├── tsconfig.json
├── src/
│   ├── types/          # api/common, api/errors, domain/*
│   ├── validation/      # Zod スキーマ（schemas/*）, validators
│   ├── messages/       # errors.ts, messages.ts
│   ├── constants/      # status-codes, config
│   └── utils/          # formatters, validators
└── tests/
```

- **型**: `src/shared/src/types/`（API 共通型・ドメイン型）
- **バリデーション**: `src/shared/src/validation/`（Zod スキーマ）
- **エラーメッセージ**: `src/shared/src/messages/errors.ts`（`ERROR_MESSAGES`, `getErrorMessage`）
- **定数**: `src/shared/src/constants/`（HTTP ステータス、エラーコードなど）

---

## 実装の要点

| 種類 | 方針 |
|------|------|
| 型 | `ApiResponse<T>`, `ApiError`, ドメイン型（Fan, Token 等）をフレームワーク非依存で定義 |
| バリデーション | Zod でスキーマ定義。`z.infer<typeof schema>` で型を導出 |
| エラーメッセージ | `ERROR_MESSAGES` と `ErrorCode` 型、`getErrorMessage(code)` で一元取得 |
| 定数 | `HTTP_STATUS`, `ERROR_CODES` 等を `as const` で定義。設定値は環境変数 |

**禁止**: `any` の使用。共通モジュール内ではフレームワーク依存コードを書かない。

---

## 各プロジェクトでの利用

**インポート**: エイリアス `@shared/*` を使用する。

```typescript
import { getErrorMessage } from '@shared/messages/errors';
import { signInSchema } from '@shared/validation/schemas/auth';
import type { Fan } from '@shared/types/domain/fan';
import { HTTP_STATUS } from '@shared/constants/status-codes';
```

- **API**: DTO と組み合わせ、`signInSchema.safeParse` で検証。失敗時は `getErrorMessage('AUTH_INVALID_CREDENTIALS')` 等で例外メッセージを統一。
- **web**: Server Actions 内で同じスキーマ・`getErrorMessage` を使用。
- **mobile**: フォーム送信前のバリデーションとエラー表示で同じスキーマ・メッセージを使用。

各プロジェクトの `package.json` に `"@web3app/shared": "workspace:*"`、`tsconfig.json` の `paths` に `"@shared/*": ["../shared/src/*"]` を設定する。

---

## 実装フロー（チェックリスト）

### 共通モジュールを追加する場合

1. **共通にするか判断**: 2 プロジェクト以上で使うか・フレームワーク非依存か・一貫性が必要か
2. **配置を決める**: types / validation / messages / constants のどれに置くか
3. **実装**: フレームワーク非依存、型安全、必要ならテスト追加
4. **利用**: 各プロジェクトで `@shared/*` からインポートし、ドキュメントや使用例を残す

### 各プロジェクトで実装する場合

1. **共通で足りないか確認**: 既存の `@shared` で満たせるか、新規共通化すべきか
2. **共通を優先**: エラーメッセージは `@shared/messages/errors`、バリデーションは `@shared/validation`、型は `@shared/types` を優先

---

## コーディング規約

- **Lint**: `pnpm lint`（Biome）を通す。`pnpm lint:fix` で自動修正。
- **型**: `any` 禁止。型のみのインポートは `import type`。
- **命名**: 変数・関数は camelCase、定数は UPPER_SNAKE_CASE、型は PascalCase。

---

## 参照

詳細なコード例・依存関係・パス設定・プロジェクト別の利用例は [references/REFERENCE.md](references/REFERENCE.md) またはワークスペースの `guidelines/Shared_Module_Guidelines.md` を参照してください。
