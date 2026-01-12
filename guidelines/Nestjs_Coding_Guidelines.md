# Next.js フロントエンド実装ガイドライン

## プロジェクト概要

### プロジェクト名
アイドル応援 Web3 App（運営管理画面）

### 技術スタック
- **フレームワーク**: Next.js（App Router）
- **UI ライブラリ**: MUI（Material-UI）
- **言語**: TypeScript
- **スタイリング**: Tailwind CSS

### 役割
- **運営管理**: 運営管理は Web アプリケーションで行います
- **API 連携**: バックエンドは API に任せ、Server Actions から API を呼び出すことで、Next.js のキャッシュ戦略を最大限に生かします
- **UI 統一**: コンポーネントは MUI を使用し、統一されたデザインとします

### モノレポ構造
このプロジェクトはモノレポで管理されており、以下のプロジェクトで構成されています：
- **api**: NestJS によるバックエンド API
- **web**: Next.js による運営管理画面（このプロジェクト）
- **mobile**: React Native によるユーザー向けアプリ（スマートフォンアプリ）
- **contract**: スマートコントラクト（Polygon zkEVM）

### web と api の関係性

**API 呼び出し**:
- Web アプリケーションは Server Actions から API を呼び出す
- Next.js のキャッシュ戦略を最大限に活用するため、API 呼び出しは Server Actions 経由
- データ反映をリアルタイムにすべきものに関しては、`revalidatePath` や `revalidateTag` を使用

**型定義の共有**:
- API の型定義は Swagger デコレータから自動生成し、web プロジェクトで共有
- 型の不整合を防ぐため、API 仕様変更時は必ず型を再生成
- 生成された型は `types/` ディレクトリに配置

## ゴール

- Next.js App Router と Server Components を最大限に活用し、生成AIでも安全に実装を追加できるようにする
- Biome による静的解析を必須チェックポイントとして高速な CI/CD を実現する
- UI/UX と SEO を考慮した実装を行う
- 保守性と再利用性を重視したコンポーネント設計を行う
- Server Actions から API を呼び出し、Next.js のキャッシュ戦略を最大限に活用する

## ディレクトリ構成（src/web）

```
src/web/
├── app/                    # Next.js App Router
│   ├── (admin)/           # ルートグループ（運営管理者向け）
│   ├── layout.tsx         # ルートレイアウト
│   └── middleware.ts      # ミドルウェア
├── components/            # コンポーネント
│   ├── common/           # 共通コンポーネント
│   ├── admin/            # 運営管理者向けコンポーネント
│   │   ├── token-management/  # トークン管理
│   │   ├── voting/             # 投票管理
│   │   ├── fan-management/     # ファン管理
│   │   └── event-management/   # イベント管理
│   └── [feature]/        # 機能別コンポーネント
├── lib/                   # ライブラリ・ユーティリティ
│   ├── api/              # API クライアント（Server Actions 用）
│   ├── auth/             # 認証関連
│   └── theme.ts          # MUI テーマ
├── actions/              # Server Actions
└── types/                # 型定義（OpenAPI から自動生成）
```

## コーディング規約

### Biome の設定に従う

- **Lint & Format**: `pnpm lint`（= `biome check .`）を必ず通す。自動修正は `pnpm lint:fix`。
- **インデント**: タブ（`indentWidth: 2`）
- **クォート**: シングルクォート（`'`）
- **セミコロン**: 必須（`semicolons: 'always'`）
- **行幅**: 100文字
- **console.log 禁止**: `noConsole: 'error'` のため、`console.log` は使用しない。デバッグ時は一時的に使用し、コミット前に削除する。

### 型定義

- **TypeScript**: 厳密な型定義を心がける
- **`any` 禁止**: `noExplicitAny: 'error'` のため、`any` は使用しない
- **型インポート**: 型のみをインポートする場合は `import type` を使用（Biome の `useImportType` は `off` だが、明示的に `import type` を使用することを推奨）

### 命名規則

- **コンポーネント**: PascalCase（例: `SignInForm.tsx`）
- **ファイル名**: PascalCase（コンポーネント）、camelCase（ユーティリティ）
- **変数・関数**: camelCase
- **定数**: UPPER_SNAKE_CASE
- **型・インターフェース**: PascalCase

## Server Component と Client Component の使い分け

### Server Component を優先的に使用

**Server Component を使用する場合:**
- データ取得（API 呼び出し、データベースアクセス）
- 認証チェック
- レイアウト・ページラッパー
- SEO が重要なコンテンツ
- 機密情報の処理（アクセストークンなど）

**Client Component を使用する場合:**
- インタラクティブな UI（フォーム入力、ボタンクリック、タブ切替）
- ブラウザ API の使用（`navigator.credentials`、`localStorage` など）
- 状態管理（`useState`、`useEffect` など）
- イベントハンドラー（`onClick`、`onChange` など）

### コンポーネント分離の原則

- **最小限の Client Component**: 必要な部分のみを Client Component として分離
- **Server Component でラップ**: Client Component は可能な限り Server Component でラップする
- **境界の明確化**: Server Component と Client Component の境界を明確にする

### 実装例

```typescript
// ✅ Good: Server Component でラップ
// app/admin/sign-in/page.tsx
import AdminSignInPage from '@/components/admin/auth/AdminSignInPage';

export default async function SignInPage() {
	return <AdminSignInPage />;
}

// components/admin/auth/AdminSignInPage.tsx (Server Component)
import { Box, Paper } from '@mui/material';
import SignInForm from './SignInForm'; // Client Component

export default function AdminSignInPage() {
	return (
		<Box>
			<Paper>
				<SignInForm />
			</Paper>
		</Box>
	);
}

// components/admin/auth/SignInForm.tsx (Client Component)
'use client';

export default function SignInForm() {
	// インタラクティブな UI（フォーム入力、ボタンクリック）
}
```

## UI ライブラリ（MUI）

### MUI の使用方針

- **MUI コンポーネントを直接使用**: 必要に応じて共通コンポーネントでラップ
- **テーマの活用**: `lib/theme.ts` で定義されたテーマを使用
- **レスポンシブデザイン**: `useMediaQuery` や `sx` プロパティでレスポンシブ対応

### 共通コンポーネントの確認

実装前に、以下を確認する：
1. `components/common/` に既存の共通コンポーネントがあるか
2. 既存のコンポーネントで要件を満たせるか
3. 既存のコンポーネントを拡張できるか

既存の共通コンポーネント例：
- `components/common/Button.tsx`
- `components/common/Card.tsx`
- `components/common/ThemeProvider.tsx`
- `components/common/TokenBalance.tsx`
- `components/common/VotingCard.tsx`

### 再利用可能なコンポーネントの共通化

以下の条件を満たす場合は共通コンポーネント化を検討する：
- 2つ以上の画面・機能で使用される
- 汎用的な UI パターン（ボタン、カード、フォームなど）
- 設定やスタイルが統一されている

共通コンポーネント化する場合：
1. `components/common/` に配置
2. 適切な props インターフェースを定義
3. ドキュメントコメントを追加

## Loading と Skeleton

### 使用方針

- **適切なタイミングで使用**: データ取得中や初期レンダリング時に使用
- **しつこくしない**: 短時間の処理や即座に表示できるコンテンツには使用しない
- **UX を考慮**: ユーザーに待機時間を明確に伝える

### 使用例

```typescript
// ✅ Good: データ取得中に Skeleton を表示
import { Skeleton, Box } from '@mui/material';

export default async function FanProfile({ fanId }: { fanId: string }) {
	const fan = await fetchFan(fanId); // 時間がかかる処理

	return (
		<Box>
			<Typography>{fan.name}</Typography>
			<Typography>トークン残高: {fan.tokenBalance}</Typography>
		</Box>
	);
}

// loading.tsx で Skeleton を表示
export default function Loading() {
	return (
		<Box>
			<Skeleton variant="text" width={200} />
			<Skeleton variant="rectangular" height={100} />
		</Box>
	);
}

// ✅ Good: 動的インポートで loading を指定
import dynamic from 'next/dynamic';

const HeavyComponent = dynamic(() => import('./HeavyComponent'), {
	loading: () => <Skeleton variant="rectangular" height={400} />,
});
```

### 使用を避ける場合

- 即座に表示できるコンテンツ（静的なテキストなど）
- 非常に短時間の処理（100ms 以下）
- ユーザー操作に直接応答する処理（フォーム送信などは `useTransition` を使用）

## モノレポ構造と API 連携

### web と api の関係性

**API 呼び出しの基本方針**:
- Web アプリケーションは Server Actions から API を呼び出す
- Next.js のキャッシュ戦略を最大限に活用するため、API 呼び出しは Server Actions 経由
- クライアントサイドから直接 API を呼び出すことは避ける（Server Actions 経由）

**型定義の共有**:
- API の型定義は Swagger デコレータから自動生成し、web プロジェクトで共有
- 生成された型は `types/` ディレクトリに配置
- 型の不整合を防ぐため、API 仕様変更時は必ず型を再生成

**キャッシュ戦略**:
- データ反映をリアルタイムにすべきものに関しては、`revalidatePath` や `revalidateTag` を使用
- 認証関連の API は `cache: 'no-store'` を使用
- 静的データや更新頻度が低いデータは適切にキャッシュを活用

### 型定義の自動生成とインポート

**型定義の生成**:
- OpenAPI 仕様から TypeScript 型を自動生成（`openapi-typescript` など）
- 生成された型は `types/api/` ディレクトリに配置
- API 仕様変更時は必ず型を再生成

**型定義のインポート**:
```typescript
// ✅ Good: 自動生成された型をインポート
import type { MintTokenRequestDto, MintTokenResponseDto } from '@/types/api/token';
import type { VoteRequestDto, VoteResponseDto } from '@/types/api/voting';
```

### 共通モジュールの利用

**共通モジュールとは**:
- エラーメッセージ、バリデーションルール、型定義、定数などは `@shared/` からインポート
- 複数プロジェクト間で一貫性を保つため、共通モジュールを優先的に使用
- 詳細は `Shared_Module_Guidelines.md` を参照

**共通モジュールのインポート**:
```typescript
// ✅ Good: 共通モジュールのインポート
import { ERROR_MESSAGES, getErrorMessage } from '@shared/messages/errors';
import { signInSchema } from '@shared/validation/schemas/auth';
import type { Fan } from '@shared/types/domain/fan';
```

## Server Actions とキャッシュ戦略

### Server Actions の使用

- **フォーム送信**: Server Actions を使用
- **データ更新**: データ更新処理は Server Actions で実装
- **API 呼び出し**: Server Actions 内で `fetch` を使用（axios は使用しない）

### キャッシュ戦略

#### 認証関連の API

- **キャッシュしない**: 認証関連の API は `cache: 'no-store'` を使用
- **理由**: 認証状態は常に最新である必要があるため

```typescript
// lib/api/admin-auth.ts
async function fetchApi<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
	const response = await fetch(`${API_BASE_URL}${endpoint}`, {
		...options,
		cache: 'no-store', // 認証関連はキャッシュしない
	});
	// ...
}
```

#### リアルタイム性が必要なデータ

- **キャッシュしない**: `cache: 'no-store'` を使用
- **または短時間キャッシュ**: `next: { revalidate: 10 }` などで短時間だけキャッシュ

```typescript
// リアルタイム性が必要な場合
export async function getRealTimeData(): Promise<Data[]> {
	const response = await fetch(`${API_BASE_URL}/realtime`, {
		cache: 'no-store',
	});
	return response.json();
}

// 短時間キャッシュ（10秒）
export async function getSemiRealTimeData(): Promise<Data[]> {
	const response = await fetch(`${API_BASE_URL}/semi-realtime`, {
		next: { revalidate: 10 },
	});
	return response.json();
}
```

#### キャッシュを活用するデータ

- **静的データ**: マスターデータ、設定情報など
- **更新頻度が低いデータ**: ユーザー情報、記事など

```typescript
// キャッシュを活用（5分間キャッシュ）
export async function getCachedData(id: string): Promise<Data> {
	const response = await fetch(`${API_BASE_URL}/data/${id}`, {
		next: { revalidate: 300 }, // 5分
	});
	return response.json();
}
```

### キャッシュの無効化

- **`revalidatePath`**: 特定のパスのキャッシュを無効化
- **`revalidateTag`**: タグ付けされたキャッシュを無効化

```typescript
// actions/admin-auth.ts
'use server';

import { revalidatePath } from 'next/cache';

export async function signIn() {
	// ログイン処理
	// ...
	
	// 管理者ダッシュボードのキャッシュを無効化
	revalidatePath('/admin');
	
	redirect('/admin');
}
```

## API との連携方法

### Server Actions での API 呼び出しパターン

**基本パターン**:
- Server Actions 内で `fetch` を使用して API を呼び出す
- エラーハンドリングを統一する
- 型安全性を確保するため、自動生成された型を使用

```typescript
// ✅ Good: Server Actions での API 呼び出し
// actions/token-management.ts
'use server';

import type { MintTokenRequestDto, MintTokenResponseDto } from '@/types/api/token';
import { API_BASE_URL } from '@/lib/api/config';

export async function mintToken(
	request: MintTokenRequestDto,
): Promise<{ data?: MintTokenResponseDto; error?: string }> {
	try {
		const response = await fetch(`${API_BASE_URL}/api/token/mint`, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				Authorization: `Bearer ${await getAccessToken()}`,
			},
			body: JSON.stringify(request),
			cache: 'no-store', // 書き込み操作はキャッシュしない
		});

		if (!response.ok) {
			const error = await response.json();
			return { error: error.message || 'トークン発行に失敗しました' };
		}

		const data = (await response.json()) as MintTokenResponseDto;
		return { data };
	} catch (error) {
		return { error: '予期しないエラーが発生しました' };
	}
}
```

### API クライアントの実装パターン

**配置場所**: `lib/api/`

**実装方針**:
- 機能ごとに API クライアント関数を分離
- 認証トークンの管理を統一
- エラーハンドリングを統一

```typescript
// ✅ Good: API クライアントの実装例
// lib/api/token.ts
import type { MintTokenRequestDto, MintTokenResponseDto } from '@/types/api/token';
import { API_BASE_URL } from './config';
import { getAccessToken } from './auth';

export async function mintToken(
	request: MintTokenRequestDto,
): Promise<MintTokenResponseDto> {
	const response = await fetch(`${API_BASE_URL}/api/token/mint`, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
			Authorization: `Bearer ${await getAccessToken()}`,
		},
		body: JSON.stringify(request),
		cache: 'no-store',
	});

	if (!response.ok) {
		const error = await response.json();
		throw new Error(error.message || 'トークン発行に失敗しました');
	}

	return (await response.json()) as MintTokenResponseDto;
}

// Server Actions から使用
// actions/token-management.ts
'use server';

import { mintToken as mintTokenApi } from '@/lib/api/token';
import { revalidatePath } from 'next/cache';

export async function mintTokenAction(
	request: MintTokenRequestDto,
): Promise<{ error?: string }> {
	try {
		await mintTokenApi(request);
		revalidatePath('/admin/token');
		return {};
	} catch (error) {
		return { error: error instanceof Error ? error.message : '予期しないエラーが発生しました' };
	}
}
```

### 認証トークンの管理

**実装方針**:
- 認証トークンは Cookie に保存（Server Component からアクセス可能）
- トークンの取得とリフレッシュを統一管理
- API 呼び出し時に自動的にトークンを付与

```typescript
// ✅ Good: 認証トークンの管理
// lib/api/auth.ts
import { cookies } from 'next/headers';

export async function getAccessToken(): Promise<string | null> {
	const cookieStore = await cookies();
	const token = cookieStore.get('accessToken')?.value;
	return token ?? null;
}

export async function refreshToken(): Promise<string | null> {
	// リフレッシュトークンを使用して新しいアクセストークンを取得
	// ...
}
```

### エラーハンドリングの統一パターン

**実装方針**:
- API エラーを統一された形式で処理
- エラーメッセージをユーザーに適切に表示
- ログ出力を適切に行う

```typescript
// ✅ Good: 統一されたエラーハンドリング
// lib/api/error-handler.ts
export class ApiError extends Error {
	constructor(
		public readonly statusCode: number,
		public readonly code: string,
		message: string,
	) {
		super(message);
		this.name = 'ApiError';
	}
}

export async function handleApiResponse<T>(
	response: Response,
): Promise<T> {
	if (!response.ok) {
		const error = await response.json();
		throw new ApiError(
			response.status,
			error.code || 'UNKNOWN_ERROR',
			error.message || 'API 呼び出しに失敗しました',
		);
	}

	return (await response.json()) as T;
}
```

## コンポーネント設計

### コンポーネントの切り分け

- **単一責任の原則**: 1つのコンポーネントは1つの責務を持つ
- **適切な粒度**: 大きすぎず、小さすぎない粒度で分割
- **再利用性**: 汎用的なコンポーネントは再利用可能にする

### 実装例

```typescript
// ✅ Good: 適切に分割されたコンポーネント

// ページ（Server Component）
// app/admin/fans/page.tsx
import FanList from '@/components/admin/fan-management/FanList';

export default async function FansPage() {
	const fans = await fetchFans();
	return <FanList fans={fans} />;
}

// リストコンポーネント（Server Component）
// components/admin/fan-management/FanList.tsx
import { Box } from '@mui/material';
import FanCard from './FanCard';

export default function FanList({ fans }: { fans: Fan[] }) {
	return (
		<Box>
			{fans.map((fan) => (
				<FanCard key={fan.id} fan={fan} />
			))}
		</Box>
	);
}

// カードコンポーネント（Client Component - インタラクティブな場合）
// components/admin/fan-management/FanCard.tsx
'use client';

import { Card, CardContent, Button, Typography } from '@mui/material';

export default function FanCard({ fan }: { fan: Fan }) {
	const handleEdit = () => {
		// 編集処理
	};

	return (
		<Card>
			<CardContent>
				<Typography>{fan.name}</Typography>
				<Typography>トークン残高: {fan.tokenBalance}</Typography>
				<Button onClick={handleEdit}>編集</Button>
			</CardContent>
		</Card>
	);
}
```

## 動的インポート

### 使用方針

- **大きなコンポーネント**: 初期ロードに不要なコンポーネントは動的インポート
- **条件付きレンダリング**: 特定の条件下でのみ表示されるコンポーネント
- **loading の指定**: 動的インポート時は `loading` を指定

```typescript
// ✅ Good: 動的インポートで loading を指定
import dynamic from 'next/dynamic';
import { Skeleton } from '@mui/material';

const HeavyComponent = dynamic(() => import('./HeavyComponent'), {
	loading: () => <Skeleton variant="rectangular" height={400} />,
	ssr: false, // サーバーサイドレンダリングが不要な場合
});
```

## エラーハンドリング

### Server Actions でのエラーハンドリング

```typescript
// ✅ Good: 共通モジュールのエラーメッセージとバリデーションを使用
// actions/admin-auth.ts
'use server';

import { signIn as signInApi } from '@/lib/api/admin-auth';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { signInSchema } from '@shared/validation/schemas/auth';
import { getErrorMessage } from '@shared/messages/errors';

export async function signIn(formData: FormData): Promise<{ error?: string }> {
	try {
		const data = {
			loginId: formData.get('loginId') as string,
			password: formData.get('password') as string,
		};

		// 共通モジュールのバリデーションスキーマを使用
		const result = signInSchema.safeParse(data);
		if (!result.success) {
			return { error: getErrorMessage('AUTH_INVALID_CREDENTIALS') };
		}

		await signInApi(result.data);

		// 管理者ダッシュボードのキャッシュを無効化
		revalidatePath('/admin');
		redirect('/admin');
	} catch (error) {
		if (error instanceof Error) {
			return { error: error.message };
		}
		return { error: getErrorMessage('UNKNOWN_ERROR') };
	}
}
```

### Client Component でのエラーハンドリング

```typescript
// ✅ Good: 共通モジュールのエラーメッセージを使用
'use client';

import { useState } from 'react';
import { Alert } from '@mui/material';
import { getErrorMessage } from '@shared/messages/errors';

export default function SignInForm() {
	const [error, setError] = useState<string | null>(null);

	const handleSubmit = async (formData: FormData) => {
		const result = await signIn(formData);
		if (result.error) {
			// 共通モジュールのエラーメッセージを使用（既に Server Action で変換済みの場合）
			setError(result.error);
		}
	};

	return (
		<>
			{error && <Alert severity="error">{error}</Alert>}
			{/* フォーム */}
		</>
	);
}
```

## 適切なログ出力

### ログ出力の基本方針

- **`console.log` は使用しない**: Biome の `noConsole: 'error'` により禁止されています。代わりに `lib/logger/logger.ts` のロガーを使用してください。
- **ログレベルを適切に選択**: ERROR, WARN, LOG, DEBUG を適切に使い分ける
- **機密情報を含めない**: パスワード、認証トークン、個人情報はログに出力しない
- **構造化データを含める**: コンテキスト情報を適切に含める

### ログを出力すべき場面

#### 1. エラー発生時（ERROR レベル）

**必ずログを出力すべき場面:**
- 例外が発生し、処理が中断された場合
- 外部API呼び出しが失敗した場合
- 予期しない状態が発生した場合

```typescript
// ✅ Good: エラー発生時にログを出力
// lib/api/admin-auth.ts
try {
	const response = await signInApi(request);
} catch (error) {
	logger.error('運営管理者認証に失敗しました', error as Error, {
		loginId: request.loginId,
		endpoint: '/api/admin/auth/login',
	});
	throw error;
}
```

#### 2. 重要なビジネスイベント（LOG レベル）

**ログを出力すべき場面:**
- 認証成功・失敗
- 重要なデータの作成・更新・削除
- ユーザーの重要な操作（支払い、注文など）
- セキュリティ関連のイベント

```typescript
// ✅ Good: 重要なビジネスイベントをログに記録
// actions/token-management.ts
'use server';

export async function mintTokenAction(request: MintTokenRequestDto) {
	logger.log('トークン発行を開始しました', {
		fanId: request.fanId,
		amount: request.amount,
	});

	try {
		const response = await mintTokenApi(request);
		logger.log('トークン発行に成功しました', {
			tokenId: response.tokenId,
			fanId: request.fanId,
			amount: request.amount,
		});
		revalidatePath('/admin/token');
		return { data: response };
	} catch (error) {
		logger.error('トークン発行に失敗しました', error as Error, {
			fanId: request.fanId,
		});
		throw error;
	}
}
```

#### 3. 警告が必要な状態（WARN レベル）

**ログを出力すべき場面:**
- 処理は継続できるが、異常な状態が検知された場合
- 非推奨機能の使用
- リソースの枯渇警告
- パフォーマンスの問題

```typescript
// ✅ Good: 警告が必要な状態をログに記録
// lib/api/voting.ts
if (responseTime > 5000) {
	logger.warn('投票結果取得の API レスポンスが遅延しています', {
		endpoint: '/api/voting/results',
		eventId: eventId,
		responseTime,
		threshold: 5000,
	});
}
```

#### 4. パフォーマンスが重要な処理（LOG レベル）

**ログを出力すべき場面:**
- 長時間かかる処理の開始・終了
- パフォーマンスボトルネックの特定が必要な処理

```typescript
// ✅ Good: パフォーマンス情報をログに記録
const startTime = Date.now();
const result = await heavyProcessing();
const duration = Date.now() - startTime;

logger.log('重い処理が完了しました', {
	processingTime: duration,
	resultCount: result.length,
});

if (duration > 10000) {
	logger.warn('処理時間が長すぎます', {
		processingTime: duration,
		threshold: 10000,
	});
}
```

#### 5. デバッグに必要な情報（DEBUG レベル）

**ログを出力すべき場面:**
- 開発環境でのみ必要な詳細な処理フロー
- 変数の値（機密情報を除く）
- 中間処理の状態

```typescript
// ✅ Good: デバッグ情報をログに記録（開発環境のみ）
logger.debug('フォームバリデーションを実行しました', {
	fieldCount: Object.keys(formData).length,
	hasErrors: errors.length > 0,
});
```

### ログを出力しない場面

- **即座に表示できるコンテンツ**: 静的なテキストの表示など
- **ループ内の大量ログ**: パフォーマンスに影響するため避ける
- **機密情報**: パスワード、認証トークン、個人情報など

```typescript
// ❌ Bad: 不要なログ出力
logger.log('コンポーネントをレンダリングしました'); // 不要

// ❌ Bad: ループ内の大量ログ
items.forEach((item) => {
	logger.log('アイテムを処理しました', { itemId: item.id }); // パフォーマンスに影響
});

// ❌ Bad: 機密情報を含むログ
logger.log('ログイン情報', { password: formData.get('password') }); // 機密情報
```

### ログ出力のベストプラクティス

1. **コンテキスト情報を含める**: エラーやイベントの原因を特定できる情報を含める
2. **一貫したメッセージ形式**: 同じ種類のイベントは同じ形式でログを出力
3. **適切なログレベル**: 重要度に応じて適切なログレベルを選択
4. **構造化データ**: オブジェクト形式でコンテキスト情報を渡す

```typescript
// ✅ Good: 構造化データを含むログ
logger.log('ユーザー情報を取得しました', {
	userId: user.id,
	userRole: user.role,
	requestPath: '/admin/users',
	duration: 150,
});

// ✅ Good: 一貫したメッセージ形式
logger.log('認証を開始しました', { method: 'password', loginId });
logger.log('認証に成功しました', { method: 'password', userId });
logger.error('認証に失敗しました', error, { method: 'password', loginId });
```

## 適切なコメント

### コメントの基本方針

- **Why（なぜ）を説明**: What（何）やHow（どうやって）ではなく、Why（なぜ）を説明する
- **コードが語る**: コード自体が明確な場合はコメントは不要
- **複雑なロジックを説明**: 複雑な処理やビジネスルールを説明する
- **注意事項を明記**: 将来の開発者が注意すべき点を明記する

### コメントを記載すべき場面

#### 1. ビジネスルールの説明

**コメントを記載すべき場面:**
- ビジネスロジックの理由や背景
- 仕様上の制約や制限
- 過去の変更理由

```typescript
// ✅ Good: ビジネスルールを説明
// トークン発行量は応援活動の種類に応じて決定されます。
// ライブ参加: 10トークン、グッズ購入: 5トークン、長期応援: 1トークン/日
// これにより、さまざまな形の応援を平等に評価できます。
const tokenAmount = getTokenAmountByActivityType(activityType);
function getTokenAmountByActivityType(type: string): number {
	const rates: Record<string, number> = {
		'live-attendance': 10,
		'goods-purchase': 5,
		'long-term-support': 1,
	};
	return rates[type] ?? 0;
}
```

#### 2. 複雑なロジックの説明

**コメントを記載すべき場面:**
- アルゴリズムや計算式の説明
- 複雑な条件分岐の理由
- 非自明な実装の意図

```typescript
// ✅ Good: 複雑なロジックを説明
// Base64URL形式をArrayBufferに変換する
// Base64URLはBase64の変種で、URL-safeな文字（+, / を -, _ に置換）を使用
// パディング（=）を追加してからatobでデコードする
function base64URLToArrayBuffer(base64URL: string): ArrayBuffer {
	const base64 = base64URL.replace(/-/g, '+').replace(/_/g, '/');
	const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
	const binary = atob(padded);
	// ...
}
```

#### 3. 注意事項や制約

**コメントを記載すべき場面:**
- 将来の開発者が注意すべき点
- 既知の制限事項
- パフォーマンスに関する注意

```typescript
// ✅ Good: 注意事項を明記
// 注意: この関数はサーバーサイドでのみ実行可能です
// クライアントサイドからはIPアドレスを取得できないため、
// ブラウザから直接呼び出すと 'unknown' が返されます
export async function getClientIp(): Promise<string> {
	if (typeof window !== 'undefined') {
		return 'unknown';
	}
	const headers = await import('next/headers');
	// ...
}

// ✅ Good: パフォーマンスに関する注意
// 注意: この処理は大量のデータを処理するため、パフォーマンスに影響する可能性があります
// 必要に応じてバッチ処理やページネーションを検討してください
async function processLargeDataset(data: Data[]) {
	// ...
}
```

#### 4. TODO / FIXME / HACK

**コメントを記載すべき場面:**
- 将来の改善が必要な箇所
- 一時的な回避策
- 既知のバグや制限

```typescript
// ✅ Good: TODO を適切に記載
// TODO: 本番環境では、JWTの検証をバックエンドAPIで行うことを推奨します
// 現在はServer ComponentでJWTをデコードしていますが、検証は行っていません
export async function getAdminFromToken(): Promise<Admin | null> {
	// ...
}

// ✅ Good: FIXME を適切に記載
// FIXME: この実装は一時的な回避策です
// 本来はバックエンドAPIでトークンを検証すべきですが、
// 現在のAPI仕様では対応していないため、クライアント側でデコードしています
export async function verifyToken(token: string): Promise<boolean> {
	// ...
}

// ✅ Good: HACK を適切に記載
// HACK: Next.jsの制約により、Server Componentから直接Cookieを設定できないため、
// Server Action経由でCookieを設定しています
export async function setAuthCookies(tokens: Tokens) {
	// ...
}
```

#### 5. 型定義やインターフェースの説明

**コメントを記載すべき場面:**
- 複雑な型定義の説明
- インターフェースの用途や制約
- 型パラメータの説明

```typescript
// ✅ Good: 型定義を説明
/**
 * ログイン成功時のレスポンス
 * 
 * @property accessToken - アクセストークン（JWT形式、有効期限: 15分）
 * @property refreshToken - リフレッシュトークン（JWT形式、有効期限: rememberMeに応じて8時間または30日）
 * @property admin - 管理者情報
 * @property refreshTokenExpiresAt - リフレッシュトークンの有効期限（ISO 8601形式、JST時刻）
 */
export interface LoginResponse {
	accessToken: string;
	refreshToken: string;
	admin: Admin;
	refreshTokenExpiresAt: string;
}
```

#### 6. コンポーネントの説明

**コメントを記載すべき場面:**
- コンポーネントの用途や責務
- Props の説明
- 使用例

```typescript
// ✅ Good: コンポーネントを説明
/**
 * トークン発行フォームコンポーネント
 * 
 * 応援活動に応じてトークンを発行します。
 * ファンID、活動種類、活動値を入力してトークンを発行できます。
 * 
 * @example
 * ```tsx
 * <MintTokenForm onSuccess={() => router.refresh()} />
 * ```
 */
export default function MintTokenForm({ onSuccess }: MintTokenFormProps) {
	// ...
}
```

### コメントを記載しない場面

- **自明なコード**: コード自体が明確な場合はコメントは不要
- **実装の詳細**: コードを読めば分かる実装の詳細
- **変更履歴**: コメントに変更履歴を書かない（Gitのコミットメッセージで管理）

```typescript
// ❌ Bad: 自明なコードにコメント
// ユーザーIDを取得
const userId = user.id;

// ❌ Bad: 実装の詳細をコメント
// useStateフックを使用して状態を管理
const [count, setCount] = useState(0);

// ❌ Bad: 変更履歴をコメント
// 2024-01-15: ログイン処理を追加
// 2024-01-20: エラーハンドリングを追加
export async function signIn() {
	// ...
}
```

### コメントのベストプラクティス

1. **JSDoc形式を使用**: 関数や型定義にはJSDoc形式のコメントを使用
2. **一貫したスタイル**: プロジェクト全体でコメントのスタイルを統一
3. **定期的な見直し**: コードの変更に合わせてコメントも更新
4. **簡潔に**: 必要最小限の情報を簡潔に記載

```typescript
// ✅ Good: JSDoc形式のコメント
/**
 * パスワード認証によるログインを実行します
 * 
 * @param formData - フォームデータ（loginId, password, rememberMe）
 * @returns エラーメッセージ（成功時は undefined）
 * @throws {Error} 予期しないエラーが発生した場合
 * 
 * @example
 * ```tsx
 * const result = await signInWithPassword(formData);
 * if (result.error) {
 *   setError(result.error);
 * }
 * ```
 */
export async function signInWithPassword(
	formData: FormData
): Promise<{ error?: string }> {
	// ...
}
```

## SEO とアクセシビリティ

### SEO

- **メタデータ**: `metadata` オブジェクトで適切に設定
- **Server Component でのレンダリング**: SEO が重要なコンテンツは Server Component でレンダリング
- **構造化データ**: 必要に応じて構造化データを追加

```typescript
// app/admin/layout.tsx
import type { Metadata } from 'next';

export const metadata: Metadata = {
	title: 'アイドル応援 Web3 App - 運営管理',
	description: 'アイドル応援 Web3 App の運営管理画面',
};

export default function AdminLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	return <div>{children}</div>;
}
```

### アクセシビリティ

- **ARIA 属性**: 適切に ARIA 属性を設定
- **キーボード操作**: すべての操作をキーボードで実行可能に
- **フォーカス管理**: エラー発生時はエラーメッセージにフォーカスを移動

```typescript
// ✅ Good: ARIA 属性を適切に設定
<TextField
	label="ログインID"
	error={!!error}
	aria-describedby={error ? 'login-id-error' : undefined}
/>
{error && (
	<Typography id="login-id-error" role="alert" color="error">
		{error}
	</Typography>
)}
```

## 実装フロー（AI向けチェックリスト）

### 実装前

1. **共通コンポーネントの確認**
   - `components/common/` に既存のコンポーネントがあるか確認
   - 既存のコンポーネントで要件を満たせるか確認

2. **再利用性の判断**
   - 実装するコンポーネントが他画面・他機能で再利用できるか判断
   - 再利用可能な場合は共通コンポーネント化を検討

3. **Server Component / Client Component の決定**
   - データ取得が必要か → Server Component
   - インタラクティブな UI が必要か → Client Component
   - 必要最小限の Client Component に分割

4. **キャッシュ戦略の決定**
   - リアルタイム性が必要か → `cache: 'no-store'`
   - キャッシュを活用できるか → `next: { revalidate: 秒数 }`

### 実装中

1. **Biome の規約に従う**
   - タブ、シングルクォート、セミコロン必須
   - `console.log` は使用しない（代わりにロガーを使用）
   - `any` は使用しない

2. **API との連携**
   - Server Actions から API を呼び出す
   - 自動生成された型定義を使用
   - エラーハンドリングを統一

3. **コンポーネントの適切な分割**
   - 単一責任の原則
   - 適切な粒度
   - 再利用性

4. **Loading / Skeleton の適切な使用**
   - データ取得中に使用
   - しつこくならないように注意

5. **エラーハンドリング**
   - Server Actions で適切にエラーを処理
   - Client Component でエラーを表示

6. **適切なログ出力**
   - エラー発生時は必ずログを出力
   - 重要なビジネスイベントをログに記録
   - 機密情報を含めない

7. **適切なコメント**
   - ビジネスルールや複雑なロジックを説明
   - 注意事項や制約を明記
   - 自明なコードにはコメントを書かない

8. **キャッシュ戦略の適用**
   - リアルタイム性が必要なデータは `cache: 'no-store'`
   - キャッシュ可能なデータは適切にキャッシュ
   - データ更新時は `revalidatePath` や `revalidateTag` を使用

### 実装後

1. **Lint チェック**
   ```bash
   pnpm lint
   ```

2. **型チェック**
   ```bash
   pnpm type-check
   ```

3. **動作確認**
   - ブラウザで動作確認
   - エラーがないか確認
   - パフォーマンスを確認

## Next.js のベストプラクティス

### パフォーマンス最適化

1. **Server Components の活用**: 不要なクライアントサイドの JavaScript を削減
2. **動的インポート**: 大きなコンポーネントは動的インポート
3. **画像最適化**: Next.js の `Image` コンポーネントを使用
4. **フォント最適化**: `next/font` を使用

### セキュリティ

1. **Cookie 属性**: `Secure`、`HttpOnly`、`SameSite=Strict` を適切に設定
2. **環境変数**: 機密情報は環境変数で管理（`NEXT_PUBLIC_` プレフィックスは公開される）
3. **CSRF 対策**: 必要に応じて Double Submit Cookie トークンを実装

### データフェッチング

1. **Server Component でフェッチ**: 可能な限り Server Component でデータ取得
2. **並列フェッチ**: 複数のデータ取得は並列で実行
3. **エラーハンドリング**: 適切にエラーを処理

```typescript
// ✅ Good: 並列フェッチ
// app/admin/dashboard/page.tsx
export default async function AdminDashboard() {
	const [fans, tokens, votes] = await Promise.all([
		fetchFans(),
		fetchTokenStats(),
		fetchVotingStats(),
	]);
	
	return (
		<div>
			<FanList fans={fans} />
			<TokenStats stats={tokens} />
			<VotingStats stats={votes} />
		</div>
	);
}
```

## よくある間違いと対処法

### ❌ Bad: 不要な Client Component

```typescript
// ❌ Bad: インタラクティブでないのに Client Component
'use client';

export default function StaticContent() {
	return <Typography>静的なコンテンツ</Typography>;
}
```

```typescript
// ✅ Good: Server Component
export default function StaticContent() {
	return <Typography>静的なコンテンツ</Typography>;
}
```

### ❌ Bad: キャッシュ戦略の誤り

```typescript
// ❌ Bad: 認証関連なのにキャッシュ
const response = await fetch(`${API_BASE_URL}/api/admin/auth/login`, {
	next: { revalidate: 300 },
});
```

```typescript
// ✅ Good: 認証関連はキャッシュしない
const response = await fetch(`${API_BASE_URL}/api/admin/auth/login`, {
	cache: 'no-store',
});
```

### ❌ Bad: console.log の使用

```typescript
// ❌ Bad: console.log を使用
export default function Component() {
	console.log('デバッグ');
	return <div>コンテンツ</div>;
}
```

```typescript
// ✅ Good: デバッグ時は一時的に使用し、コミット前に削除
// または、適切なロギングライブラリを使用
```

## まとめ

このガイドラインを生成AIに渡しておけば、以下の点を理解して実装できます：

1. **Biome のコーディング規約に従う**
2. **Server Component と Client Component を適切に使い分ける**
3. **MUI を活用し、共通コンポーネントを確認・利用する**
4. **Loading / Skeleton を適切に使用する**
5. **コンポーネントを適切に分割する**
6. **Server Actions とキャッシュ戦略を最大限に活用する**
7. **適切なログ出力を行う**
8. **適切なコメントを記載する**
9. **Next.js のベストプラクティスに従う**

実装後は必ず `pnpm lint` を実行し、エラーがないことを確認してください。

## コード生成テンプレート

AI がコードを生成する際の統一性を高めるため、以下のテンプレートを使用してください。

### Server Actions のテンプレート

```typescript
// actions/<feature>/<action>.ts
'use server';

import { <Action>Api } from '@/lib/api/<feature>';
import { revalidatePath } from 'next/cache';
import type { <Action>RequestDto } from '@/types/api/<feature>';

export async function <action>Action(
	request: <Action>RequestDto,
): Promise<{ data?: <Action>ResponseDto; error?: string }> {
	try {
		const data = await <Action>Api(request);
		
		// キャッシュを無効化
		revalidatePath('/admin/<feature>');
		
		return { data };
	} catch (error) {
		return {
			error: error instanceof Error ? error.message : '予期しないエラーが発生しました',
		};
	}
}
```

### API クライアントのテンプレート

```typescript
// lib/api/<feature>.ts
import type { <Action>RequestDto, <Action>ResponseDto } from '@/types/api/<feature>';
import { API_BASE_URL } from './config';
import { getAccessToken } from './auth';

export async function <action>Api(
	request: <Action>RequestDto,
): Promise<<Action>ResponseDto> {
	const token = await getAccessToken();
	
	const response = await fetch(`${API_BASE_URL}/api/<feature>/<action>`, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
			Authorization: `Bearer ${token}`,
		},
		body: JSON.stringify(request),
		cache: 'no-store', // 書き込み操作はキャッシュしない
	});

	if (!response.ok) {
		const error = await response.json();
		throw new Error(error.message || '<アクション>に失敗しました');
	}

	return (await response.json()) as <Action>ResponseDto;
}
```

### Server Component のテンプレート

```typescript
// app/admin/<feature>/page.tsx
import <Feature>List from '@/components/admin/<feature>/<Feature>List';

export default async function <Feature>Page() {
	const data = await fetch<Feature>Data();
	
	return <Feature>List data={data} />;
}
```

### Client Component のテンプレート

```typescript
// components/admin/<feature>/<Feature>Form.tsx
'use client';

import { useState } from 'react';
import { Button, TextField, Alert } from '@mui/material';
import { <action>Action } from '@/actions/<feature>/<action>';

export default function <Feature>Form() {
	const [error, setError] = useState<string | null>(null);
	const [isPending, setIsPending] = useState(false);

	const handleSubmit = async (formData: FormData) => {
		setIsPending(true);
		setError(null);

		try {
			const result = await <action>Action({
				field1: formData.get('field1') as string,
				field2: Number(formData.get('field2')),
			});

			if (result.error) {
				setError(result.error);
			} else {
				// 成功処理（リダイレクトなど）
			}
		} catch (err) {
			setError('予期しないエラーが発生しました');
		} finally {
			setIsPending(false);
		}
	};

	return (
		<form action={handleSubmit}>
			{error && <Alert severity="error">{error}</Alert>}
			<TextField name="field1" label="フィールド1" required />
			<TextField name="field2" label="フィールド2" type="number" required />
			<Button type="submit" disabled={isPending}>
				{isPending ? '処理中...' : '送信'}
			</Button>
		</form>
	);
}
```

### エラーハンドリングの統一パターン

```typescript
// ✅ Good: 統一されたエラーハンドリング
try {
	const data = await apiCall(request);
	return { data };
} catch (error) {
	if (error instanceof ApiError) {
		return { error: error.message };
	}
	return { error: '予期しないエラーが発生しました' };
}
```

### ログ出力の統一パターン

```typescript
// ✅ Good: 統一されたログ出力形式
// Server Actions でのログ出力
import { logger } from '@/lib/logger';

export async function <action>Action(request: <Action>RequestDto) {
	logger.log('<アクション>を開始しました', {
		param1: request.param1,
	});

	try {
		const data = await <action>Api(request);
		logger.log('<アクション>が完了しました', {
			resultId: data.id,
		});
		return { data };
	} catch (error) {
		logger.error('<アクション>に失敗しました', error as Error, {
			param1: request.param1,
		});
		return { error: error instanceof Error ? error.message : '予期しないエラーが発生しました' };
	}
}
```
