# Backend AI Coding Guidelines

## プロジェクト概要

### プロジェクト名
アイドル応援 Web3 App

### 技術スタック
- **フレームワーク**: NestJS
- **データベース**: PostgreSQL（Prisma ORM）
- **ブロックチェーン**: Polygon zkEVM
- **言語**: TypeScript
- **テスト**: Jest（Unit, Feature, E2E）

### アーキテクチャ
- **オニオンアーキテクチャ**: レイヤー分離による責務の明確化
- **ドメイン駆動設計（DDD）**: ビジネスルールを中心とした設計
- **CQRS**: 読み取りと書き込みの分離
- **境界づけられたコンテキスト（Bounded Context）**: モジュール単位での責務分離

### モノレポ構造
このプロジェクトはモノレポで管理されており、以下のプロジェクトで構成されています：
- **api**: NestJS によるバックエンド API
- **web**: Next.js による運営管理画面（Web アプリケーション）
- **mobile**: React Native によるユーザー向けアプリ（スマートフォンアプリ）
- **contract**: スマートコントラクト（Polygon zkEVM）

### プロジェクト間の関係性

**api と web の関係**:
- Web アプリケーションは Server Actions から API を呼び出す
- API の型定義は Swagger デコレータから自動生成し、web プロジェクトで共有
- Next.js のキャッシュ戦略を最大限に活用するため、API 呼び出しは Server Actions 経由

**api と mobile の関係**:
- Mobile アプリは REST API を直接呼び出す
- API の型定義は Swagger デコレータから自動生成し、mobile プロジェクトで共有
- 認証トークンはモバイルアプリのセキュアストレージに保存

**api と contract の関係**:
- API はスマートコントラクトと連携してトークン発行、転送、投票を実行
- トランザクション送信は API 側で管理（ユーザーまたはシステムがガス代を負担）
- コントラクトイベントを監視し、データベースを更新

**型定義の共有**:
- OpenAPI 仕様から TypeScript 型を自動生成
- 生成された型は各プロジェクト（web, mobile）で共有
- 型の不整合を防ぐため、API 仕様変更時は必ず型を再生成

**共通モジュールの利用**:
- エラーメッセージ、バリデーションルール、型定義、定数などは `@shared/` からインポート
- 複数プロジェクト間で一貫性を保つため、共通モジュールを優先的に使用
- 詳細は `Shared_Module_Guidelines.md` を参照

## ゴール

- オニオンアーキテクチャと境界づけられたコンテキスト（modules/*）を両立し、生成AIでも安全に実装を追加できるようにする
- Biome による静的解析と Jest テストを必須チェックポイントとして高速な CI/CD を実現する
- ドメイン駆動設計と CQRS を適用し、ビジネスルールを明確に表現する
- Swagger デコレータを Single Source of Truth として API 仕様を管理する

## ディレクトリ構成（src/api/src）

```
src/api/src/
├── core/             # 認証・ロギング・例外など横断的サービス
│   ├── logging/      # ロギングサービス
│   ├── persistence/  # Prisma など永続化サービス
│   └── jwt/          # JWT トークンサービス（利用者側と管理側で共通）
├── shared/           # ValueObject, 共通DTO, Pipes など
├── modules/
│   ├── [context]/   # Bounded Context（例: members, token-management, voting）
│   │   ├── [context].module.ts (アグリゲーションモジュール)
│   │   └── [feature]/
│   │       ├── [feature].module.ts (NestJS Module)
│   │       ├── application/ (DTO, UseCase, Commands, Queries)
│   │       ├── domain/ (Entities, ValueObjects, Repositories, DomainServices)
│   │       ├── infrastructure/ (Prisma等実装, External Services)
│   │       └── presentation/ (Controller + DTO)
└── tests/
    ├── unit/            # src/**/*.spec.ts を対象
    ├── feature/         # tests/feature/**/*.feature-spec.ts
    └── e2e/             # tests/e2e/**/*.e2e-spec.ts
```

### Bounded Context の例
- **members**: メンバー（利用者）管理（登録、認証、プロフィール管理）
- **token-management**: トークン管理（発行、転送、残高管理）
- **voting**: 投票機能（セットリスト投票、衣装投票）
- **support-activity**: 応援活動記録（ライブ参加、グッズ購入）
- **event-management**: イベント管理（イベント作成、管理）

> 各 modules/<context>/<feature> には `application → domain → infrastructure → presentation` の小さなオニオンが閉じます。外周だけが Nest/HTTP を知り、内側は Nest に依存しないようにしてください。

## コーディング規約

- **Lint & Format**: `pnpm lint`（= `biome check .`）を必ず通す。自動修正は `pnpm lint:fix`。
- **Import ルール**: 可能な限りエイリアスを使用
  - `@core/*`, `@modules/*`, `@shared/*`, `@app/*`
  - presentation から infrastructure へはモジュール境界内のみ。別モジュールの infrastructure へ直接依存しない。
- **ファイル配置**
  - DTO → `modules/<context>/<feature>/application/dto`
  - UseCase → `.../application/use-cases`
  - Repository interface → `.../domain/repositories`
  - 永続化実装 → `.../infrastructure/repositories/...`
  - Controller → `.../presentation/controllers`
  - Module → `modules/<context>/<feature>/<feature>.module.ts`（各 feature ディレクトリ直下）
- **命名**
  - UseCase: `<action>.use-case.ts`
  - DTO: `<entity>-<purpose>.dto.ts`
  - Repository トークン: `export const <NAME>_REPOSITORY = Symbol(...)`
- **生成AIへの指示テンプレ**
  1. 対象モジュール（例: `modules/fan-management/auth`）を明示
  2. 期待レイヤ（application/domain/presentation）と依存関係（注入トークン）を箇条書き
  3. 最後に `pnpm lint && pnpm test:unit` を走らせる指示を書き添える

## CQRS の実装方針

このプロジェクトでは CQRS（Command Query Responsibility Segregation）を採用し、読み取りと書き込みを分離します。

### コマンド（書き込み操作）

**配置場所**: `modules/<context>/<feature>/application/commands/`

**命名規則**: `<action>.command.ts`（例: `mint-token.command.ts`, `record-support-activity.command.ts`）

**実装方針**:
- コマンドは副作用を伴う操作（作成、更新、削除、トークン発行など）
- コマンドは結果を返さないか、最小限の情報のみを返す
- トランザクション管理はコマンドハンドラー内で行う
- ドメインイベントを発行して、読み取りモデルの更新をトリガーする

```typescript
// ✅ Good: コマンドの実装例
// modules/token-management/token-minting/application/commands/mint-token.command.ts
export class MintTokenCommand {
	constructor(
		public readonly fanId: string,
		public readonly amount: number,
		public readonly activityType: string,
	) {}
}

export class MintTokenCommandHandler {
	constructor(
		private readonly tokenRepository: ITokenRepository,
		private readonly eventPublisher: IEventPublisher,
		private readonly logger: Logger,
	) {}

	async execute(command: MintTokenCommand): Promise<void> {
		this.logger.log('トークン発行を開始しました', {
			fanId: command.fanId,
			amount: command.amount,
		});

		// ドメインロジックを実行
		const token = await this.tokenRepository.mint(
			command.fanId,
			command.amount,
			command.activityType,
		);

		// ドメインイベントを発行
		await this.eventPublisher.publish(
			new TokenMintedEvent(token.id, command.fanId, command.amount),
		);

		this.logger.log('トークン発行が完了しました', {
			tokenId: token.id,
			fanId: command.fanId,
		});
	}
}
```

### クエリ（読み取り操作）

**配置場所**: `modules/<context>/<feature>/application/queries/`

**命名規則**: `<action>.query.ts`（例: `get-token-balance.query.ts`, `get-voting-results.query.ts`）

**実装方針**:
- クエリは副作用を伴わない読み取り専用操作
- クエリは DTO を返す（ドメインエンティティを直接返さない）
- 必要に応じて読み取り専用のデータベースビューやクエリモデルを使用
- パフォーマンスを重視し、必要に応じてキャッシュを活用

```typescript
// ✅ Good: クエリの実装例
// modules/token-management/token-balance/application/queries/get-token-balance.query.ts
export class GetTokenBalanceQuery {
	constructor(public readonly fanId: string) {}
}

export interface TokenBalanceDto {
	fanId: string;
	balance: number;
	lastUpdatedAt: Date;
}

export class GetTokenBalanceQueryHandler {
	constructor(
		private readonly tokenBalanceRepository: ITokenBalanceRepository,
		private readonly logger: Logger,
	) {}

	async execute(query: GetTokenBalanceQuery): Promise<TokenBalanceDto> {
		const balance = await this.tokenBalanceRepository.findByFanId(query.fanId);

		if (!balance) {
			throw new NotFoundException(`ファンID ${query.fanId} のトークン残高が見つかりません`);
		}

		return {
			fanId: balance.fanId,
			balance: balance.amount,
			lastUpdatedAt: balance.updatedAt,
		};
	}
}
```

### コマンド/クエリの分離方法

- **UseCase の分離**: コマンドとクエリは別々の UseCase（CommandHandler/QueryHandler）として実装
- **リポジトリの分離**: 必要に応じて、書き込み用と読み取り用のリポジトリを分離
- **DTO の分離**: コマンド用の DTO とクエリ用の DTO を分離

## DDD の実装方針

このプロジェクトではドメイン駆動設計（DDD）を採用し、ビジネスルールを中心とした設計を行います。

### エンティティ

**配置場所**: `modules/<context>/<feature>/domain/entities/`

**実装方針**:
- エンティティは一意の識別子（ID）を持つ
- エンティティは可変（mutable）であり、状態を変更できる
- ビジネスルールをエンティティ内にカプセル化する
- エンティティは他のエンティティへの参照を持つことができる

```typescript
// ✅ Good: エンティティの実装例
// modules/token-management/token/domain/entities/token.entity.ts
export class Token {
	private constructor(
		private readonly id: string,
		private fanId: string,
		private amount: number,
		private activityType: string,
		private readonly createdAt: Date,
		private updatedAt: Date,
	) {}

	static create(
		id: string,
		fanId: string,
		amount: number,
		activityType: string,
	): Token {
		// ビジネスルール: トークン量は正の値でなければならない
		if (amount <= 0) {
			throw new Error('トークン量は正の値でなければなりません');
		}

		const now = new Date();
		return new Token(id, fanId, amount, activityType, now, now);
	}

	transfer(newFanId: string, transferAmount: number): void {
		// ビジネスルール: 転送量は現在の残高以下でなければならない
		if (transferAmount > this.amount) {
			throw new Error('転送量が残高を超えています');
		}

		this.amount -= transferAmount;
		this.updatedAt = new Date();
	}

	getId(): string {
		return this.id;
	}

	getFanId(): string {
		return this.fanId;
	}

	getAmount(): number {
		return this.amount;
	}
}
```

### 値オブジェクト

**配置場所**: `modules/<context>/<feature>/domain/value-objects/` または `shared/value-objects/`

**実装方針**:
- 値オブジェクトは不変（immutable）である
- 値オブジェクトは識別子を持たない
- 値オブジェクトは等価性を値で判断する
- ビジネスルールを値オブジェクト内にカプセル化する

```typescript
// ✅ Good: 値オブジェクトの実装例
// modules/token-management/token/domain/value-objects/token-amount.vo.ts
export class TokenAmount {
	private constructor(private readonly value: number) {
		// ビジネスルール: トークン量は正の値でなければならない
		if (value <= 0) {
			throw new Error('トークン量は正の値でなければなりません');
		}
	}

	static create(value: number): TokenAmount {
		return new TokenAmount(value);
	}

	getValue(): number {
		return this.value;
	}

	add(other: TokenAmount): TokenAmount {
		return new TokenAmount(this.value + other.value);
	}

	subtract(other: TokenAmount): TokenAmount {
		if (this.value < other.value) {
			throw new Error('残高が不足しています');
		}
		return new TokenAmount(this.value - other.value);
	}

	equals(other: TokenAmount): boolean {
		return this.value === other.value;
	}
}
```

### ドメインサービス

**配置場所**: `modules/<context>/<feature>/domain/services/`

**実装方針**:
- ドメインサービスは、単一のエンティティや値オブジェクトに属さないビジネスロジックを実装
- ドメインサービスはステートレスである
- ドメインサービスは他のドメインオブジェクト（エンティティ、値オブジェクト）を使用する

```typescript
// ✅ Good: ドメインサービスの実装例
// modules/token-management/token-issuance/domain/services/token-issuance.service.ts
export class TokenIssuanceService {
	calculateTokenAmount(activityType: string, activityValue: number): TokenAmount {
		// ビジネスルール: 応援活動の種類に応じてトークン量を計算
		const rate = this.getRateByActivityType(activityType);
		const amount = activityValue * rate;
		return TokenAmount.create(amount);
	}

	private getRateByActivityType(activityType: string): number {
		const rates: Record<string, number> = {
			'live-attendance': 10,
			'goods-purchase': 5,
			'long-term-support': 1,
		};
		return rates[activityType] ?? 0;
	}
}
```

### 集約（Aggregate）

**実装方針**:
- 集約は整合性の境界を定義する
- 集約ルート（Aggregate Root）は集約の外部への唯一のアクセスポイント
- 集約内のエンティティは集約ルートを通じてのみアクセス可能
- トランザクション境界は集約単位

```typescript
// ✅ Good: 集約ルートの実装例
// modules/token-management/token-balance/domain/aggregates/token-balance.aggregate.ts
export class TokenBalance {
	private constructor(
		private readonly id: string,
		private readonly fanId: string,
		private amount: TokenAmount,
		private readonly transactions: TokenTransaction[],
		private readonly createdAt: Date,
		private updatedAt: Date,
	) {}

	static create(id: string, fanId: string): TokenBalance {
		const now = new Date();
		return new TokenBalance(
			id,
			fanId,
			TokenAmount.create(0),
			[],
			now,
			now,
		);
	}

	mint(amount: TokenAmount, activityType: string): void {
		// ビジネスルール: 集約内で整合性を保証
		this.amount = this.amount.add(amount);
		this.transactions.push(
			TokenTransaction.createMint(this.id, amount, activityType),
		);
		this.updatedAt = new Date();
	}

	transfer(amount: TokenAmount, toFanId: string): void {
		// ビジネスルール: 残高チェック
		this.amount = this.amount.subtract(amount);
		this.transactions.push(
			TokenTransaction.createTransfer(this.id, amount, toFanId),
		);
		this.updatedAt = new Date();
	}

	getAmount(): TokenAmount {
		return this.amount;
	}
}
```

### リポジトリパターン

**配置場所**: 
- インターフェース: `modules/<context>/<feature>/domain/repositories/`
- 実装: `modules/<context>/<feature>/infrastructure/repositories/`

**実装方針**:
- リポジトリインターフェースはドメイン層に定義
- リポジトリ実装はインフラ層に配置
- リポジトリは集約ルートを保存・取得する
- リポジトリはドメインの言語でメソッドを定義

```typescript
// ✅ Good: リポジトリインターフェース
// modules/token-management/token-balance/domain/repositories/token-balance.repository.ts
export interface ITokenBalanceRepository {
	findByFanId(fanId: string): Promise<TokenBalance | null>;
	save(balance: TokenBalance): Promise<void>;
}

// ✅ Good: リポジトリ実装
// modules/token-management/token-balance/infrastructure/repositories/prisma-token-balance.repository.ts
@Injectable()
export class PrismaTokenBalanceRepository implements ITokenBalanceRepository {
	constructor(private readonly prisma: PrismaService) {}

	async findByFanId(fanId: string): Promise<TokenBalance | null> {
		const data = await this.prisma.tokenBalance.findUnique({
			where: { fanId },
			include: { transactions: true },
		});

		if (!data) {
			return null;
		}

		return this.toDomain(data);
	}

	async save(balance: TokenBalance): Promise<void> {
		// ドメインオブジェクトを永続化層のモデルに変換
		await this.prisma.tokenBalance.upsert({
			where: { id: balance.getId() },
			update: {
				amount: balance.getAmount().getValue(),
				updatedAt: balance.getUpdatedAt(),
			},
			create: {
				id: balance.getId(),
				fanId: balance.getFanId(),
				amount: balance.getAmount().getValue(),
			},
		});
	}

	private toDomain(data: any): TokenBalance {
		// 永続化層のモデルをドメインオブジェクトに変換
		// ...
	}
}
```

## Web3 連携

このプロジェクトでは Polygon zkEVM を使用し、スマートコントラクトと連携します。

### Polygon zkEVM との連携

**配置場所**: `infrastructure/blockchain/` または `modules/<context>/<feature>/infrastructure/blockchain/`

**実装方針**:
- ethers.js または web3.js を使用して Polygon zkEVM と通信
- トランザクション送信、イベント監視、コントラクト呼び出しを実装
- エラーハンドリングとリトライロジックを実装
- ガス代の見積もりと最適化

```typescript
// ✅ Good: Polygon zkEVM との連携例
// infrastructure/blockchain/polygon-provider.service.ts
import { ethers } from 'ethers';

@Injectable()
export class PolygonProviderService {
	private provider: ethers.JsonRpcProvider;
	private wallet: ethers.Wallet;

	constructor(
		private readonly configService: ConfigService,
		private readonly logger: Logger,
	) {
		this.provider = new ethers.JsonRpcProvider(
			this.configService.get<string>('POLYGON_RPC_URL'),
		);
		this.wallet = new ethers.Wallet(
			this.configService.get<string>('PRIVATE_KEY'),
			this.provider,
		);
	}

	async sendTransaction(
		to: string,
		data: string,
		value?: bigint,
	): Promise<ethers.TransactionResponse> {
		try {
			const tx = await this.wallet.sendTransaction({
				to,
				data,
				value,
			});

			this.logger.log('トランザクションを送信しました', {
				hash: tx.hash,
				to,
			});

			return tx;
		} catch (error) {
			this.logger.error('トランザクション送信に失敗しました', error as Error, {
				to,
			});
			throw error;
		}
	}

	async waitForTransaction(hash: string): Promise<ethers.TransactionReceipt> {
		const receipt = await this.provider.waitForTransaction(hash);
		return receipt;
	}
}
```

### スマートコントラクトとの連携

**実装方針**:
- コントラクト ABI を使用して型安全なコントラクト呼び出しを実装
- コントラクトイベントの監視と処理
- トランザクションの状態管理（pending, confirmed, failed）
- ガス代の負担方法（ユーザー負担、システム負担、ハイブリッド）

```typescript
// ✅ Good: スマートコントラクトとの連携例
// modules/token-management/token-contract/infrastructure/token-contract.service.ts
import { ethers } from 'ethers';
import TokenContractABI from './token-contract.abi.json';

@Injectable()
export class TokenContractService {
	private contract: ethers.Contract;

	constructor(
		private readonly polygonProvider: PolygonProviderService,
		private readonly configService: ConfigService,
		private readonly logger: Logger,
	) {
		const contractAddress = this.configService.get<string>('TOKEN_CONTRACT_ADDRESS');
		this.contract = new ethers.Contract(
			contractAddress,
			TokenContractABI,
			this.polygonProvider.getSigner(),
		);
	}

	async mintToken(fanAddress: string, amount: bigint): Promise<string> {
		try {
			this.logger.log('トークン発行を開始しました', {
				fanAddress,
				amount: amount.toString(),
			});

			// ガス代見積もり
			const gasEstimate = await this.contract.mint.estimateGas(fanAddress, amount);

			// トランザクション送信
			const tx = await this.contract.mint(fanAddress, amount, {
				gasLimit: gasEstimate,
			});

			this.logger.log('トークン発行トランザクションを送信しました', {
				hash: tx.hash,
				fanAddress,
			});

			// トランザクション完了を待機
			const receipt = await tx.wait();

			this.logger.log('トークン発行が完了しました', {
				hash: receipt.hash,
				fanAddress,
			});

			return receipt.hash;
		} catch (error) {
			this.logger.error('トークン発行に失敗しました', error as Error, {
				fanAddress,
			});
			throw error;
		}
	}

	async getTokenBalance(fanAddress: string): Promise<bigint> {
		const balance = await this.contract.balanceOf(fanAddress);
		return balance;
	}

	onTokenMinted(callback: (fanAddress: string, amount: bigint) => void): void {
		this.contract.on('TokenMinted', (fanAddress, amount) => {
			this.logger.log('トークン発行イベントを受信しました', {
				fanAddress,
				amount: amount.toString(),
			});
			callback(fanAddress, amount);
		});
	}
}
```

### エラーハンドリング

**実装方針**:
- トランザクション失敗時のエラーハンドリング
- ネットワークエラー時のリトライロジック
- ガス不足エラーの検出と対応
- イベント監視のエラーハンドリング

```typescript
// ✅ Good: エラーハンドリングの例
export class TokenContractService {
	async mintTokenWithRetry(
		fanAddress: string,
		amount: bigint,
		maxRetries = 3,
	): Promise<string> {
		let lastError: Error | null = null;

		for (let attempt = 1; attempt <= maxRetries; attempt++) {
			try {
				return await this.mintToken(fanAddress, amount);
			} catch (error) {
				lastError = error as Error;

				// ガス不足エラーの場合、ガス価格を上げてリトライ
				if (this.isGasError(error)) {
					this.logger.warn('ガス不足エラーが発生しました。リトライします', {
						attempt,
						maxRetries,
					});
					await this.delay(1000 * attempt); // 指数バックオフ
					continue;
				}

				// その他のエラーは即座にスロー
				throw error;
			}
		}

		throw lastError || new Error('トークン発行に失敗しました');
	}

	private isGasError(error: unknown): boolean {
		return (
			error instanceof Error &&
			(error.message.includes('gas') || error.message.includes('insufficient funds'))
		);
	}

	private delay(ms: number): Promise<void> {
		return new Promise((resolve) => setTimeout(resolve, ms));
	}
}
```

## テスト戦略

| 種別    | 目的                         | コマンド                               |
|---------|------------------------------|----------------------------------------|
| Unit    | UseCase/ドメインの純粋検証   | `pnpm test:unit`                       |
| Feature | HTTP/Controller レイヤ検証   | `pnpm test:feature`                    |
| E2E     | Nest + DB + 外部依存の統合   | `pnpm test:e2e` (docker 立ち上げ前提)  |

- 新しいテストはそれぞれ `*.spec.ts`, `*.feature-spec.ts`, `*.e2e-spec.ts` に配置
- 生成AIにテスト実装を依頼する際は期待するテスト種別とコマンドを必ず明記

## CI/CD フロー前提

1. `pnpm lint`
2. `pnpm test:unit`
3. （差分が HTTP/E2E に関わる場合）`pnpm test:feature`
4. main マージ前に `pnpm test:e2e`

GitHub Actions 等では上記を並列ジョブ化し、10分以内の完走を狙います。

## 共通サービスの再利用

- `@core/persistence/prisma.service` : PrismaClient シングルトン
- `@core/jwt/infrastructure/jwt.module` : JWT トークンサービス（利用者側と管理側で共通）
- `@core/logging/*` : Winston ベースの構造化ログ（`app.useLogger` で差し替え済み）

AI が新しい機能を追加する際はまず再利用対象がないか上記や `shared/` を確認し、重複実装を避ける。

## core/ ディレクトリ

`core/` ディレクトリには、複数の Bounded Context で共通して使用される横断的サービスを配置します。

**配置される機能:**
- **logging/**: ロギングサービス（Winston ベース）
- **persistence/**: 永続化サービス（Prisma など）
- **jwt/**: JWT トークンサービス（利用者側と管理側で共通）

**原則:**
- 複数の Bounded Context で使用される機能のみを配置
- 単一の Bounded Context 内で使用される機能は、その Context 内に配置

## 適切なログ出力

### ログ出力の基本方針

- **`console.log` は使用しない**: Biome の `noConsole: 'error'` により禁止されています。代わりに `@core/logger/*` のロガーを使用してください。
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
// modules/fan-management/auth/application/use-cases/login.use-case.ts
import { Logger } from '@core/logger/logger.service';

export class LoginUseCase {
	constructor(private readonly logger: Logger) {}

	async execute(request: LoginRequest): Promise<LoginResponse> {
		try {
			return await this.authRepository.authenticate(request);
		} catch (error) {
			this.logger.error('ファン認証に失敗しました', error as Error, {
				fanId: request.fanId,
				endpoint: '/api/fan/auth/login',
			});
			throw error;
		}
	}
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
// modules/token-management/token-minting/application/commands/mint-token.command.ts
export class MintTokenCommandHandler {
	async execute(command: MintTokenCommand): Promise<void> {
		this.logger.log('トークン発行を開始しました', {
			fanId: command.fanId,
			amount: command.amount,
			activityType: command.activityType,
		});

		try {
			const token = await this.tokenRepository.mint(
				command.fanId,
				command.amount,
				command.activityType,
			);
			this.logger.log('トークン発行に成功しました', {
				tokenId: token.getId(),
				fanId: command.fanId,
				amount: command.amount,
			});
		} catch (error) {
			this.logger.error('トークン発行に失敗しました', error as Error, {
				fanId: command.fanId,
			});
			throw error;
		}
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
// modules/voting/vote-counting/application/queries/get-voting-results.query.ts
export class GetVotingResultsQueryHandler {
	async execute(query: GetVotingResultsQuery): Promise<VotingResultsDto> {
		const startTime = Date.now();
		const results = await this.votingRepository.getResults(query.eventId);
		const responseTime = Date.now() - startTime;

		if (responseTime > 5000) {
			this.logger.warn('投票結果取得のレスポンスが遅延しています', {
				endpoint: '/api/voting/results',
				eventId: query.eventId,
				responseTime,
				threshold: 5000,
			});
		}

		return results;
	}
}
```

#### 4. パフォーマンスが重要な処理（LOG レベル）

**ログを出力すべき場面:**
- 長時間かかる処理の開始・終了
- パフォーマンスボトルネックの特定が必要な処理

```typescript
// ✅ Good: パフォーマンス情報をログに記録
// modules/support-activity/activity-processing/application/commands/process-support-activities.command.ts
export class ProcessSupportActivitiesCommandHandler {
	async execute(command: ProcessSupportActivitiesCommand): Promise<void> {
		const startTime = Date.now();
		const results = await this.processActivities(command.activities);
		const duration = Date.now() - startTime;

		this.logger.log('応援活動の処理が完了しました', {
			processingTime: duration,
			activityCount: results.length,
		});

		if (duration > 10000) {
			this.logger.warn('処理時間が長すぎます', {
				processingTime: duration,
				threshold: 10000,
			});
		}
	}
}
```

#### 5. デバッグに必要な情報（DEBUG レベル）

**ログを出力すべき場面:**
- 開発環境でのみ必要な詳細な処理フロー
- 変数の値（機密情報を除く）
- 中間処理の状態

```typescript
// ✅ Good: デバッグ情報をログに記録（開発環境のみ）
export class ValidateRequestUseCase {
	async execute(request: Request): Promise<ValidationResult> {
		this.logger.debug('リクエストバリデーションを実行しました', {
			fieldCount: Object.keys(request).length,
			hasErrors: false,
		});

		// バリデーション処理
		return result;
	}
}
```

### ログを出力しない場面

- **ループ内の大量ログ**: パフォーマンスに影響するため避ける
- **機密情報**: パスワード、認証トークン、個人情報など
- **自明な処理**: 単純なデータ取得など、ログが不要な処理

```typescript
// ❌ Bad: ループ内の大量ログ
items.forEach((item) => {
	this.logger.log('アイテムを処理しました', { itemId: item.id }); // パフォーマンスに影響
});

// ❌ Bad: 機密情報を含むログ
this.logger.log('ログイン情報', { password: request.password }); // 機密情報

// ❌ Bad: 不要なログ出力
this.logger.log('ユーザーIDを取得しました'); // 自明な処理
```

### ログ出力のベストプラクティス

1. **コンテキスト情報を含める**: エラーやイベントの原因を特定できる情報を含める
2. **一貫したメッセージ形式**: 同じ種類のイベントは同じ形式でログを出力
3. **適切なログレベル**: 重要度に応じて適切なログレベルを選択
4. **構造化データ**: オブジェクト形式でコンテキスト情報を渡す

```typescript
// ✅ Good: 構造化データを含むログ
this.logger.log('ユーザー情報を取得しました', {
	userId: user.id,
	userRole: user.role,
	requestPath: '/admin/users',
	duration: 150,
});

// ✅ Good: 一貫したメッセージ形式
this.logger.log('認証を開始しました', { method: 'password', loginId });
this.logger.log('認証に成功しました', { method: 'password', userId });
this.logger.error('認証に失敗しました', error, { method: 'password', loginId });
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
// Passkey認証では、セキュリティとUXのバランスを考慮し、
// rememberMeは常にtrueとして扱い、Refresh Tokenの有効期限を30日に設定します。
// これにより、ユーザーは頻繁な再認証を避けながら、セキュリティを維持できます。
if (authMethod === 'passkey') {
	rememberMe = true;
	refreshTokenExpiresIn = 30 * 24 * 60 * 60; // 30日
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
// 注意: このUseCaseは大量のデータを処理するため、パフォーマンスに影響する可能性があります
// 必要に応じてバッチ処理やページネーションを検討してください
export class ProcessLargeDatasetUseCase {
	async execute(data: Data[]): Promise<ProcessedData[]> {
		// ...
	}
}

// ✅ Good: 依存関係に関する注意
// 注意: このRepositoryはPrismaに依存しています
// テスト時はモックを使用するか、テスト用のPrismaクライアントを注入してください
export class UserRepository implements IUserRepository {
	constructor(private readonly prisma: PrismaService) {}
}
```

#### 4. TODO / FIXME / HACK

**コメントを記載すべき場面:**
- 将来の改善が必要な箇所
- 一時的な回避策
- 既知のバグや制限

```typescript
// ✅ Good: TODO を適切に記載
// TODO: 本番環境では、JWTの検証を専用のサービスに分離することを推奨します
// 現在はUseCase内でJWTを検証していますが、再利用性を高めるため分離が必要です
export class LoginUseCase {
	async verifyToken(token: string): Promise<boolean> {
		// ...
	}
}

// ✅ Good: FIXME を適切に記載
// FIXME: この実装は一時的な回避策です
// 本来は外部APIでトークンを検証すべきですが、
// 現在のAPI仕様では対応していないため、ローカルでデコードしています
export class TokenService {
	async verifyToken(token: string): Promise<boolean> {
		// ...
	}
}

// ✅ Good: HACK を適切に記載
// HACK: Prismaの制約により、トランザクション内で外部APIを呼び出すと
// デッドロックが発生する可能性があるため、トランザクション外で処理しています
export class OrderUseCase {
	async execute(request: OrderRequest): Promise<OrderResponse> {
		// ...
	}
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

#### 6. UseCase や Repository の説明

**コメントを記載すべき場面:**
- UseCase の用途や責務
- Repository の責務や制約
- 使用例

```typescript
// ✅ Good: UseCase を説明
/**
 * パスワード認証によるログインを実行するUseCase
 * 
 * ID/パスワード認証とPasskey認証の両方に対応しています。
 * 認証成功時はアクセストークンとリフレッシュトークンを発行します。
 * 
 * @example
 * ```typescript
 * const useCase = new LoginUseCase(authRepository, tokenService, logger);
 * const response = await useCase.execute({ loginId: 'admin', password: '***' });
 * ```
 */
export class LoginUseCase {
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
// コンストラクタで依存関係を注入
constructor(
	private readonly userRepository: IUserRepository,
	private readonly logger: Logger,
) {}

// ❌ Bad: 変更履歴をコメント
// 2024-01-15: ログイン処理を追加
// 2024-01-20: エラーハンドリングを追加
export class LoginUseCase {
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
 * @param request - ログインリクエスト（loginId, password, rememberMe）
 * @returns ログイン成功時のレスポンス（アクセストークン、リフレッシュトークン、管理者情報）
 * @throws {UnauthorizedException} 認証に失敗した場合
 * @throws {Error} 予期しないエラーが発生した場合
 * 
 * @example
 * ```typescript
 * const useCase = new LoginUseCase(authRepository, tokenService, logger);
 * try {
 *   const response = await useCase.execute({ loginId: 'admin', password: '***' });
 *   // ログイン成功
 * } catch (error) {
 *   // エラーハンドリング
 * }
 * ```
 */
export class LoginUseCase {
	async execute(request: LoginRequest): Promise<LoginResponse> {
		// ...
	}
}
```

## Swagger ドキュメント

### API 仕様の管理方針

**Single Source of Truth**: NestJS の Swagger デコレータ（`@nestjs/swagger`）が API 仕様の唯一の情報源（Single Source of Truth）です。

- **実装と仕様の一致**: すべての API エンドポイントに Swagger デコレータを使用して API 仕様を定義します
- **OpenSpec との関係**: OpenSpec では API 設計の意図、ビジネス要件、エラーハンドリングの方針などを文書化します。実装は Swagger デコレータで管理します
- **実装レビュー**: 実装レビュー時には必ず、OpenSpec の設計と Swagger デコレータで定義されている API 仕様が一致していることを確認します
- **自動生成**: OpenAPI 仕様は Swagger デコレータから自動生成され、型定義の生成などに使用されます

### Swagger ドキュメントの基本方針

- **すべての API エンドポイントに Swagger ドキュメントを記載**: フロントエンド開発者や外部連携先が API 仕様を理解できるようにする
- **日本語で説明を記載**: API の説明、パラメータ、レスポンスは日本語で記載する
- **実例（Example）を必ず記載**: リクエスト・レスポンスの例を記載し、理解しやすくする
- **エラーレスポンスも記載**: 正常系だけでなく、各種エラーレスポンスも記載する

### ApiTags の設定

**機能の種別で適切に ApiTags を設定する:**

```typescript
// ✅ Good: 機能の種別で ApiTags を設定
@ApiTags('ファン認証')
@Controller('api/fan/auth')
export class FanAuthController {
	// ...
}

@ApiTags('トークン管理')
@Controller('api/token')
export class TokenController {
	// ...
}

@ApiTags('投票')
@Controller('api/voting')
export class VotingController {
	// ...
}
```

**ApiTags の命名規則:**
- 日本語で機能名を記載（例: `'ファン認証'`, `'トークン管理'`, `'投票'`, `'応援活動'`）
- 同じ機能グループのエンドポイントは同じタグを使用
- タグ名は Swagger UI の左側メニューに表示されるため、わかりやすい名前を付ける

### API の説明（@ApiOperation）

**すべてのエンドポイントに `@ApiOperation` で説明を記載:**

```typescript
// ✅ Good: 詳細な説明を日本語で記載
@Post('mint')
@ApiOperation({
	summary: 'トークン発行',
	description:
		'応援活動に応じてトークンを発行します。応援活動の種類（ライブ参加、グッズ購入など）に応じて発行量が決定されます。発行されたトークンは Polygon zkEVM 上のスマートコントラクトに記録されます。',
})
async mintToken(@Body() body: MintTokenRequestDto) {
	// ...
}
```

**記載すべき内容:**
- `summary`: API の簡潔な説明（1行）
- `description`: API の詳細な説明（処理内容、注意事項、制約など）

### リクエストパラメータの記載

#### クエリパラメータ（@ApiQuery）

```typescript
// ✅ Good: クエリパラメータを詳細に記載
@Get('balance')
@ApiOperation({ summary: 'トークン残高を取得' })
@ApiQuery({
	name: 'fanId',
	required: true,
	description: 'ファンID',
	example: 'fan-123',
})
async getTokenBalance(@Query('fanId') fanId: string) {
	// ...
}

// ✅ Good: 複数のクエリパラメータ
@Get('voting-results')
@ApiOperation({ summary: '投票結果を取得' })
@ApiQuery({
	name: 'eventId',
	required: true,
	description: 'イベントID',
	example: 'event-456',
})
@ApiQuery({
	name: 'voteType',
	required: false,
	description: '投票タイプ（setlist, costume）',
	example: 'setlist',
})
async getVotingResults(
	@Query('eventId') eventId: string,
	@Query('voteType') voteType?: string
) {
	// ...
}
```

#### リクエストボディ（@ApiBody）

```typescript
// ✅ Good: リクエストボディを詳細に記載
@Post('vote')
@ApiOperation({ summary: '投票を実行' })
@ApiBody({
	type: VoteRequestDto,
	description: '投票情報',
	examples: {
		example1: {
			summary: 'セットリスト投票',
			description: 'ライブのセットリストに投票する場合の例',
			value: {
				eventId: 'event-456',
				fanId: 'fan-123',
				voteType: 'setlist',
				selectedItems: ['song-1', 'song-2', 'song-3'],
				tokenAmount: 10,
			},
		},
		example2: {
			summary: '衣装投票',
			description: 'ライブの衣装に投票する場合の例',
			value: {
				eventId: 'event-456',
				fanId: 'fan-123',
				voteType: 'costume',
				selectedItems: ['costume-1'],
				tokenAmount: 5,
			},
		},
	},
})
async vote(@Body() body: VoteRequestDto) {
	// ...
}
```

#### ヘッダーパラメータ（@ApiHeader）

```typescript
// ✅ Good: ヘッダーパラメータを記載
@Get('profile')
@ApiOperation({ summary: 'ユーザー情報を取得' })
@ApiHeader({
	name: 'Authorization',
	description: 'Bearer トークン（例: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...）',
	required: true,
	example: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
})
async getProfile(@Headers('authorization') authorization: string) {
	// ...
}
```

### レスポンスの記載

#### 正常レスポンス（@ApiOkResponse）

```typescript
// ✅ Good: 正常レスポンスを詳細に記載
@Post('mint')
@ApiOkResponse({
	description: 'トークン発行成功',
	type: MintTokenResponseDto,
	example: {
		tokenId: 'token-789',
		fanId: 'fan-123',
		amount: 10,
		activityType: 'live-attendance',
		transactionHash: '0x1234567890abcdef...',
		createdAt: '2024-01-01T00:00:00.000Z',
	},
})
async mintToken(@Body() body: MintTokenRequestDto) {
	// ...
}
```

#### エラーレスポンス

**すべてのエラーレスポンスを記載:**

```typescript
// ✅ Good: 各種エラーレスポンスを記載
@Post('vote')
@ApiOperation({ summary: '投票を実行' })
@ApiOkResponse({
	description: '投票成功',
	type: VoteResponseDto,
})
@ApiBadRequestResponse({
	description: 'バリデーションエラー',
	type: ErrorResponseDto,
	example: {
		statusCode: 400,
		code: 'COMMON_VALIDATION_ERROR',
		message: 'バリデーションエラーが発生しました',
		timestamp: '2024-01-01T00:00:00.000Z',
		path: '/api/voting/vote',
		method: 'POST',
	},
})
@ApiUnauthorizedResponse({
	description: '認証失敗',
	type: ErrorResponseDto,
	example: {
		statusCode: 401,
		code: 'AUTH_REQUIRED',
		message: '認証が必要です',
		timestamp: '2024-01-01T00:00:00.000Z',
		path: '/api/voting/vote',
		method: 'POST',
	},
})
@ApiConflictResponse({
	description: 'トークン残高不足',
	type: ErrorResponseDto,
	example: {
		statusCode: 409,
		code: 'INSUFFICIENT_TOKEN_BALANCE',
		message: 'トークン残高が不足しています',
		timestamp: '2024-01-01T00:00:00.000Z',
		path: '/api/voting/vote',
		method: 'POST',
	},
})
@ApiInternalServerErrorResponse({
	description: 'サーバー内部エラー',
	type: ErrorResponseDto,
	example: {
		statusCode: 500,
		code: 'INTERNAL_SERVER_ERROR',
		message: 'サーバー内部でエラーが発生しました',
		timestamp: '2024-01-01T00:00:00.000Z',
		path: '/api/voting/vote',
		method: 'POST',
	},
})
async vote(@Body() body: VoteRequestDto) {
	// ...
}
```

**よく使用するエラーレスポンスデコレータ:**
- `@ApiBadRequestResponse`: 400 Bad Request（バリデーションエラーなど）
- `@ApiUnauthorizedResponse`: 401 Unauthorized（認証失敗など）
- `@ApiForbiddenResponse`: 403 Forbidden（認可失敗など）
- `@ApiNotFoundResponse`: 404 Not Found（リソースが見つからない）
- `@ApiConflictResponse`: 409 Conflict（リソースの競合）
- `@ApiInternalServerErrorResponse`: 500 Internal Server Error（サーバー内部エラー）

### DTO での @ApiProperty の記載

**すべての DTO プロパティに `@ApiProperty` で説明を記載:**

```typescript
// ✅ Good: DTO プロパティに詳細な説明を記載
export class MintTokenRequestDto {
	@ApiProperty({
		description: 'ファンID',
		example: 'fan-123',
		required: true,
	})
	@IsString()
	fanId!: string;

	@ApiProperty({
		description: 'トークン発行量',
		example: 10,
		required: true,
	})
	@IsNumber()
	amount!: number;

	@ApiProperty({
		description: '応援活動の種類（live-attendance, goods-purchase, long-term-support）',
		example: 'live-attendance',
		required: true,
		enum: ['live-attendance', 'goods-purchase', 'long-term-support'],
	})
	@IsEnum(['live-attendance', 'goods-purchase', 'long-term-support'])
	activityType!: string;
}
```

**記載すべき内容:**
- `description`: プロパティの説明（日本語）
- `example`: 実例の値
- `required`: 必須かどうか（`@ApiPropertyOptional` の場合は不要）
- `type`: 型が推論できない場合に明示（例: `type: [String]` で配列を明示）

### ネストされた DTO の記載

```typescript
// ✅ Good: ネストされた DTO も適切に記載
export class VoteResponseDto {
	@ApiProperty({
		description: '投票ID',
		example: 'vote-456',
	})
	voteId!: string;

	@ApiProperty({
		description: 'イベント情報',
		type: EventResponseDto,
	})
	event!: EventResponseDto;

	@ApiProperty({
		description: '使用したトークン量',
		example: 10,
	})
	tokenAmount!: number;

	@ApiProperty({
		description: 'トランザクションハッシュ（Polygon zkEVM）',
		example: '0x1234567890abcdef...',
	})
	transactionHash!: string;
}

export class EventResponseDto {
	@ApiProperty({
		description: 'イベントID',
		example: 'event-456',
	})
	id!: string;

	@ApiProperty({
		description: 'イベント名',
		example: 'ライブイベント 2024',
	})
	name!: string;

	@ApiProperty({
		description: '投票タイプ（setlist, costume）',
		example: 'setlist',
		enum: ['setlist', 'costume'],
	})
	voteType!: string;
}
```

### 実装例（完全版）

```typescript
// ✅ Good: 完全な Swagger ドキュメントの実装例
import {
	Controller,
	Post,
	Body,
	HttpCode,
	HttpStatus,
	Get,
	Query,
	Headers,
} from '@nestjs/common';
import {
	ApiTags,
	ApiOperation,
	ApiOkResponse,
	ApiBadRequestResponse,
	ApiUnauthorizedResponse,
	ApiQuery,
	ApiBody,
	ApiHeader,
} from '@nestjs/swagger';
import { LoginRequestDto } from './dto/login-request.dto';
import { LoginResponseDto } from './dto/login-response.dto';
import { ErrorResponseDto } from './dto/error-response.dto';

@ApiTags('トークン管理')
@Controller('api/token')
export class TokenController {
	@Post('mint')
	@HttpCode(HttpStatus.CREATED)
	@ApiOperation({
		summary: 'トークン発行',
		description:
			'応援活動に応じてトークンを発行します。応援活動の種類（ライブ参加、グッズ購入など）に応じて発行量が決定されます。発行されたトークンは Polygon zkEVM 上のスマートコントラクトに記録されます。',
	})
	@ApiBody({
		type: MintTokenRequestDto,
		description: 'トークン発行情報',
		examples: {
			example1: {
				summary: 'ライブ参加によるトークン発行',
				value: {
					fanId: 'fan-123',
					amount: 10,
					activityType: 'live-attendance',
				},
			},
		},
	})
	@ApiOkResponse({
		description: 'トークン発行成功',
		type: MintTokenResponseDto,
		example: {
			tokenId: 'token-789',
			fanId: 'fan-123',
			amount: 10,
			activityType: 'live-attendance',
			transactionHash: '0x1234567890abcdef...',
			createdAt: '2024-01-01T00:00:00.000Z',
		},
	})
	@ApiBadRequestResponse({
		description: 'バリデーションエラー',
		type: ErrorResponseDto,
		example: {
			statusCode: 400,
			code: 'COMMON_VALIDATION_ERROR',
			message: 'バリデーションエラーが発生しました',
			timestamp: '2024-01-01T00:00:00.000Z',
			path: '/api/token/mint',
			method: 'POST',
		},
	})
	@ApiInternalServerErrorResponse({
		description: 'サーバー内部エラー',
		type: ErrorResponseDto,
		example: {
			statusCode: 500,
			code: 'INTERNAL_SERVER_ERROR',
			message: 'サーバー内部でエラーが発生しました',
			timestamp: '2024-01-01T00:00:00.000Z',
			path: '/api/token/mint',
			method: 'POST',
		},
	})
	async mintToken(@Body() body: MintTokenRequestDto) {
		// 実装
	}

	@Get('balance')
	@ApiOperation({
		summary: 'トークン残高を取得',
		description: '指定されたファンのトークン残高を取得します。',
	})
	@ApiQuery({
		name: 'fanId',
		description: 'ファンID',
		required: true,
		example: 'fan-123',
	})
	@ApiOkResponse({
		description: 'トークン残高取得成功',
		type: TokenBalanceResponseDto,
	})
	async getTokenBalance(@Query('fanId') fanId: string) {
		// 実装
	}
}
```

### Swagger ドキュメントのベストプラクティス

1. **すべてのエンドポイントにドキュメントを記載**: 新規追加時は必ず Swagger ドキュメントを記載
2. **日本語で説明を記載**: API の説明、パラメータ、レスポンスは日本語で記載
3. **実例（Example）を必ず記載**: リクエスト・レスポンスの例を記載し、理解しやすくする
4. **エラーレスポンスも記載**: 正常系だけでなく、各種エラーレスポンスも記載
5. **DTO のプロパティにも説明を記載**: `@ApiProperty` で各プロパティの説明を記載
6. **定期的な見直し**: API の変更に合わせて Swagger ドキュメントも更新

### Swagger UI の確認方法

開発サーバー起動後、以下の URL で Swagger UI を確認できます：
- `http://localhost:3001/api`（開発環境）

Swagger UI では、API の一覧、リクエスト・レスポンスの例、実際に API を呼び出す機能（Try it out）が利用できます。

## なぜこの構成か

- **モジュール毎に責務が閉じる**ため、生成AIへ「fan-management/auth の UseCase を修正」など粒度の小さい指示が出せる
- **オニオンの依存方向が明示**され、誤った import を Biome + eslint で検知しやすい
- **CI/テストのスコープが明確**で、追加機能ごとに必要なテストレベルを判断しやすい
- **将来のマイクロサービス分割が容易**（`modules/*` 配下をそのまま切り出せる）

## 実装フロー（AI向けチェックリスト）

1. 対象機能のモジュールを確認し、必要なら `modules/<context>/<feature>` を作成
2. コマンド/クエリの分離を考慮し、DTO → Command/Query Handler → Repository Interface → Infra 実装 → Module → Controller の順で追加
3. 依存するサービスが `core/` に無ければ抽象化して配置
4. ドメインロジックはエンティティ、値オブジェクト、ドメインサービスに実装
5. **適切なログ出力を追加**
   - エラー発生時は必ずログを出力
   - 重要なビジネスイベントをログに記録
   - 機密情報を含めない
6. **適切なコメントを記載**
   - ビジネスルールや複雑なロジックを説明
   - 注意事項や制約を明記
   - 自明なコードにはコメントを書かない
7. **Swagger ドキュメントを記載**
   - ApiTags を機能の種別で適切に設定
   - API の説明を日本語で記載（@ApiOperation）
   - リクエストパラメータ（クエリ、ボディ、ヘッダ）を記述
   - レスポンス（正常・各種エラー）を記述し、Example を記載
   - DTO のプロパティに @ApiProperty で説明を記載
8. テスト（Unit/Feature/E2E）を追加し、`pnpm lint && pnpm test:unit` を実行
9. 変更点とコマンド結果を要約して PR or レポート

このドキュメントを生成AIに渡しておけば、どの層にファイルを置くべきか・どのコマンドを回せばよいかを即座に理解させられます。

## コード生成テンプレート

AI がコードを生成する際の統一性を高めるため、以下のテンプレートを使用してください。

### コマンドハンドラーのテンプレート

```typescript
// modules/<context>/<feature>/application/commands/<action>.command.ts
import { Injectable } from '@nestjs/common';
import { Logger } from '@core/logger/logger.service';

export class <Action>Command {
	constructor(
		public readonly param1: string,
		public readonly param2: number,
	) {}
}

@Injectable()
export class <Action>CommandHandler {
	constructor(
		private readonly repository: I<Entity>Repository,
		private readonly logger: Logger,
	) {}

	async execute(command: <Action>Command): Promise<void> {
		this.logger.log('<アクション>を開始しました', {
			param1: command.param1,
		});

		try {
			// ビジネスロジックの実装
			await this.repository.save(/* ... */);

			this.logger.log('<アクション>が完了しました', {
				param1: command.param1,
			});
		} catch (error) {
			this.logger.error('<アクション>に失敗しました', error as Error, {
				param1: command.param1,
			});
			throw error;
		}
	}
}
```

### クエリハンドラーのテンプレート

```typescript
// modules/<context>/<feature>/application/queries/<action>.query.ts
import { Injectable } from '@nestjs/common';
import { Logger } from '@core/logger/logger.service';

export class <Action>Query {
	constructor(public readonly param1: string) {}
}

export interface <Action>ResponseDto {
	field1: string;
	field2: number;
}

@Injectable()
export class <Action>QueryHandler {
	constructor(
		private readonly repository: I<Entity>Repository,
		private readonly logger: Logger,
	) {}

	async execute(query: <Action>Query): Promise<<Action>ResponseDto> {
		const entity = await this.repository.findByParam(query.param1);

		if (!entity) {
			throw new NotFoundException(`<リソース>が見つかりません`);
		}

		return {
			field1: entity.getField1(),
			field2: entity.getField2(),
		};
	}
}
```

### エンティティのテンプレート

```typescript
// modules/<context>/<feature>/domain/entities/<entity>.entity.ts
export class <Entity> {
	private constructor(
		private readonly id: string,
		private field1: string,
		private field2: number,
		private readonly createdAt: Date,
		private updatedAt: Date,
	) {}

	static create(id: string, field1: string, field2: number): <Entity> {
		// ビジネスルールの検証
		if (field2 <= 0) {
			throw new Error('<エラーメッセージ>');
		}

		const now = new Date();
		return new <Entity>(id, field1, field2, now, now);
	}

	updateField1(newValue: string): void {
		// ビジネスルールの検証
		this.field1 = newValue;
		this.updatedAt = new Date();
	}

	getId(): string {
		return this.id;
	}

	getField1(): string {
		return this.field1;
	}
}
```

### 値オブジェクトのテンプレート

```typescript
// modules/<context>/<feature>/domain/value-objects/<value-object>.vo.ts
export class <ValueObject> {
	private constructor(private readonly value: number) {
		// ビジネスルールの検証
		if (value <= 0) {
			throw new Error('<エラーメッセージ>');
		}
	}

	static create(value: number): <ValueObject> {
		return new <ValueObject>(value);
	}

	getValue(): number {
		return this.value;
	}

	add(other: <ValueObject>): <ValueObject> {
		return new <ValueObject>(this.value + other.value);
	}

	equals(other: <ValueObject>): boolean {
		return this.value === other.value;
	}
}
```

### リポジトリインターフェースのテンプレート

```typescript
// modules/<context>/<feature>/domain/repositories/<entity>.repository.ts
export interface I<Entity>Repository {
	findById(id: string): Promise<<Entity> | null>;
	findByParam(param: string): Promise<<Entity> | null>;
	save(entity: <Entity>): Promise<void>;
	delete(id: string): Promise<void>;
}
```

### リポジトリ実装のテンプレート

```typescript
// modules/<context>/<feature>/infrastructure/repositories/prisma-<entity>.repository.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '@infrastructure/prisma/prisma.service';
import { I<Entity>Repository } from '../../domain/repositories/<entity>.repository';
import { <Entity> } from '../../domain/entities/<entity>.entity';

@Injectable()
export class Prisma<Entity>Repository implements I<Entity>Repository {
	constructor(private readonly prisma: PrismaService) {}

	async findById(id: string): Promise<<Entity> | null> {
		const data = await this.prisma.<entity>.findUnique({
			where: { id },
		});

		if (!data) {
			return null;
		}

		return this.toDomain(data);
	}

	async save(entity: <Entity>): Promise<void> {
		await this.prisma.<entity>.upsert({
			where: { id: entity.getId() },
			update: {
				field1: entity.getField1(),
				updatedAt: new Date(),
			},
			create: {
				id: entity.getId(),
				field1: entity.getField1(),
				field2: entity.getField2(),
			},
		});
	}

	private toDomain(data: any): <Entity> {
		return <Entity>.create(
			data.id,
			data.field1,
			data.field2,
		);
	}
}
```

### Controller のテンプレート

```typescript
// modules/<context>/<feature>/presentation/<feature>.controller.ts
import { Controller, Post, Body, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiOkResponse, ApiBody, ApiQuery } from '@nestjs/swagger';
import { <Action>CommandHandler } from '../application/commands/<action>.command';
import { <Action>QueryHandler } from '../application/queries/<action>.query';
import { <Action>RequestDto } from './dto/<action>-request.dto';
import { <Action>ResponseDto } from './dto/<action>-response.dto';

@ApiTags('<機能名>')
@Controller('api/<feature>')
export class <Feature>Controller {
	constructor(
		private readonly commandHandler: <Action>CommandHandler,
		private readonly queryHandler: <Action>QueryHandler,
	) {}

	@Post('<action>')
	@ApiOperation({
		summary: '<アクションの説明>',
		description: '<詳細な説明>',
	})
	@ApiBody({
		type: <Action>RequestDto,
		description: '<リクエストの説明>',
	})
	@ApiOkResponse({
		description: '<成功時の説明>',
		type: <Action>ResponseDto,
	})
	async <action>(@Body() body: <Action>RequestDto): Promise<<Action>ResponseDto> {
		const command = new <Action>Command(body.param1, body.param2);
		await this.commandHandler.execute(command);
		return { /* レスポンス */ };
	}

	@Get('<action>')
	@ApiOperation({
		summary: '<アクションの説明>',
		description: '<詳細な説明>',
	})
	@ApiQuery({
		name: 'param1',
		description: '<パラメータの説明>',
		required: true,
		example: 'example-value',
	})
	@ApiOkResponse({
		description: '<成功時の説明>',
		type: <Action>ResponseDto,
	})
	async get<Action>(@Query('param1') param1: string): Promise<<Action>ResponseDto> {
		const query = new <Action>Query(param1);
		return await this.queryHandler.execute(query);
	}
}
```

### DTO のテンプレート

```typescript
// modules/<context>/<feature>/presentation/dto/<action>-request.dto.ts
import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNumber } from 'class-validator';

export class <Action>RequestDto {
	@ApiProperty({
		description: '<フィールドの説明>',
		example: 'example-value',
		required: true,
	})
	@IsString()
	field1!: string;

	@ApiProperty({
		description: '<フィールドの説明>',
		example: 100,
		required: true,
	})
	@IsNumber()
	field2!: number;
}
```

## 共通モジュールの利用

### 共通モジュールとは

共通モジュールは `src/shared/` 配下に実装され、API、web、mobile の3つのプロジェクト間で共有されるコードです。エラーメッセージ、バリデーションルール、型定義、定数などを一元管理し、複数プロジェクト間で一貫性を保ちます。

詳細は `Shared_Module_Guidelines.md` を参照してください。

### 共通モジュールのインポート

```typescript
// ✅ Good: 共通モジュールのインポート
import { ERROR_MESSAGES, getErrorMessage } from '@shared/messages/errors';
import { signInSchema } from '@shared/validation/schemas/auth';
import type { Fan } from '@shared/types/domain/fan';
import { HTTP_STATUS } from '@shared/constants/status-codes';
```

### エラーメッセージの利用

```typescript
// ✅ Good: 共通モジュールのエラーメッセージを使用
import { getErrorMessage } from '@shared/messages/errors';

// エラー発生時
throw new BadRequestException(getErrorMessage('AUTH_INVALID_CREDENTIALS'));

// ❌ Bad: ハードコードされたエラーメッセージ
throw new BadRequestException('ログインIDまたはパスワードが正しくありません');
```

### バリデーションスキーマの利用

```typescript
// ✅ Good: 共通モジュールの Zod スキーマを使用
import { signInSchema } from '@shared/validation/schemas/auth';

// DTO のバリデーション
export class SignInDto {
	@ApiProperty()
	@IsString()
	loginId!: string;

	@ApiProperty()
	@IsString()
	password!: string;
}

// UseCase でのバリデーション
const result = signInSchema.safeParse(request);
if (!result.success) {
	throw new BadRequestException(getErrorMessage('AUTH_INVALID_CREDENTIALS'));
}
```

### 型定義の利用

```typescript
// ✅ Good: 共通モジュールの型定義を使用
import type { Fan } from '@shared/types/domain/fan';
import type { ApiResponse, ApiError } from '@shared/types/api/common';

export class GetFanResponseDto implements ApiResponse<Fan> {
	@ApiProperty()
	data!: Fan;

	@ApiProperty({ required: false })
	message?: string;
}
```

### 定数の利用

```typescript
// ✅ Good: 共通モジュールの定数を使用
import { HTTP_STATUS } from '@shared/constants/status-codes';

if (response.status === HTTP_STATUS.UNAUTHORIZED) {
	throw new UnauthorizedException(getErrorMessage('AUTH_UNAUTHORIZED'));
}

// ❌ Bad: マジックナンバー
if (response.status === 401) {
	throw new UnauthorizedException('認証に失敗しました');
}
```

### エラーハンドリングの統一パターン

```typescript
// ✅ Good: 統一されたエラーハンドリング（共通モジュールのエラーメッセージを使用）
import { getErrorMessage } from '@shared/messages/errors';

try {
	// 処理
} catch (error) {
	if (error instanceof NotFoundError) {
		throw new NotFoundException(getErrorMessage('NOT_FOUND'));
	}
	if (error instanceof ValidationError) {
		throw new BadRequestException(getErrorMessage('VALIDATION_ERROR'));
	}
	if (error instanceof BusinessRuleError) {
		throw new ConflictException(getErrorMessage('BUSINESS_RULE_ERROR'));
	}
	// 予期しないエラー
	this.logger.error('予期しないエラーが発生しました', error as Error, {
		context: 'ContextName',
	});
	throw new InternalServerErrorException(getErrorMessage('UNKNOWN_ERROR'));
}
```

### ログ出力の統一パターン

```typescript
// ✅ Good: 統一されたログ出力形式
// 開始ログ
this.logger.log('<アクション>を開始しました', {
	param1: value1,
	param2: value2,
});

// 成功ログ
this.logger.log('<アクション>が完了しました', {
	resultId: result.id,
	duration: endTime - startTime,
});

// エラーログ
this.logger.error('<アクション>に失敗しました', error as Error, {
	param1: value1,
	context: 'ContextName',
});
```
