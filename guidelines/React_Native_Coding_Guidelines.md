# React Native フロントエンド実装ガイドライン

## プロジェクト概要

### プロジェクト名
アイドル応援 Web3 App（ユーザー向けスマートフォンアプリ）

### 技術スタック
- **フレームワーク**: React Native（Expo）
- **ナビゲーション**: Expo Router（ファイルベースルーティング）
- **状態管理**: Zustand
- **UI ライブラリ**: React Native Paper
- **Web3 連携**: ethers.js
- **言語**: TypeScript
- **セキュアストレージ**: Expo SecureStore

### 役割
- **ユーザー向けアプリ**: ユーザーがトークンを取得・利用するためのスマートフォンアプリ
- **API 連携**: REST API を直接呼び出し、型安全な連携を実現
- **Web3 機能**: ウォレット管理、トークン残高表示、投票機能を提供
- **UI 統一**: React Native Paper を使用し、統一されたデザインとします

### モノレポ構造
このプロジェクトはモノレポで管理されており、以下のプロジェクトで構成されています：
- **api**: NestJS によるバックエンド API
- **web**: Next.js による運営管理画面（Web アプリケーション）
- **mobile**: React Native によるユーザー向けアプリ（このプロジェクト）
- **contract**: スマートコントラクト（Polygon zkEVM）

### mobile と api の関係性

**API 呼び出し**:
- Mobile アプリは REST API を直接呼び出す
- API クライアントは `lib/api/` に配置
- 認証トークンは Expo SecureStore に保存し、API 呼び出し時に自動的に付与

**型定義の共有**:
- API の型定義は Swagger デコレータから自動生成し、mobile プロジェクトで共有
- 生成された型は `types/` ディレクトリに配置
- 型の不整合を防ぐため、API 仕様変更時は必ず型を再生成

**共通モジュールの利用**:
- エラーメッセージ、バリデーションルール、型定義、定数などは `@shared/` からインポート
- 複数プロジェクト間で一貫性を保つため、共通モジュールを優先的に使用
- 詳細は `Shared_Module_Guidelines.md` を参照

**認証とセキュリティ**:
- 認証トークンは Expo SecureStore に保存
- 秘密鍵は Keychain/Keystore に保存（システムでは管理しない）
- EIP-1193 に準拠したウォレット実装

## ゴール

- React Native と Expo のベストプラクティスに従い、生成AIでも安全に実装を追加できるようにする
- Biome による静的解析を必須チェックポイントとして高速な CI/CD を実現する
- UI/UX を考慮した実装を行う
- 保守性と再利用性を重視したコンポーネント設計を行う
- API との型安全な連携を実現する
- セキュアな認証と秘密鍵管理を実現する
- Web3 機能を安全に実装する

## ディレクトリ構成（src/mobile）

```
src/mobile/
├── app/                    # Expo Router（ファイルベースルーティング）
│   ├── (auth)/            # 認証関連画面
│   │   ├── sign-in.tsx    # ログイン画面
│   │   └── sign-up.tsx    # 登録画面
│   ├── (tabs)/            # タブナビゲーション
│   │   ├── index.tsx      # ホーム画面
│   │   ├── token.tsx      # トークン画面
│   │   ├── voting.tsx     # 投票画面
│   │   └── profile.tsx    # プロフィール画面
│   └── _layout.tsx        # ルートレイアウト
├── components/            # コンポーネント
│   ├── common/           # 共通コンポーネント
│   │   ├── Button.tsx
│   │   ├── Card.tsx
│   │   └── Loading.tsx
│   ├── features/         # 機能別コンポーネント
│   │   ├── token/        # トークン関連
│   │   │   ├── TokenBalance.tsx
│   │   │   └── TokenHistory.tsx
│   │   ├── voting/       # 投票関連
│   │   │   ├── VotingCard.tsx
│   │   │   └── VotingForm.tsx
│   │   ├── fan/          # ファン関連
│   │   │   ├── FanProfile.tsx
│   │   │   └── FanSettings.tsx
│   │   └── event/       # イベント関連
│   │       ├── EventCard.tsx
│   │       └── EventList.tsx
│   └── ui/               # UI コンポーネント（React Native Paper のラッパー）
│       ├── Button.tsx
│       └── TextInput.tsx
├── lib/                   # ライブラリ・ユーティリティ
│   ├── api/              # API クライアント
│   │   ├── client.ts    # API クライアント設定
│   │   ├── auth.ts      # 認証関連 API
│   │   ├── token.ts     # トークン関連 API
│   │   └── voting.ts    # 投票関連 API
│   ├── auth/             # 認証関連
│   │   └── auth.ts      # 認証ロジック
│   ├── storage/          # セキュアストレージ（Expo SecureStore）
│   │   ├── token.ts     # 認証トークン管理
│   │   └── wallet.ts    # ウォレット情報管理
│   ├── wallet/           # ウォレット関連（ethers.js）
│   │   ├── wallet.ts    # ウォレット作成・管理
│   │   └── transaction.ts # トランザクション送信
│   └── logger.ts         # ロガー
├── store/                 # Zustand ストア
│   ├── auth.ts           # 認証状態
│   ├── token.ts          # トークン状態
│   └── voting.ts         # 投票状態
└── types/                 # 型定義（OpenAPI から自動生成）
    ├── api/              # API 型定義
    └── wallet.ts         # ウォレット型定義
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
- **型インポート**: 型のみをインポートする場合は `import type` を使用

### 命名規則

- **コンポーネント**: PascalCase（例: `TokenBalance.tsx`）
- **ファイル名**: PascalCase（コンポーネント）、camelCase（ユーティリティ）
- **変数・関数**: camelCase
- **定数**: UPPER_SNAKE_CASE
- **型・インターフェース**: PascalCase

## コンポーネント設計

### 関数コンポーネントを使用

- **関数コンポーネント**: すべてのコンポーネントは関数コンポーネントで実装
- **Hooks**: React Hooks（`useState`、`useEffect`、`useCallback` など）を適切に使用

```typescript
// ✅ Good: 関数コンポーネント
import { View, Text } from 'react-native';
import type { FC } from 'react';

interface TokenBalanceProps {
	balance: number;
}

export const TokenBalance: FC<TokenBalanceProps> = ({ balance }) => {
	return (
		<View>
			<Text>残高: {balance} トークン</Text>
		</View>
	);
};
```

### コンポーネントの分割

- **単一責任の原則**: 1つのコンポーネントは1つの責務を持つ
- **適切な粒度**: 再利用可能な単位で分割
- **機能別に配置**: 機能ごとに `components/features/` に配置

```typescript
// ✅ Good: 適切に分割されたコンポーネント
// components/features/token/TokenBalance.tsx
import { View, Text } from 'react-native';
import { Card } from 'react-native-paper';
import type { FC } from 'react';

interface TokenBalanceProps {
	balance: number;
}

export const TokenBalance: FC<TokenBalanceProps> = ({ balance }) => {
	return (
		<Card>
			<Card.Content>
				<Text>残高: {balance} トークン</Text>
			</Card.Content>
		</Card>
	);
};

// components/features/token/TokenHistory.tsx
import { FlatList } from 'react-native';
import type { FC } from 'react';
import type { TokenTransaction } from '@/types/api/token';

interface TokenHistoryProps {
	transactions: TokenTransaction[];
}

export const TokenHistory: FC<TokenHistoryProps> = ({ transactions }) => {
	return (
		<FlatList
			data={transactions}
			keyExtractor={(item) => item.id}
			renderItem={({ item }) => (
				<View>
					<Text>{item.amount} トークン</Text>
				</View>
			)}
		/>
	);
};
```

### React Native Paper の使用

- **UI ライブラリ**: React Native Paper のコンポーネントを優先的に使用
- **テーマ**: アプリ全体で統一されたテーマを適用
- **カスタマイズ**: 必要に応じて `components/ui/` にラッパーコンポーネントを作成

```typescript
// ✅ Good: React Native Paper の使用
import { Card, Button, TextInput } from 'react-native-paper';
import { View } from 'react-native';

export const VotingForm = () => {
	return (
		<Card>
			<Card.Content>
				<TextInput label="投票内容" mode="outlined" />
				<Button mode="contained" onPress={handleSubmit}>
					投票する
				</Button>
			</Card.Content>
		</Card>
	);
};
```

### スタイリング

- **StyleSheet**: `StyleSheet.create` を使用してスタイルを定義
- **インラインスタイル**: 最小限に抑える（動的な値のみ）
- **テーマ**: React Native Paper のテーマを使用

```typescript
// ✅ Good: StyleSheet を使用
import { StyleSheet, View, Text } from 'react-native';

const styles = StyleSheet.create({
	container: {
		flex: 1,
		padding: 16,
	},
	title: {
		fontSize: 24,
		fontWeight: 'bold',
		marginBottom: 16,
	},
});

export const TokenScreen = () => {
	return (
		<View style={styles.container}>
			<Text style={styles.title}>トークン残高</Text>
		</View>
	);
};
```

### パフォーマンス最適化

- **React.memo**: 不要な再レンダリングを防ぐ
- **useMemo**: 計算コストの高い値をメモ化
- **useCallback**: 関数をメモ化して子コンポーネントの再レンダリングを防ぐ

```typescript
// ✅ Good: パフォーマンス最適化
import { memo, useMemo, useCallback } from 'react';
import { FlatList } from 'react-native';

interface TokenListProps {
	tokens: Token[];
	onTokenPress: (tokenId: string) => void;
}

export const TokenList = memo<TokenListProps>(({ tokens, onTokenPress }) => {
	const sortedTokens = useMemo(
		() => [...tokens].sort((a, b) => b.amount - a.amount),
		[tokens],
	);

	const handleTokenPress = useCallback(
		(tokenId: string) => {
			onTokenPress(tokenId);
		},
		[onTokenPress],
	);

	return (
		<FlatList
			data={sortedTokens}
			keyExtractor={(item) => item.id}
			renderItem={({ item }) => (
				<TokenCard token={item} onPress={handleTokenPress} />
			)}
		/>
	);
});
```

## API との連携

### API クライアントの実装パターン

**配置場所**: `lib/api/`

**実装方針**:
- 機能ごとに API クライアント関数を分離
- 認証トークンの管理を統一
- エラーハンドリングを統一
- 型安全性を確保（自動生成された型を使用）

```typescript
// ✅ Good: API クライアントの実装例
// lib/api/client.ts
import { getAccessToken } from '@/lib/storage/token';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL ?? 'http://localhost:3000';

export async function apiRequest<T>(
	endpoint: string,
	options: RequestInit = {},
): Promise<T> {
	const token = await getAccessToken();

	const response = await fetch(`${API_BASE_URL}${endpoint}`, {
		...options,
		headers: {
			'Content-Type': 'application/json',
			...(token && { Authorization: `Bearer ${token}` }),
			...options.headers,
		},
	});

	if (!response.ok) {
		const error = await response.json();
		// 共通モジュールのエラーメッセージを使用
		const { getErrorMessage } = await import('@shared/messages/errors');
		throw new Error(error.message || getErrorMessage('NETWORK_ERROR'));
	}

	return (await response.json()) as T;
}

// lib/api/token.ts
import { apiRequest } from './client';
import type { TokenBalanceResponseDto, TokenHistoryResponseDto } from '@/types/api/token';

export async function getTokenBalance(): Promise<TokenBalanceResponseDto> {
	return apiRequest<TokenBalanceResponseDto>('/api/token/balance');
}

export async function getTokenHistory(): Promise<TokenHistoryResponseDto> {
	return apiRequest<TokenHistoryResponseDto>('/api/token/history');
}

export async function mintToken(
	request: MintTokenRequestDto,
): Promise<MintTokenResponseDto> {
	return apiRequest<MintTokenResponseDto>('/api/token/mint', {
		method: 'POST',
		body: JSON.stringify(request),
	});
}
```

### 型定義の自動生成とインポート

**型定義の生成**:
- OpenAPI 仕様から TypeScript 型を自動生成（`openapi-typescript` など）
- 生成された型は `types/api/` ディレクトリに配置
- API 仕様変更時は必ず型を再生成

**型定義のインポート**:
```typescript
// ✅ Good: 自動生成された型と共通モジュールの型定義をインポート
import type { MintTokenRequestDto, MintTokenResponseDto } from '@/types/api/token';
import type { VoteRequestDto, VoteResponseDto } from '@/types/api/voting';
import type { Fan } from '@shared/types/domain/fan';
import type { ApiResponse, ApiError } from '@shared/types/api/common';
```

### 認証トークンの管理

**実装方針**:
- 認証トークンは Expo SecureStore に保存
- API 呼び出し時に自動的にトークンを付与
- トークンの取得とリフレッシュを統一管理

```typescript
// ✅ Good: 認証トークンの管理
// lib/storage/token.ts
import * as SecureStore from 'expo-secure-store';

const ACCESS_TOKEN_KEY = 'accessToken';
const REFRESH_TOKEN_KEY = 'refreshToken';

export async function saveAccessToken(token: string): Promise<void> {
	await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, token);
}

export async function getAccessToken(): Promise<string | null> {
	return await SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
}

export async function removeAccessToken(): Promise<void> {
	await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
}

export async function saveRefreshToken(token: string): Promise<void> {
	await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, token);
}

export async function getRefreshToken(): Promise<string | null> {
	return await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
}
```

### リトライロジック

**実装方針**:
- ネットワークエラー時に自動リトライ
- 認証エラー時はトークンをリフレッシュしてリトライ

```typescript
// ✅ Good: リトライロジック
// lib/api/client.ts
export async function apiRequestWithRetry<T>(
	endpoint: string,
	options: RequestInit = {},
	maxRetries = 3,
): Promise<T> {
	for (let i = 0; i < maxRetries; i++) {
		try {
			return await apiRequest<T>(endpoint, options);
		} catch (error) {
			if (i === maxRetries - 1) {
				throw error;
			}
			// リトライ前に少し待機
			await new Promise((resolve) => setTimeout(resolve, 1000 * (i + 1)));
		}
	}
	throw new Error('リトライに失敗しました');
}
```

## 状態管理（Zustand）

### ストアの作成パターン

**配置場所**: `store/`

**実装方針**:
- 機能ごとにストアを分離
- 型安全性を確保
- アクションと状態を明確に分離

```typescript
// ✅ Good: Zustand ストアの実装例
// store/auth.ts
import { create } from 'zustand';
import type { Fan } from '@/types/api/fan';

interface AuthState {
	fan: Fan | null;
	isAuthenticated: boolean;
	setFan: (fan: Fan | null) => void;
	logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
	fan: null,
	isAuthenticated: false,
	setFan: (fan) => set({ fan, isAuthenticated: !!fan }),
	logout: () => set({ fan: null, isAuthenticated: false }),
}));
```

### 認証状態の管理

```typescript
// ✅ Good: 認証状態の管理
// store/auth.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Fan } from '@/types/api/fan';
import { saveAccessToken, removeAccessToken } from '@/lib/storage/token';

interface AuthState {
	fan: Fan | null;
	isAuthenticated: boolean;
	setFan: (fan: Fan | null) => void;
	login: (fan: Fan, token: string) => Promise<void>;
	logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
	persist(
		(set) => ({
			fan: null,
			isAuthenticated: false,
			setFan: (fan) => set({ fan, isAuthenticated: !!fan }),
			login: async (fan, token) => {
				await saveAccessToken(token);
				set({ fan, isAuthenticated: true });
			},
			logout: async () => {
				await removeAccessToken();
				set({ fan: null, isAuthenticated: false });
			},
		}),
		{
			name: 'auth-storage',
		},
	),
);
```

### トークン状態の管理

```typescript
// ✅ Good: トークン状態の管理
// store/token.ts
import { create } from 'zustand';
import { getTokenBalance } from '@/lib/api/token';
import type { TokenBalanceResponseDto } from '@/types/api/token';

interface TokenState {
	balance: number;
	isLoading: boolean;
	error: string | null;
	fetchBalance: () => Promise<void>;
}

export const useTokenStore = create<TokenState>((set) => ({
	balance: 0,
	isLoading: false,
	error: null,
	fetchBalance: async () => {
		set({ isLoading: true, error: null });
		try {
			const response = await getTokenBalance();
			set({ balance: response.balance, isLoading: false });
		} catch (error) {
			set({
				error: error instanceof Error ? error.message : '残高取得に失敗しました',
				isLoading: false,
			});
		}
	},
}));
```

### ストアの使用例

```typescript
// ✅ Good: ストアの使用例
// components/features/token/TokenBalance.tsx
import { useEffect } from 'react';
import { View, Text } from 'react-native';
import { useTokenStore } from '@/store/token';

export const TokenBalance = () => {
	const { balance, isLoading, error, fetchBalance } = useTokenStore();

	useEffect(() => {
		fetchBalance();
	}, [fetchBalance]);

	if (isLoading) {
		return <Text>読み込み中...</Text>;
	}

	if (error) {
		return <Text>エラー: {error}</Text>;
	}

	return (
		<View>
			<Text>残高: {balance} トークン</Text>
		</View>
	);
};
```

## ナビゲーション（Expo Router）

### ファイルベースルーティング

**実装方針**:
- Expo Router のファイルベースルーティングを使用
- ディレクトリ構造がそのままルート構造になる
- `(auth)` や `(tabs)` のようなルートグループを使用

```typescript
// ✅ Good: ファイルベースルーティング
// app/_layout.tsx
import { Stack } from 'expo-router';

export default function RootLayout() {
	return (
		<Stack>
			<Stack.Screen name="(auth)" options={{ headerShown: false }} />
			<Stack.Screen name="(tabs)" options={{ headerShown: false }} />
		</Stack>
	);
}

// app/(auth)/sign-in.tsx
import { View, TextInput, Button } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '@/store/auth';

export default function SignInScreen() {
	const router = useRouter();
	const { login } = useAuthStore();

	const handleSignIn = async () => {
		// ログイン処理
		await login(fan, token);
		router.replace('/(tabs)');
	};

	return (
		<View>
			<TextInput placeholder="ログインID" />
			<Button title="ログイン" onPress={handleSignIn} />
		</View>
	);
}
```

### タブナビゲーション

```typescript
// ✅ Good: タブナビゲーション
// app/(tabs)/_layout.tsx
import { Tabs } from 'expo-router';

export default function TabsLayout() {
	return (
		<Tabs>
			<Tabs.Screen
				name="index"
				options={{
					title: 'ホーム',
					tabBarIcon: ({ color }) => <Icon name="home" color={color} />,
				}}
			/>
			<Tabs.Screen
				name="token"
				options={{
					title: 'トークン',
					tabBarIcon: ({ color }) => <Icon name="token" color={color} />,
				}}
			/>
			<Tabs.Screen
				name="voting"
				options={{
					title: '投票',
					tabBarIcon: ({ color }) => <Icon name="vote" color={color} />,
				}}
			/>
			<Tabs.Screen
				name="profile"
				options={{
					title: 'プロフィール',
					tabBarIcon: ({ color }) => <Icon name="profile" color={color} />,
				}}
			/>
		</Tabs>
	);
}
```

### 認証フロー

```typescript
// ✅ Good: 認証フロー
// app/_layout.tsx
import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { useRouter, useSegments } from 'expo-router';
import { useAuthStore } from '@/store/auth';

export default function RootLayout() {
	const router = useRouter();
	const segments = useSegments();
	const { isAuthenticated } = useAuthStore();

	useEffect(() => {
		const inAuthGroup = segments[0] === '(auth)';

		if (!isAuthenticated && !inAuthGroup) {
			router.replace('/(auth)/sign-in');
		} else if (isAuthenticated && inAuthGroup) {
			router.replace('/(tabs)');
		}
	}, [isAuthenticated, segments]);

	return (
		<Stack>
			<Stack.Screen name="(auth)" options={{ headerShown: false }} />
			<Stack.Screen name="(tabs)" options={{ headerShown: false }} />
		</Stack>
	);
}
```

### 画面遷移

```typescript
// ✅ Good: 画面遷移
import { useRouter } from 'expo-router';

export const TokenCard = ({ tokenId }: { tokenId: string }) => {
	const router = useRouter();

	const handlePress = () => {
		router.push(`/token/${tokenId}`);
	};

	return <Button title="詳細を見る" onPress={handlePress} />;
};
```

## セキュアストレージ

### Expo SecureStore の使用

**実装方針**:
- 認証トークンは Expo SecureStore に保存
- 秘密鍵は Keychain/Keystore に保存（システムでは管理しない）
- エラーハンドリングを適切に行う

```typescript
// ✅ Good: セキュアストレージの実装
// lib/storage/token.ts
import * as SecureStore from 'expo-secure-store';

const ACCESS_TOKEN_KEY = 'accessToken';
const REFRESH_TOKEN_KEY = 'refreshToken';

export async function saveAccessToken(token: string): Promise<void> {
	try {
		await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, token);
	} catch (error) {
		throw new Error('認証トークンの保存に失敗しました');
	}
}

export async function getAccessToken(): Promise<string | null> {
	try {
		return await SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
	} catch (error) {
		return null;
	}
}

export async function removeAccessToken(): Promise<void> {
	try {
		await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
	} catch (error) {
		// エラーを無視（既に削除されている可能性がある）
	}
}
```

### 秘密鍵の管理

```typescript
// ✅ Good: 秘密鍵の管理
// lib/storage/wallet.ts
import * as SecureStore from 'expo-secure-store';

const PRIVATE_KEY_KEY = 'walletPrivateKey';
const WALLET_ADDRESS_KEY = 'walletAddress';

export async function savePrivateKey(privateKey: string): Promise<void> {
	try {
		await SecureStore.setItemAsync(PRIVATE_KEY_KEY, privateKey);
	} catch (error) {
		throw new Error('秘密鍵の保存に失敗しました');
	}
}

export async function getPrivateKey(): Promise<string | null> {
	try {
		return await SecureStore.getItemAsync(PRIVATE_KEY_KEY);
	} catch (error) {
		return null;
	}
}

export async function removePrivateKey(): Promise<void> {
	try {
		await SecureStore.deleteItemAsync(PRIVATE_KEY_KEY);
		await SecureStore.deleteItemAsync(WALLET_ADDRESS_KEY);
	} catch (error) {
		// エラーを無視
	}
}
```

## Web3 連携

### ethers.js の使用方法

**実装方針**:
- ethers.js を使用して Polygon zkEVM と連携
- ウォレットの作成・管理
- トランザクションの送信
- イベントの監視

```typescript
// ✅ Good: ethers.js の使用方法
// lib/wallet/wallet.ts
import { ethers } from 'ethers';
import { getPrivateKey, savePrivateKey, saveWalletAddress } from '@/lib/storage/wallet';

export async function createWallet(): Promise<ethers.Wallet> {
	const wallet = ethers.Wallet.createRandom();
	await savePrivateKey(wallet.privateKey);
	await saveWalletAddress(wallet.address);
	return wallet;
}

export async function getWallet(): Promise<ethers.Wallet | null> {
	const privateKey = await getPrivateKey();
	if (!privateKey) {
		return null;
	}
	return new ethers.Wallet(privateKey);
}

export async function getWalletAddress(): Promise<string | null> {
	const wallet = await getWallet();
	return wallet?.address ?? null;
}
```

### トランザクションの送信

```typescript
// ✅ Good: トランザクションの送信
// lib/wallet/transaction.ts
import { ethers } from 'ethers';
import { getWallet } from './wallet';

const POLYGON_ZKEVM_RPC_URL = process.env.EXPO_PUBLIC_POLYGON_ZKEVM_RPC_URL ?? '';

export async function sendTransaction(
	to: string,
	amount: string,
): Promise<ethers.TransactionResponse> {
	const wallet = await getWallet();
	if (!wallet) {
		throw new Error('ウォレットが見つかりません');
	}

	const provider = new ethers.JsonRpcProvider(POLYGON_ZKEVM_RPC_URL);
	const signer = wallet.connect(provider);

	const tx = await signer.sendTransaction({
		to,
		value: ethers.parseEther(amount),
	});

	return tx;
}
```

### トークン残高の取得

```typescript
// ✅ Good: トークン残高の取得
// lib/wallet/token.ts
import { ethers } from 'ethers';
import { getWallet } from './wallet';

const TOKEN_CONTRACT_ADDRESS = process.env.EXPO_PUBLIC_TOKEN_CONTRACT_ADDRESS ?? '';
const POLYGON_ZKEVM_RPC_URL = process.env.EXPO_PUBLIC_POLYGON_ZKEVM_RPC_URL ?? '';

const ERC20_ABI = [
	'function balanceOf(address owner) view returns (uint256)',
	'function decimals() view returns (uint8)',
];

export async function getTokenBalance(): Promise<string> {
	const wallet = await getWallet();
	if (!wallet) {
		throw new Error('ウォレットが見つかりません');
	}

	const provider = new ethers.JsonRpcProvider(POLYGON_ZKEVM_RPC_URL);
	const contract = new ethers.Contract(TOKEN_CONTRACT_ADDRESS, ERC20_ABI, provider);

	const balance = await contract.balanceOf(wallet.address);
	const decimals = await contract.decimals();

	return ethers.formatUnits(balance, decimals);
}
```

### イベントの監視

```typescript
// ✅ Good: イベントの監視
// lib/wallet/events.ts
import { ethers } from 'ethers';

const TOKEN_CONTRACT_ADDRESS = process.env.EXPO_PUBLIC_TOKEN_CONTRACT_ADDRESS ?? '';
const POLYGON_ZKEVM_RPC_URL = process.env.EXPO_PUBLIC_POLYGON_ZKEVM_RPC_URL ?? '';

export function watchTokenTransfer(
	onTransfer: (from: string, to: string, amount: string) => void,
): () => void {
	const provider = new ethers.JsonRpcProvider(POLYGON_ZKEVM_RPC_URL);
	const contract = new ethers.Contract(
		TOKEN_CONTRACT_ADDRESS,
		['event Transfer(address indexed from, address indexed to, uint256 value)'],
		provider,
	);

	const filter = contract.filters.Transfer();
	const listener = (from: string, to: string, amount: bigint) => {
		onTransfer(from, to, ethers.formatEther(amount));
	};

	contract.on(filter, listener);

	// クリーンアップ関数を返す
	return () => {
		contract.off(filter, listener);
	};
}
```

### EIP-1193 準拠のウォレット実装

```typescript
// ✅ Good: EIP-1193 準拠のウォレット実装
// lib/wallet/provider.ts
import { ethers } from 'ethers';
import { getWallet } from './wallet';

export class CustomWalletProvider implements ethers.Eip1193Provider {
	async request(args: { method: string; params?: unknown[] }): Promise<unknown> {
		const wallet = await getWallet();
		if (!wallet) {
			throw new Error('ウォレットが見つかりません');
		}

		switch (args.method) {
			case 'eth_accounts':
				return [wallet.address];
			case 'eth_requestAccounts':
				return [wallet.address];
			case 'eth_sendTransaction':
				// トランザクション送信処理
				break;
			default:
				throw new Error(`未対応のメソッド: ${args.method}`);
		}
	}
}
```

## エラーハンドリング

### API エラーの統一処理

**実装方針**:
- API エラーを統一された形式で処理
- エラーメッセージは共通モジュールから取得
- ログ出力を適切に行う

```typescript
// ✅ Good: API エラーの統一処理（共通モジュールのエラーメッセージを使用）
// lib/api/error-handler.ts
import { getErrorMessage, type ErrorCode } from '@shared/messages/errors';

export class ApiError extends Error {
	constructor(
		public readonly statusCode: number,
		public readonly code: ErrorCode,
		message: string,
	) {
		super(message);
		this.name = 'ApiError';
	}
}

export function handleApiError(error: unknown): string {
	if (error instanceof ApiError) {
		// 共通モジュールのエラーメッセージを使用
		return getErrorMessage(error.code);
	}
	if (error instanceof Error) {
		return error.message;
	}
	// 共通モジュールのエラーメッセージを使用
	return getErrorMessage('UNKNOWN_ERROR');
}

// 使用例
import { Alert } from 'react-native';

try {
	const data = await apiRequest('/api/token/balance');
} catch (error) {
	const message = handleApiError(error);
	Alert.alert('エラー', message);
}
```

### ネットワークエラーの処理

```typescript
// ✅ Good: ネットワークエラーの処理
// lib/api/client.ts
export async function apiRequest<T>(
	endpoint: string,
	options: RequestInit = {},
): Promise<T> {
	try {
		const response = await fetch(`${API_BASE_URL}${endpoint}`, options);
		// ...
	} catch (error) {
		if (error instanceof TypeError && error.message === 'Network request failed') {
			throw new Error('ネットワーク接続に失敗しました。インターネット接続を確認してください。');
		}
		throw error;
	}
}
```

### エラー境界（Error Boundary）

```typescript
// ✅ Good: エラー境界の実装
// components/common/ErrorBoundary.tsx
import React, { Component, type ReactNode } from 'react';
import { View, Text, Button } from 'react-native';

interface Props {
	children: ReactNode;
}

interface State {
	hasError: boolean;
	error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
	constructor(props: Props) {
		super(props);
		this.state = { hasError: false, error: null };
	}

	static getDerivedStateFromError(error: Error): State {
		return { hasError: true, error };
	}

	componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
		// エラーログを出力
		logger.error('エラー境界でエラーをキャッチしました', error, {
			errorInfo,
		});
	}

	render() {
		if (this.state.hasError) {
			return (
				<View>
					<Text>エラーが発生しました</Text>
					<Text>{this.state.error?.message}</Text>
					<Button
						title="再試行"
						onPress={() => this.setState({ hasError: false, error: null })}
					/>
				</View>
			);
		}

		return this.props.children;
	}
}
```

### ユーザーフレンドリーなエラーメッセージ

```typescript
// ✅ Good: ユーザーフレンドリーなエラーメッセージ（共通モジュールのエラーメッセージを使用）
// lib/api/error-messages.ts
import { getErrorMessage, type ErrorCode } from '@shared/messages/errors';

export function getUserFriendlyErrorMessage(error: unknown): string {
	if (error instanceof ApiError) {
		// 共通モジュールのエラーメッセージを使用
		return getErrorMessage(error.code);
	}
	// 共通モジュールのエラーメッセージを使用
	return getErrorMessage('UNKNOWN_ERROR');
}
```

## ログ出力

### ロガーの使用方法

**実装方針**:
- `console.log` は使用しない（Biome の設定で禁止）
- ロガーを使用してログを出力
- エラー発生時は必ずログを出力
- 重要なビジネスイベントをログに記録
- 機密情報を含めない

```typescript
// ✅ Good: ロガーの実装
// lib/logger.ts
type LogLevel = 'log' | 'warn' | 'error';

interface LogContext {
	[key: string]: unknown;
}

class Logger {
	private log(level: LogLevel, message: string, context?: LogContext): void {
		if (__DEV__) {
			const timestamp = new Date().toISOString();
			const contextStr = context ? ` ${JSON.stringify(context)}` : '';
			// eslint-disable-next-line no-console
			console[level](`[${timestamp}] ${message}${contextStr}`);
		}
		// 本番環境では外部ログサービスに送信
	}

	log(message: string, context?: LogContext): void {
		this.log('log', message, context);
	}

	warn(message: string, context?: LogContext): void {
		this.log('warn', message, context);
	}

	error(message: string, error: Error, context?: LogContext): void {
		this.log('error', message, {
			...context,
			error: {
				name: error.name,
				message: error.message,
				stack: error.stack,
			},
		});
	}
}

export const logger = new Logger();
```

### エラー発生時のログ出力

```typescript
// ✅ Good: エラー発生時のログ出力
// lib/api/token.ts
import { logger } from '@/lib/logger';

export async function getTokenBalance(): Promise<TokenBalanceResponseDto> {
	try {
		logger.log('トークン残高取得を開始しました');
		const response = await apiRequest<TokenBalanceResponseDto>('/api/token/balance');
		logger.log('トークン残高取得に成功しました', { balance: response.balance });
		return response;
	} catch (error) {
		logger.error('トークン残高取得に失敗しました', error as Error, {
			endpoint: '/api/token/balance',
		});
		throw error;
	}
}
```

### 重要なビジネスイベントのログ記録

```typescript
// ✅ Good: 重要なビジネスイベントのログ記録
// components/features/voting/VotingForm.tsx
import { logger } from '@/lib/logger';

export const VotingForm = () => {
	const handleSubmit = async (voteData: VoteRequestDto) => {
		logger.log('投票を開始しました', {
			eventId: voteData.eventId,
			optionId: voteData.optionId,
		});

		try {
			await submitVote(voteData);
			logger.log('投票に成功しました', {
				eventId: voteData.eventId,
				optionId: voteData.optionId,
			});
		} catch (error) {
			logger.error('投票に失敗しました', error as Error, {
				eventId: voteData.eventId,
				optionId: voteData.optionId,
			});
		}
	};
};
```

### 機密情報の除外

```typescript
// ❌ Bad: 機密情報をログに出力
logger.log('ログインしました', {
	loginId: 'user@example.com',
	password: 'secret123', // 機密情報
	token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...', // 機密情報
});

// ✅ Good: 機密情報を除外
logger.log('ログインしました', {
	loginId: 'user@example.com',
	// password と token はログに出力しない
});
```

## テスト

### ユニットテスト（Jest）

**実装方針**:
- ユーティリティ関数やビジネスロジックをテスト
- テストファイルは `*.test.ts` または `*.spec.ts` の拡張子を使用

```typescript
// ✅ Good: ユニットテストの例
// lib/api/token.test.ts
import { getTokenBalance } from './token';
import { apiRequest } from './client';

jest.mock('./client');

describe('getTokenBalance', () => {
	it('トークン残高を取得できる', async () => {
		const mockResponse = { balance: 100 };
		(apiRequest as jest.Mock).mockResolvedValue(mockResponse);

		const result = await getTokenBalance();

		expect(result).toEqual(mockResponse);
		expect(apiRequest).toHaveBeenCalledWith('/api/token/balance');
	});
});
```

### コンポーネントテスト（React Native Testing Library）

**実装方針**:
- コンポーネントのレンダリングとインタラクションをテスト
- ユーザーの視点でテストを記述

```typescript
// ✅ Good: コンポーネントテストの例
// components/features/token/TokenBalance.test.tsx
import { render, screen } from '@testing-library/react-native';
import { TokenBalance } from './TokenBalance';

describe('TokenBalance', () => {
	it('トークン残高を表示する', () => {
		render(<TokenBalance balance={100} />);
		expect(screen.getByText('残高: 100 トークン')).toBeTruthy();
	});
});
```

### E2E テスト（Detox または Maestro）

**実装方針**:
- 主要なユーザーフローを E2E テストでカバー
- 認証フロー、トークン取得、投票機能などをテスト

```typescript
// ✅ Good: E2E テストの例（Detox）
// e2e/token.e2e.ts
describe('トークン機能', () => {
	beforeAll(async () => {
		await device.launchApp();
	});

	it('トークン残高を表示できる', async () => {
		await element(by.id('token-tab')).tap();
		await expect(element(by.id('token-balance'))).toBeVisible();
	});
});
```

## コード生成テンプレート

AI がコードを生成する際の統一性を高めるため、以下のテンプレートを使用してください。

### コンポーネントのテンプレート

```typescript
// components/features/<feature>/<Component>.tsx
import { memo, useCallback } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Card, Button } from 'react-native-paper';
import type { FC } from 'react';

interface <Component>Props {
	// props の定義
}

export const <Component>: FC<<Component>Props> = memo(({ /* props */ }) => {
	const handleAction = useCallback(() => {
		// アクション処理
	}, []);

	return (
		<Card>
			<Card.Content>
				<Text style={styles.title}><タイトル></Text>
				<Button mode="contained" onPress={handleAction}>
					<アクション>
				</Button>
			</Card.Content>
		</Card>
	);
});

const styles = StyleSheet.create({
	title: {
		fontSize: 18,
		fontWeight: 'bold',
		marginBottom: 16,
	},
});
```

### API クライアントのテンプレート

```typescript
// lib/api/<feature>.ts
import { apiRequest } from './client';
import type { <Action>RequestDto, <Action>ResponseDto } from '@/types/api/<feature>';
import { getErrorMessage } from '@shared/messages/errors';

export async function <action>Api(
	request: <Action>RequestDto,
): Promise<<Action>ResponseDto> {
	try {
		return await apiRequest<<Action>ResponseDto>('/api/<feature>/<action>', {
			method: 'POST',
			body: JSON.stringify(request),
		});
	} catch (error) {
		// 共通モジュールのエラーメッセージを使用
		throw new Error(getErrorMessage('NETWORK_ERROR'));
	}
}

export async function get<Feature>Data(): Promise<<Feature>ResponseDto> {
	return apiRequest<<Feature>ResponseDto>('/api/<feature>');
}
```

### Zustand ストアのテンプレート

```typescript
// store/<feature>.ts
import { create } from 'zustand';
import type { <Feature> } from '@/types/api/<feature>';

interface <Feature>State {
	data: <Feature> | null;
	isLoading: boolean;
	error: string | null;
	fetchData: () => Promise<void>;
	setData: (data: <Feature> | null) => void;
}

export const use<Feature>Store = create<<Feature>State>((set) => ({
	data: null,
	isLoading: false,
	error: null,
	fetchData: async () => {
		set({ isLoading: true, error: null });
		try {
			const data = await get<Feature>Data();
			set({ data, isLoading: false });
		} catch (error) {
			set({
				error: error instanceof Error ? error.message : '<エラーメッセージ>',
				isLoading: false,
			});
		}
	},
	setData: (data) => set({ data }),
}));
```

### Expo Router 画面のテンプレート

```typescript
// app/(tabs)/<feature>.tsx
import { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { use<Feature>Store } from '@/store/<feature>';
import { <Component> } from '@/components/features/<feature>/<Component>';

export default function <Feature>Screen() {
	const { data, isLoading, error, fetchData } = use<Feature>Store();

	useEffect(() => {
		fetchData();
	}, [fetchData]);

	if (isLoading) {
		return <Loading />;
	}

	if (error) {
		return <ErrorView message={error} />;
	}

	return (
		<View style={styles.container}>
			<<Component> data={data} />
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		padding: 16,
	},
});
```

### エラーハンドリングの統一パターン

```typescript
// ✅ Good: 統一されたエラーハンドリング（共通モジュールのエラーメッセージを使用）
import { getErrorMessage } from '@shared/messages/errors';

try {
	const data = await apiCall(request);
	return { data };
} catch (error) {
	const message = handleApiError(error);
	logger.error('<アクション>に失敗しました', error as Error, {
		context: '<コンテキスト>',
	});
	// 共通モジュールのエラーメッセージを使用
	return { error: message || getErrorMessage('UNKNOWN_ERROR') };
}
```

### ログ出力の統一パターン

```typescript
// ✅ Good: 統一されたログ出力形式
// 開始ログ
logger.log('<アクション>を開始しました', {
	param1: value1,
	param2: value2,
});

try {
	const result = await performAction();
	logger.log('<アクション>が完了しました', {
		resultId: result.id,
	});
	return result;
} catch (error) {
	logger.error('<アクション>に失敗しました', error as Error, {
		param1: value1,
	});
	throw error;
}
```

## 実装フロー（AI向けチェックリスト）

### 実装前

1. **共通コンポーネントの確認**
   - `components/common/` に既存のコンポーネントがあるか確認
   - 既存のコンポーネントで要件を満たせるか確認

2. **再利用性の判断**
   - 実装するコンポーネントが他画面・他機能で再利用できるか判断
   - 再利用可能な場合は共通コンポーネント化を検討

3. **API との連携方法の確認**
   - 必要な API エンドポイントを確認
   - 型定義が自動生成されているか確認
   - API クライアント関数が既に存在するか確認

4. **状態管理の決定**
   - ローカル状態で十分か、Zustand ストアが必要か判断
   - 既存のストアで要件を満たせるか確認

### 実装中

1. **Biome の規約に従う**
   - タブ、シングルクォート、セミコロン必須
   - `console.log` は使用しない（代わりにロガーを使用）
   - `any` は使用しない

2. **API との連携**
   - API クライアント関数を使用
   - 自動生成された型定義を使用
   - エラーハンドリングを統一

3. **コンポーネントの適切な分割**
   - 単一責任の原則
   - 適切な粒度
   - 再利用性

4. **パフォーマンス最適化**
   - 不要な再レンダリングを防ぐ（`React.memo`、`useMemo`、`useCallback`）
   - リストの場合は `FlatList` を使用

5. **エラーハンドリング**
   - API エラーを適切に処理
   - ユーザーフレンドリーなエラーメッセージを表示
   - エラー境界を適切に使用

6. **適切なログ出力**
   - エラー発生時は必ずログを出力
   - 重要なビジネスイベントをログに記録
   - 機密情報を含めない

7. **セキュアストレージの使用**
   - 認証トークンは Expo SecureStore に保存
   - 秘密鍵は Keychain/Keystore に保存
   - 機密情報をログに出力しない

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
   - 実機またはエミュレーターで動作確認
   - エラーがないか確認
   - パフォーマンスを確認

4. **テスト**
   - ユニットテストを追加
   - コンポーネントテストを追加
   - 必要に応じて E2E テストを追加
