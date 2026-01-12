# UnitTest 作成ガイドライン

## ⚠️ 生成AIがテストコードを実装する際の重要な注意点

**生成AIがテストコードを実装する際は、以下の点を必ず遵守してください：**

1. **設計書を必ず参照すること**
   - テスト設計は、設計書から読み取れるビジネスルール、ドメインルール、機能要件をテストできるようにする
   - 設計書の参照元をコメントで明記する

2. **期待結果は設計書から読み取ること**
   - 実装コードを見て期待結果を設定しないこと
   - 設計書に記載されている仕様に基づいて期待結果を設定する

3. **バグが隠蔽されるようなテストコードは禁止**
   - `expect.anything()`や`expect.any()`を多用しない
   - 正確なアサーションを行う
   - 設計書に基づいた検証を行う

4. **その他の留意点**
   - 設計書に記載されているすべてのビジネスルールをテストする
   - ドメインルールを必ずテストする
   - エラーメッセージの検証は共通モジュールを使用
   - テストデータは設計書に基づいて準備する（共通モジュールの型定義を使用）

5. **共通モジュールの利用**
   - エラーメッセージの検証では `@shared/messages/errors` から取得
   - エラーコードの参照では `@shared/messages/errors` を使用
   - 型定義は `@shared/types/` からインポート
   - 詳細は `Shared_Module_Guidelines.md` を参照

詳細は「[3.4 生成AIがテストコードを実装する際の重要な注意点](#34-生成aiがテストコードを実装する際の重要な注意点)」を参照してください。

---

## 1. UnitTest の目的

### 1.1 なぜ UnitTest が必要か

UnitTestは、**Application層（UseCase）と Domain層（Entity、ValueObject、DomainService）のビジネスロジックを単体で検証**するためのテストです。以下の目的で実装します：

1. **ビジネスロジックの検証**
   - UseCase のビジネスロジックが正しく動作することを確認
   - Entity のビジネスルールが正しく実装されていることを確認
   - ValueObject の不変性と等価性が保証されていることを確認
   - DomainService のビジネスロジックが正しく動作することを確認

2. **ドメインルールの検証**
   - ビジネスルールが正しく実装されていることを確認
   - ドメイン例外が適切にスローされることを確認

3. **回帰テストの基盤**
   - 機能追加・変更時に、既存のビジネスロジックが壊れていないことを確認
   - リファクタリング時の安全性を担保

### 1.2 既存のテストとの違い

| 観点 | UnitTest | FeatureTest | E2Eテスト |
|------|----------|-------------|-----------|
| **対象レイヤ** | Application層、Domain層 | Presentation層（Controller） | アプリケーション全体 |
| **テスト範囲** | ビジネスロジック単体 | HTTPレイヤ全体 | フロントエンド + バックエンド + DB + 外部API |
| **依存関係** | すべてモック化 | UseCaseはモック化 | 実際のサービス |
| **実行速度** | 高速（数ms〜数秒） | 中速（数秒〜数十秒） | 低速（数十秒〜数分） |
| **DB接続** | 不要（モック） | 不要（UseCaseをモック化） | 必要（実際のDB） |
| **外部サービス** | 不要（モック） | 不要（UseCaseをモック化） | 必要（モックまたは実際のサービス） |
| **CI/CDでの実行** | 常に実行 | 常に実行 | マージ前やリリース前に実行 |

## 2. テスト観点

### 2.1 Application層（UseCase）のテスト

#### 2.1.1 コマンドハンドラー（CommandHandler）のテスト
- ✅ コマンドが正しく処理されること
- ✅ Repository が正しい引数で呼び出されること
- ✅ ドメインイベントが正しく発行されること
- ✅ ビジネスルール違反時に適切な例外がスローされること
- ✅ ログが適切に出力されること

#### 2.1.2 クエリハンドラー（QueryHandler）のテスト
- ✅ クエリが正しく処理されること
- ✅ Repository が正しい引数で呼び出されること
- ✅ 正しいデータが返却されること
- ✅ リソース不存在時に適切な例外がスローされること

#### 2.1.3 ビジネスロジックの実行フローの検証
- ✅ UseCase の実行フローが正しいこと
- ✅ 依存関係が正しい順序で呼び出されること
- ✅ エラーハンドリングが適切であること

#### 2.1.4 ドメインイベントの発行の検証
- ✅ 適切なタイミングでイベントが発行されること
- ✅ イベントの内容が正しいこと

### 2.2 Domain層のテスト

#### 2.2.1 Entity のビジネスルールの検証
- ✅ Entity の作成時にビジネスルールが適用されること
- ✅ Entity の状態変更時にビジネスルールが適用されること
- ✅ ビジネスルール違反時に適切な例外がスローされること

#### 2.2.2 ValueObject の不変性と等価性の検証
- ✅ ValueObject が不変であること
- ✅ ValueObject の等価性が正しく判定されること
- ✅ 不正な値で ValueObject を作成できないこと

#### 2.2.3 DomainService のビジネスロジックの検証
- ✅ DomainService のビジネスロジックが正しく動作すること
- ✅ 複数の Entity を跨るビジネスルールが正しく実装されていること

#### 2.2.4 ドメイン例外の検証
- ✅ 適切なドメイン例外がスローされること
- ✅ 例外メッセージが正しいこと（共通モジュールのエラーメッセージを使用）

## 3. テスト設計方針

### 3.1 テスト構造

```
src/api/src/
├── modules/
│   ├── [context]/
│   │   └── [feature]/
│   │       ├── application/
│   │       │   ├── use-cases/
│   │       │   │   ├── mint-token.use-case.ts
│   │       │   │   └── mint-token.use-case.spec.ts  # UnitTest
│   │       │   ├── commands/
│   │       │   │   ├── mint-token.command.ts
│   │       │   │   └── mint-token.command.spec.ts  # UnitTest（必要に応じて）
│   │       │   └── queries/
│   │       │       ├── get-token-balance.query.ts
│   │       │       └── get-token-balance.query.spec.ts  # UnitTest（必要に応じて）
│   │       └── domain/
│   │           ├── entities/
│   │           │   ├── token.entity.ts
│   │           │   └── token.entity.spec.ts  # UnitTest
│   │           ├── value-objects/
│   │           │   ├── token-amount.vo.ts
│   │           │   └── token-amount.vo.spec.ts  # UnitTest
│   │           └── services/
│   │               ├── token-domain.service.ts
│   │               └── token-domain.service.spec.ts  # UnitTest
```

### 3.2 テストファイル命名規則

- テストファイル: `*.spec.ts`（例: `mint-token.use-case.spec.ts`）
- テスト対象ファイルと同じディレクトリに配置
- テスト対象ファイル名に `.spec.ts` を追加

### 3.3 モック化の方針

#### 3.3.1 Repository のモック化

```typescript
// ✅ Good: Repository をモック化
const mockTokenRepository: jest.Mocked<ITokenRepository> = {
  mint: jest.fn(),
  findByFanId: jest.fn(),
  findByTokenId: jest.fn(),
  save: jest.fn(),
  delete: jest.fn(),
};
```

#### 3.3.2 DomainService のモック化（必要に応じて）

```typescript
// ✅ Good: DomainService をモック化
const mockTokenDomainService: jest.Mocked<ITokenDomainService> = {
  calculateTokenAmount: jest.fn(),
  validateTokenTransfer: jest.fn(),
};
```

#### 3.3.3 外部サービスのモック化

```typescript
// ✅ Good: 外部サービス（ロガー、イベントパブリッシャーなど）をモック化
const mockLogger: jest.Mocked<Logger> = {
  log: jest.fn(),
  error: jest.fn(),
  warn: jest.fn(),
} as any;

const mockEventPublisher: jest.Mocked<IEventPublisher> = {
  publish: jest.fn(),
};
```

#### 3.3.4 時刻に依存する処理のモック化

```typescript
// ✅ Good: 時刻をモック化
beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date('2024-01-01T00:00:00Z'));
});

afterEach(() => {
  jest.useRealTimers();
});
```

### 3.4 テストデータの準備

**共通モジュールの利用**:
- 型定義は共通モジュールからインポート
- エラーメッセージの検証で共通モジュールを使用

```typescript
// ✅ Good: テストデータの準備（共通モジュールの型定義を使用）
import type { Fan } from '@shared/types/domain/fan';

function createFan(): Fan {
  return {
    id: 'fan-1',
    name: 'ファン1',
    email: 'fan1@example.com',
    tokenBalance: 100,
  };
}

function createMintTokenCommand() {
  return {
    fanId: 'fan-1',
    amount: 10,
    activityType: 'live-attendance',
  };
}
```

## 3.4 生成AIがテストコードを実装する際の重要な注意点

### 3.4.1 設計書を必ず参照すること

**⚠️ 重要**: テストコードを実装する前に、必ず設計書を参照してください。

#### 設計書から読み取るべき情報

1. **ビジネスルール**
   - トークン発行のルール（例: ライブ参加で10トークン、グッズ購入で5トークン）
   - トークン転送のルール（例: 残高が不足している場合は転送できない）
   - 投票のルール（例: 1つのイベントに1回のみ投票可能）

2. **ドメインルール**
   - Entity の不変条件（例: トークン量は正の値でなければならない）
   - ValueObject の制約（例: メールアドレスの形式）
   - 状態遷移のルール（例: 投票済みのイベントには再投票できない）

3. **機能要件**
   - UseCase の入力・出力の仕様
   - エラーハンドリングの仕様
   - ドメインイベントの発行タイミング

#### 設計書の参照方法

```typescript
// ✅ Good: 設計書を参照してテストケースを作成
/**
 * 設計書: Documents/token/token-minting/トークン発行_詳細設計.md
 * 要件: ライブ参加で10トークン、グッズ購入で5トークン、長期応援で1トークン/日
 */
it('ライブ参加で10トークンが発行される', async () => {
  // 設計書の要件に基づいたテスト
  const command = createMintTokenCommand({ activityType: 'live-attendance' });
  await useCase.execute(command);

  expect(mockTokenRepository.mint).toHaveBeenCalledWith(
    expect.objectContaining({
      amount: 10, // 設計書の要件: ライブ参加で10トークン
    })
  );
});
```

### 3.4.2 期待結果は設計書から読み取ること

**⚠️ 禁止**: 実装コードを見て期待結果を設定しないこと。

#### ❌ Bad: 実装に合わせて期待結果を設定

```typescript
// ❌ Bad: 実装コードを見て期待結果を設定
// 実装: mint-token.use-case.ts を見て期待結果を設定
it('トークン発行成功', async () => {
  // 実装コードの戻り値を見て期待結果を設定している（間違い）
  const result = await useCase.execute(command);
  expect(result).toEqual({
    // 実装依存の期待結果
  });
});
```

#### ✅ Good: 設計書から期待結果を読み取る

```typescript
// ✅ Good: 設計書から期待結果を読み取る
/**
 * 設計書: Documents/token/token-minting/トークン発行_詳細設計.md
 * 要件: トークン発行成功時、発行されたトークンIDを返却
 */
it('トークン発行成功時、設計書に基づいた結果が返却される', async () => {
  const command = createMintTokenCommand();
  const expectedTokenId = 'token-123';
  mockTokenRepository.mint.mockResolvedValue(expectedTokenId);

  const result = await useCase.execute(command);

  // 設計書に基づいた期待結果
  expect(result).toEqual({
    tokenId: expectedTokenId,
  });
});
```

### 3.4.3 バグが隠蔽されるテストコードの禁止

**⚠️ 禁止**: バグを隠蔽するようなテストコードは書かないこと。

#### ❌ Bad: バグを隠蔽するテストコード

```typescript
// ❌ Bad: 実装のバグを隠蔽するテスト
it('トークン発行成功', async () => {
  // 実装が間違っていてもテストが通ってしまう
  expect(mockTokenRepository.mint).toHaveBeenCalled();
  // 引数の検証が不十分（実装のバグを見逃す）
});
```

#### ✅ Good: バグを検出できるテストコード

```typescript
// ✅ Good: バグを検出できるテスト
/**
 * 設計書: Documents/token/token-minting/トークン発行_詳細設計.md
 * 要件: ライブ参加で10トークンが発行される
 */
it('ライブ参加で10トークンが発行される', async () => {
  const command = createMintTokenCommand({
    activityType: 'live-attendance',
  });

  await useCase.execute(command);

  // 設計書に基づいた正確なアサーション
  expect(mockTokenRepository.mint).toHaveBeenCalledWith(
    command.fanId,
    10, // 設計書の要件: ライブ参加で10トークン
    'live-attendance',
  );
});
```

### 3.4.4 その他の生成AI向け留意点

#### 1. テストケースの網羅性

**設計書に記載されているすべてのビジネスルールをテストする**:

```typescript
// ✅ Good: 設計書の要件を網羅的にテスト
describe('MintTokenUseCase', () => {
  // 設計書の要件1: ライブ参加で10トークン
  it('ライブ参加で10トークンが発行される', async () => {
    // ...
  });

  // 設計書の要件2: グッズ購入で5トークン
  it('グッズ購入で5トークンが発行される', async () => {
    // ...
  });

  // 設計書の要件3: 長期応援で1トークン/日
  it('長期応援で1トークン/日が発行される', async () => {
    // ...
  });
});
```

#### 2. ドメインルールのテスト

**設計書に記載されているドメインルールを必ずテストする**:

```typescript
// ✅ Good: ドメインルールをテスト
/**
 * 設計書: Documents/token/token/トークン_ドメインモデル.md
 * ドメインルール: トークン量は正の値でなければならない
 */
it('負の値でトークンを作成するとエラー', () => {
  expect(() => {
    Token.create('token-1', 'fan-1', -100, 'live-attendance');
  }).toThrow('トークン量は正の値でなければなりません');
});
```

#### 3. エラーメッセージの検証

**共通モジュールのエラーメッセージを使用して検証する**:

```typescript
// ✅ Good: 共通モジュールのエラーメッセージを使用
import { getErrorMessage } from '@shared/messages/errors';

it('トークン残高が不足している場合、適切なエラーがスローされる', async () => {
  const errorCode = 'TOKEN_INSUFFICIENT_BALANCE';
  mockTokenRepository.findByFanId.mockResolvedValue({
    fanId: 'fan-1',
    balance: 5, // 不足
  });

  await expect(useCase.execute(command)).rejects.toThrow(
    getErrorMessage(errorCode)
  );
});
```

#### 4. テストコメントの記載

**設計書の参照元をコメントで明記する**:

```typescript
// ✅ Good: 設計書の参照元をコメントで明記
/**
 * 設計書: Documents/token/token-minting/トークン発行_詳細設計.md
 * 要件: 
 * - ライブ参加: 10トークン
 * - グッズ購入: 5トークン
 * - 長期応援: 1トークン/日
 */
it('ライブ参加で10トークンが発行される', async () => {
  // テスト実装
});
```

## 4. 実装パターン

### 4.1 UseCase のテスト例

```typescript
// modules/token-management/token-minting/application/use-cases/mint-token.use-case.spec.ts
import { MintTokenUseCase } from './mint-token.use-case';
import { ITokenRepository } from '../../domain/repositories/token.repository';
import { IEventPublisher } from '@core/events/event-publisher';
import { Logger } from '@core/logger/logger';
import { getErrorMessage } from '@shared/messages/errors';

describe('MintTokenUseCase', () => {
  let useCase: MintTokenUseCase;
  let mockTokenRepository: jest.Mocked<ITokenRepository>;
  let mockEventPublisher: jest.Mocked<IEventPublisher>;
  let mockLogger: jest.Mocked<Logger>;

  // テストデータの準備
  function createMintTokenCommand(overrides?: Partial<MintTokenCommand>) {
    return {
      fanId: 'fan-1',
      amount: 10,
      activityType: 'live-attendance',
      ...overrides,
    };
  }

  beforeEach(() => {
    mockTokenRepository = {
      mint: jest.fn(),
      findByFanId: jest.fn(),
    } as any;

    mockEventPublisher = {
      publish: jest.fn(),
    } as any;

    mockLogger = {
      log: jest.fn(),
      error: jest.fn(),
    } as any;

    useCase = new MintTokenUseCase(
      mockTokenRepository,
      mockEventPublisher,
      mockLogger,
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('正常系', () => {
    /**
     * 設計書: Documents/token/token-minting/トークン発行_詳細設計.md
     * 要件: ライブ参加で10トークンが発行される
     */
    it('ライブ参加で10トークンが発行される', async () => {
      const command = createMintTokenCommand({
        activityType: 'live-attendance',
      });
      const expectedTokenId = 'token-123';

      mockTokenRepository.mint.mockResolvedValue(expectedTokenId);

      const result = await useCase.execute(command);

      expect(result.tokenId).toBe(expectedTokenId);
      expect(mockTokenRepository.mint).toHaveBeenCalledWith(
        command.fanId,
        10, // 設計書の要件: ライブ参加で10トークン
        'live-attendance',
      );
      expect(mockEventPublisher.publish).toHaveBeenCalled();
      expect(mockLogger.log).toHaveBeenCalledWith(
        'トークン発行を開始しました',
        expect.objectContaining({
          fanId: command.fanId,
        }),
      );
    });
  });

  describe('異常系', () => {
    it('トークン残高が不足している場合、適切なエラーがスローされる', async () => {
      const command = createMintTokenCommand();
      const errorCode = 'TOKEN_INSUFFICIENT_BALANCE';

      mockTokenRepository.findByFanId.mockResolvedValue({
        fanId: 'fan-1',
        balance: 5, // 不足
      });

      await expect(useCase.execute(command)).rejects.toThrow(
        getErrorMessage(errorCode)
      );
    });
  });
});
```

### 4.2 Entity のテスト例

```typescript
// modules/token-management/token/domain/entities/token.entity.spec.ts
import { Token } from './token.entity';

describe('Token', () => {
  /**
   * 設計書: Documents/token/token/トークン_ドメインモデル.md
   * ドメインルール: トークン量は正の値でなければならない
   */
  describe('create', () => {
    it('正の値でトークンを作成できる', () => {
      const token = Token.create('token-1', 'fan-1', 100, 'live-attendance');

      expect(token.getAmount()).toBe(100);
      expect(token.getFanId()).toBe('fan-1');
      expect(token.getActivityType()).toBe('live-attendance');
    });

    it('負の値でトークンを作成するとエラー', () => {
      expect(() => {
        Token.create('token-1', 'fan-1', -100, 'live-attendance');
      }).toThrow('トークン量は正の値でなければなりません');
    });

    it('ゼロでトークンを作成するとエラー', () => {
      expect(() => {
        Token.create('token-1', 'fan-1', 0, 'live-attendance');
      }).toThrow('トークン量は正の値でなければなりません');
    });
  });

  describe('transfer', () => {
    /**
     * 設計書: Documents/token/token/トークン_ドメインモデル.md
     * ドメインルール: 転送量は現在の残高以下でなければならない
     */
    it('残高以下の転送量で転送できる', () => {
      const token = Token.create('token-1', 'fan-1', 100, 'live-attendance');

      token.transfer('fan-2', 50);

      expect(token.getAmount()).toBe(50);
    });

    it('残高を超える転送量で転送するとエラー', () => {
      const token = Token.create('token-1', 'fan-1', 100, 'live-attendance');

      expect(() => {
        token.transfer('fan-2', 150);
      }).toThrow('転送量が残高を超えています');
    });
  });
});
```

### 4.3 ValueObject のテスト例

```typescript
// modules/token-management/token/domain/value-objects/token-amount.vo.spec.ts
import { TokenAmount } from './token-amount.vo';

describe('TokenAmount', () => {
  /**
   * 設計書: Documents/token/token/トークン_ドメインモデル.md
   * ドメインルール: トークン量は正の値でなければならない
   */
  describe('create', () => {
    it('正の値でTokenAmountを作成できる', () => {
      const amount = TokenAmount.create(100);

      expect(amount.getValue()).toBe(100);
    });

    it('負の値でTokenAmountを作成するとエラー', () => {
      expect(() => {
        TokenAmount.create(-100);
      }).toThrow('トークン量は正の値でなければなりません');
    });
  });

  describe('equals', () => {
    it('同じ値のTokenAmountは等価', () => {
      const amount1 = TokenAmount.create(100);
      const amount2 = TokenAmount.create(100);

      expect(amount1.equals(amount2)).toBe(true);
    });

    it('異なる値のTokenAmountは非等価', () => {
      const amount1 = TokenAmount.create(100);
      const amount2 = TokenAmount.create(200);

      expect(amount1.equals(amount2)).toBe(false);
    });
  });

  describe('add', () => {
    it('TokenAmountを加算できる', () => {
      const amount1 = TokenAmount.create(100);
      const amount2 = TokenAmount.create(50);

      const result = amount1.add(amount2);

      expect(result.getValue()).toBe(150);
      // 不変性の確認: 元のオブジェクトは変更されない
      expect(amount1.getValue()).toBe(100);
      expect(amount2.getValue()).toBe(50);
    });
  });
});
```

### 4.4 DomainService のテスト例

```typescript
// modules/token-management/token/domain/services/token-domain.service.spec.ts
import { TokenDomainService } from './token-domain.service';
import { Token } from '../entities/token.entity';

describe('TokenDomainService', () => {
  let service: TokenDomainService;

  beforeEach(() => {
    service = new TokenDomainService();
  });

  /**
   * 設計書: Documents/token/token/トークン_ドメインモデル.md
   * ドメインルール: 応援活動の種類に応じてトークン量を決定
   */
  describe('calculateTokenAmount', () => {
    it('ライブ参加で10トークンが計算される', () => {
      const amount = service.calculateTokenAmount('live-attendance');

      expect(amount).toBe(10); // 設計書の要件: ライブ参加で10トークン
    });

    it('グッズ購入で5トークンが計算される', () => {
      const amount = service.calculateTokenAmount('goods-purchase');

      expect(amount).toBe(5); // 設計書の要件: グッズ購入で5トークン
    });
  });
});
```

## 5. CI/CD での実行を考慮した設計と実装

### 5.1 テスト実行時間の目標

- **単一テストケース**: 100ms 以内
- **単一テストファイル**: 1秒以内
- **全 UnitTest**: 1分以内

### 5.2 テストの並列実行

Jestはデフォルトで並列実行されますが、以下の設定で最適化できます：

```json
// jest.config.json
{
  "maxWorkers": "50%", // CPUコア数の50%を使用
  "maxConcurrency": 10, // 同時実行数を制限
  "testTimeout": 5000 // 5秒でタイムアウト
}
```

### 5.3 テストの分離

各テストケースは、他のテストケースに依存しないように実装します：

```typescript
// ❌ Bad: テストケース間で状態を共有
let sharedState: any;

it('test 1', () => {
  sharedState = { value: 1 };
});

it('test 2', () => {
  expect(sharedState.value).toBe(1); // 他のテストに依存
});

// ✅ Good: 各テストケースが独立
beforeEach(() => {
  jest.clearAllMocks(); // モックをリセット
});

it('test 1', () => {
  const state = { value: 1 };
  // テスト実行
});

it('test 2', () => {
  const state = { value: 2 };
  // テスト実行
});
```

### 5.4 テストデータの管理

テストデータは、各テストケースで独立して準備します：

```typescript
// ✅ Good: テストデータを関数化して再利用
function createMintTokenCommand(overrides?: Partial<MintTokenCommand>): MintTokenCommand {
  return {
    fanId: 'fan-1',
    amount: 10,
    activityType: 'live-attendance',
    ...overrides,
  };
}

it('正常系: トークン発行成功', async () => {
  const command = createMintTokenCommand();
  // テスト実行
});
```

### 5.5 CI/CDでの実行設定

#### 5.5.1 package.jsonの設定

```json
{
  "scripts": {
    "test:unit": "jest --config ./jest.config.json",
    "test:unit:ci": "jest --config ./jest.config.json --ci --coverage --maxWorkers=2"
  }
}
```

#### 5.5.2 GitHub Actionsの例

```yaml
# .github/workflows/test.yml
name: Test

on:
  pull_request:
    branches: [main]
  push:
    branches: [main]

jobs:
  test-unit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: pnpm/action-setup@v2
        with:
          version: 9
      - uses: actions/setup-node@v3
        with:
          node-version: 20
          cache: 'pnpm'
      - run: pnpm install
      - run: pnpm test:unit:ci
      - uses: codecov/codecov-action@v3
        with:
          files: ./coverage/lcov.info
```

## 6. 品質担保と開発生産性のバランス

### 6.1 テストカバレッジの目標

- **Application層**: 100%カバレッジ（すべてのUseCaseをテスト）
- **Domain層**: 100%カバレッジ（すべてのEntity、ValueObject、DomainServiceをテスト）

### 6.2 テストの優先順位

1. **最優先**: 正常系テスト（すべてのUseCase、Entity、ValueObject）
2. **高優先**: ビジネスルール違反時の例外テスト
3. **中優先**: エッジケース（境界値テスト）
4. **低優先**: 複雑な組み合わせテスト（必要に応じて）

### 6.3 テストの保守性

#### 6.3.1 テストヘルパーの活用

```typescript
// tests/unit/helpers/test-helpers.ts
export function createMockRepository<T>(methods: string[]): jest.Mocked<T> {
  const mock = {} as any;
  methods.forEach((method) => {
    mock[method] = jest.fn();
  });
  return mock as jest.Mocked<T>;
}
```

#### 6.3.2 テストデータの管理

```typescript
// tests/unit/fixtures/token.fixtures.ts
import type { Fan } from '@shared/types/domain/fan';

export const tokenFixtures = {
  fan: (): Fan => ({
    id: 'fan-1',
    name: 'ファン1',
    email: 'fan1@example.com',
    tokenBalance: 100,
  }),
  mintTokenCommand: () => ({
    fanId: 'fan-1',
    amount: 10,
    activityType: 'live-attendance',
  }),
};
```

## 7. チェックリスト

UnitTestを実装する際は、以下のチェックリストを確認してください：

### 7.1 実装前

- [ ] テスト対象のUseCase、Entity、ValueObject、DomainServiceを明確にしたか
- [ ] 正常系・異常系・エッジケースのテストケースを設計したか
- [ ] モック化する依存関係を特定したか
- [ ] テストデータの準備方法を決定したか
- [ ] **設計書を参照してテストケースを設計したか**（生成AI向け）
- [ ] **設計書からビジネスルール、ドメインルール、機能要件を読み取ったか**（生成AI向け）
- [ ] **設計書に記載されているすべての要件をテストする計画を立てたか**（生成AI向け）

### 7.2 実装中

- [ ] すべての依存関係をモック化しているか
- [ ] テストケースが独立しているか（他のテストに依存していないか）
- [ ] ビジネスルールを正確に検証しているか
- [ ] ドメインルールを正確に検証しているか
- [ ] **期待結果を設計書から読み取って設定しているか**（実装コードに依存していないか）（生成AI向け）
- [ ] **設計書に記載されているビジネスルールをテストしているか**（生成AI向け）
- [ ] **バグを隠蔽するようなテストコードになっていないか**（`expect.anything()`を多用していないか、正確なアサーションをしているか）（生成AI向け）
- [ ] **テストコメントに設計書の参照元を記載したか**（生成AI向け）
- [ ] **テストデータが設計書に基づいているか**（生成AI向け）
- [ ] **共通モジュールのエラーメッセージを使用しているか**
- [ ] **共通モジュールの型定義を使用しているか**

### 7.3 実装後

- [ ] すべてのテストが通過するか
- [ ] テストの実行時間が適切か（単一テスト: 100ms以内、単一ファイル: 1秒以内）
- [ ] CI/CDで実行できるか
- [ ] テストコードが保守しやすいか（重複がないか、ヘルパー関数を活用しているか）
- [ ] **設計書に記載されているすべての要件をテストしているか**（生成AI向け）
- [ ] **実装コードではなく設計書に基づいて期待結果を検証しているか**（生成AI向け）
- [ ] **バグを検出できるテストコードになっているか**（緩すぎるアサーションがないか）（生成AI向け）

## 8. 参考資料

- [Jest Documentation](https://jestjs.io/docs/getting-started)
- [NestJS Testing Documentation](https://docs.nestjs.com/fundamentals/testing)
- プロジェクト内のテスト戦略: `src/api/tests/README.md`
- Featureテストガイドライン: `guidelines/FeatureTest_Guidelines.md`
- E2Eテストガイドライン: `guidelines/E2ETest_Guidelines.md`
- 共通モジュールガイドライン: `guidelines/Shared_Module_Guidelines.md`
- APIコーディングガイドライン: `guidelines/API_Coding_Guidelines.md`
