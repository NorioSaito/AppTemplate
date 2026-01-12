# 共通モジュール実装ガイドライン

## プロジェクト概要

### 目的
API、Next.js、mobile の3つのプロジェクト間で共有する共通のコード（エラーメッセージ、型定義、バリデーション処理など）を `src/shared/` 配下に共通モジュールとして実装し、複数プロジェクト間で一貫性を保ちます。

### 技術スタック
- **言語**: TypeScript
- **バリデーション**: Zod
- **パッケージマネージャー**: pnpm（workspace）

## 共通モジュールの判断基準

### 共通モジュールとして実装すべきもの

以下の条件を満たすものは共通モジュールとして `src/shared/` に実装します：

1. **複数プロジェクトで使用される**
   - API、web、mobile のうち2つ以上で使用される
   - または将来的に複数プロジェクトで使用される可能性が高い

2. **ビジネスロジックが共通**
   - エラーメッセージ（ユーザー向けメッセージ）
   - バリデーションルール（ビジネスルールに基づく）
   - 型定義（API レスポンス型、リクエスト型など）
   - 定数（ステータスコード、設定値など）

3. **フレームワーク非依存**
   - NestJS、Next.js、React Native に依存しない
   - 純粋な TypeScript コードとして実装可能

4. **一貫性が重要**
   - 複数プロジェクト間で同じロジック・メッセージを保証する必要がある

### 共通モジュールとして実装すべきでないもの

以下のものは各プロジェクト内で実装します：

1. **フレームワーク固有の実装**
   - NestJS のデコレータ、DI コンテナ
   - Next.js の Server Actions、Server Components
   - React Native のコンポーネント、Hooks

2. **プロジェクト固有のロジック**
   - プロジェクト独自のビジネスロジック
   - プロジェクト固有の設定値

3. **UI コンポーネント**
   - MUI コンポーネント
   - React Native Paper コンポーネント

## ディレクトリ構成

```
src/shared/
├── package.json              # 共通モジュールのパッケージ定義
├── tsconfig.json             # TypeScript 設定
├── src/
│   ├── types/                # 型定義
│   │   ├── api/              # API 関連の型定義
│   │   │   ├── common.ts     # 共通型定義
│   │   │   └── errors.ts     # エラー関連の型定義
│   │   └── domain/           # ドメイン型定義
│   ├── validation/           # バリデーション（Zod）
│   │   ├── schemas/          # Zod スキーマ
│   │   │   ├── auth.ts       # 認証関連
│   │   │   ├── token.ts      # トークン関連
│   │   │   └── voting.ts     # 投票関連
│   │   └── validators.ts     # バリデーション関数
│   ├── messages/             # エラーメッセージ・メッセージ
│   │   ├── errors.ts         # エラーメッセージ
│   │   └── messages.ts       # 一般メッセージ
│   ├── constants/            # 定数
│   │   ├── status-codes.ts   # HTTP ステータスコード
│   │   └── config.ts         # 設定定数
│   └── utils/                # ユーティリティ関数
│       ├── formatters.ts     # フォーマット関数
│       └── validators.ts     # バリデーション補助関数
└── tests/                    # テスト
    └── *.test.ts
```

## 共通モジュールの実装ガイドライン

### 1. 型定義の実装

**配置場所**: `src/shared/src/types/`

**実装方針**:
- API レスポンス型、リクエスト型など、複数プロジェクトで使用される型定義
- OpenAPI から自動生成される型とは別に、共通で使用する型を定義
- ドメイン型（Fan、Token、Vote など）を定義

```typescript
// ✅ Good: 共通型定義の実装例
// src/shared/src/types/api/common.ts
export interface ApiResponse<T> {
	data: T;
	message?: string;
}

export interface ApiError {
	code: string;
	message: string;
	statusCode: number;
}

// src/shared/src/types/domain/fan.ts
export interface Fan {
	id: string;
	name: string;
	email: string;
	tokenBalance: number;
}
```

### 2. バリデーション処理の実装

**配置場所**: `src/shared/src/validation/`

**実装方針**:
- Zod を使用してバリデーションスキーマを定義
- ビジネスルールに基づくバリデーションルールを実装
- 複数プロジェクトで同じバリデーションルールを適用

```typescript
// ✅ Good: Zod スキーマの実装例
// src/shared/src/validation/schemas/auth.ts
import { z } from 'zod';

export const signInSchema = z.object({
	loginId: z.string().min(1, 'ログインIDは必須です'),
	password: z.string().min(8, 'パスワードは8文字以上である必要があります'),
});

export const signUpSchema = z.object({
	name: z.string().min(1, '名前は必須です'),
	email: z.string().email('有効なメールアドレスを入力してください'),
	password: z.string().min(8, 'パスワードは8文字以上である必要があります'),
});

export type SignInRequest = z.infer<typeof signInSchema>;
export type SignUpRequest = z.infer<typeof signUpSchema>;
```

### 3. エラーメッセージの実装

**配置場所**: `src/shared/src/messages/`

**実装方針**:
- ユーザー向けエラーメッセージを一元管理
- エラーコードとメッセージのマッピングを定義
- 多言語対応を考慮した構造（将来的な拡張）

```typescript
// ✅ Good: エラーメッセージの実装例
// src/shared/src/messages/errors.ts
export const ERROR_MESSAGES = {
	AUTH_INVALID_CREDENTIALS: 'ログインIDまたはパスワードが正しくありません',
	AUTH_UNAUTHORIZED: '認証に失敗しました。再度ログインしてください',
	TOKEN_INSUFFICIENT_BALANCE: 'トークン残高が不足しています',
	VOTING_ALREADY_VOTED: '既に投票済みです',
	VOTING_INVALID_OPTION: '無効な投票オプションです',
	NETWORK_ERROR: 'ネットワーク接続に失敗しました。インターネット接続を確認してください',
	UNKNOWN_ERROR: '予期しないエラーが発生しました',
} as const;

export type ErrorCode = keyof typeof ERROR_MESSAGES;

export function getErrorMessage(code: ErrorCode): string {
	return ERROR_MESSAGES[code];
}
```

### 4. 定数の実装

**配置場所**: `src/shared/src/constants/`

**実装方針**:
- HTTP ステータスコード、エラーコードなど、複数プロジェクトで使用される定数
- 設定値（API エンドポイント、タイムアウト時間など）は環境変数で管理

```typescript
// ✅ Good: 定数の実装例
// src/shared/src/constants/status-codes.ts
export const HTTP_STATUS = {
	OK: 200,
	CREATED: 201,
	BAD_REQUEST: 400,
	UNAUTHORIZED: 401,
	FORBIDDEN: 403,
	NOT_FOUND: 404,
	INTERNAL_SERVER_ERROR: 500,
} as const;

export const ERROR_CODES = {
	AUTH_INVALID_CREDENTIALS: 'AUTH_INVALID_CREDENTIALS',
	AUTH_UNAUTHORIZED: 'AUTH_UNAUTHORIZED',
	TOKEN_INSUFFICIENT_BALANCE: 'TOKEN_INSUFFICIENT_BALANCE',
} as const;
```

## 各プロジェクトでの共通モジュールの利用方法

### API プロジェクトでの利用

**インポート方法**:
```typescript
// ✅ Good: 共通モジュールのインポート
import { ERROR_MESSAGES, getErrorMessage } from '@shared/messages/errors';
import { signInSchema } from '@shared/validation/schemas/auth';
import type { Fan } from '@shared/types/domain/fan';
```

**使用例**:
```typescript
// NestJS の DTO で Zod スキーマを使用
import { signInSchema } from '@shared/validation/schemas/auth';
import { getErrorMessage } from '@shared/messages/errors';

export class SignInDto {
	@ApiProperty()
	@IsString()
	loginId!: string;

	@ApiProperty()
	@IsString()
	password!: string;
}

// バリデーション処理
const result = signInSchema.safeParse(request);
if (!result.success) {
	throw new BadRequestException(getErrorMessage('AUTH_INVALID_CREDENTIALS'));
}
```

### Next.js プロジェクトでの利用

**インポート方法**:
```typescript
// ✅ Good: 共通モジュールのインポート
import { ERROR_MESSAGES, getErrorMessage } from '@shared/messages/errors';
import { signInSchema } from '@shared/validation/schemas/auth';
import type { Fan } from '@shared/types/domain/fan';
```

**使用例**:
```typescript
// Server Actions でのバリデーション
import { signInSchema } from '@shared/validation/schemas/auth';
import { getErrorMessage } from '@shared/messages/errors';

export async function signInAction(formData: FormData) {
	const data = {
		loginId: formData.get('loginId') as string,
		password: formData.get('password') as string,
	};

	const result = signInSchema.safeParse(data);
	if (!result.success) {
		return { error: getErrorMessage('AUTH_INVALID_CREDENTIALS') };
	}

	// API 呼び出し
}
```

### Mobile プロジェクトでの利用

**インポート方法**:
```typescript
// ✅ Good: 共通モジュールのインポート
import { ERROR_MESSAGES, getErrorMessage } from '@shared/messages/errors';
import { signInSchema } from '@shared/validation/schemas/auth';
import type { Fan } from '@shared/types/domain/fan';
```

**使用例**:
```typescript
// フォームバリデーション
import { signInSchema } from '@shared/validation/schemas/auth';
import { getErrorMessage } from '@shared/messages/errors';
import { Alert } from 'react-native';

export const SignInForm = () => {
	const handleSubmit = async (data: SignInRequest) => {
		const result = signInSchema.safeParse(data);
		if (!result.success) {
			Alert.alert('エラー', getErrorMessage('AUTH_INVALID_CREDENTIALS'));
			return;
		}

		// API 呼び出し
	};
};
```

## 依存関係の管理

### package.json の設定

**共通モジュール** (`src/shared/package.json`):
```json
{
	"name": "@web3app/shared",
	"version": "1.0.0",
	"main": "dist/index.js",
	"types": "dist/index.d.ts",
	"dependencies": {
		"zod": "^3.22.0"
	},
	"devDependencies": {
		"typescript": "^5.9.2"
	}
}
```

**各プロジェクトでの依存関係追加**:
```json
{
	"dependencies": {
		"@web3app/shared": "workspace:*"
	}
}
```

### TypeScript パスエイリアスの設定

**各プロジェクトの tsconfig.json**:
```json
{
	"compilerOptions": {
		"paths": {
			"@shared/*": ["../shared/src/*"]
		}
	}
}
```

## 実装フロー（AI向けチェックリスト）

### 共通モジュールを作成する場合

1. **共通モジュールかどうかの判断**
   - 複数プロジェクトで使用されるか確認
   - フレームワーク非依存か確認
   - 一貫性が重要か確認

2. **適切な配置場所の決定**
   - 型定義 → `src/shared/src/types/`
   - バリデーション → `src/shared/src/validation/`
   - エラーメッセージ → `src/shared/src/messages/`
   - 定数 → `src/shared/src/constants/`

3. **実装**
   - フレームワーク非依存で実装
   - 型安全性を確保
   - テストを追加

4. **各プロジェクトでの利用**
   - インポートパスを確認
   - 使用例をドキュメント化

### 各プロジェクトで実装する場合

1. **共通モジュールで実装できないか確認**
   - 既存の共通モジュールで要件を満たせるか確認
   - 新規に共通モジュールとして実装すべきか判断

2. **共通モジュールを優先的に使用**
   - エラーメッセージは `@shared/messages/errors` から取得
   - バリデーションは `@shared/validation/` のスキーマを使用
   - 型定義は `@shared/types/` からインポート

## コーディング規約

### Biome の設定に従う

- **Lint & Format**: `pnpm lint`（= `biome check .`）を必ず通す。自動修正は `pnpm lint:fix`。
- **インデント**: タブ（`indentWidth: 2`）
- **クォート**: シングルクォート（`'`）
- **セミコロン**: 必須（`semicolons: 'always'`）
- **行幅**: 100文字

### 型定義

- **TypeScript**: 厳密な型定義を心がける
- **`any` 禁止**: `any` は使用しない
- **型インポート**: 型のみをインポートする場合は `import type` を使用

### 命名規則

- **変数・関数**: camelCase
- **定数**: UPPER_SNAKE_CASE
- **型・インターフェース**: PascalCase
- **ファイル名**: camelCase（ユーティリティ）、PascalCase（型定義）
