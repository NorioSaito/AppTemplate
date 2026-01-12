# FeatureTest 作成ガイドライン

## ⚠️ 生成AIがテストコードを実装する際の重要な注意点

**生成AIがテストコードを実装する際は、以下の点を必ず遵守してください：**

1. **設計書を必ず参照すること**
   - テスト設計は、設計書から読み取れるドメインルール、ビジネスロジック、機能要件をテストできるようにする
   - 設計書の参照元をコメントで明記する

2. **期待結果は設計書から読み取ること**
   - 実装コードを見て期待結果を設定しないこと
   - 設計書に記載されている仕様に基づいて期待結果を設定する

3. **バグが隠蔽されるようなテストコードは禁止**
   - `expect.anything()`や`expect.any()`を多用しない
   - 正確なアサーションを行う
   - 設計書に基づいた検証を行う

4. **その他の留意点**
   - 設計書に記載されているすべての要件をテストする
   - ドメインルールを必ずテストする
   - エラーレスポンスの形式を設計書に基づいて検証する（共通モジュールのエラーメッセージを使用）
   - テストデータは設計書に基づいて準備する（共通モジュールの型定義を使用）

5. **共通モジュールの利用**
   - エラーメッセージの検証では `@shared/messages/errors` から取得
   - エラーコードの参照では `@shared/messages/errors` を使用
   - 型定義は `@shared/types/` からインポート
   - 詳細は `Shared_Module_Guidelines.md` を参照

詳細は「[3.4 生成AIがテストコードを実装する際の重要な注意点](#34-生成aiがテストコードを実装する際の重要な注意点)」を参照してください。

---

## 1. FeatureTest の目的

### 1.1 なぜ FeatureTest が必要か

FeatureTestは、**HTTPレイヤ（Controller層）の動作を検証**するためのテストです。以下の目的で実装します：

1. **APIコントラクトの検証**
   - リクエスト/レスポンスの形式が仕様通りであることを確認
   - HTTPステータスコードが正しく返却されることを確認
   - エラーレスポンスの形式が統一されていることを確認

2. **HTTPレイヤの統合動作の検証**
   - Controller → UseCase → レスポンスまでの一連の流れが正しく動作することを確認
   - DTOのバリデーションが正しく機能することを確認
   - Guard、Interceptor、Filterが正しく動作することを確認

3. **回帰テストの基盤**
   - APIの仕様変更時に、既存の動作が壊れていないことを確認
   - リファクタリング時の安全性を担保

### 1.2 UnitTest との違い

| 観点 | UnitTest | FeatureTest |
| --- | --- | --- |
| **対象レイヤ** | Application層（UseCase）、Domain層 | Presentation層（Controller） |
| **テスト範囲** | ビジネスロジック単体 | HTTPレイヤ全体 |
| **依存関係** | すべてモック化 | UseCaseはモック化、Controller/Guard/Filterは実装 |
| **実行速度** | 高速（数ms〜数秒） | 中速（数秒〜数十秒） |
| **DB接続** | 不要（モック） | 不要（UseCaseをモック化） |
| **外部サービス** | 不要（モック） | 不要（UseCaseをモック化） |

### 1.3 E2Eテストとの違い

| 観点 | FeatureTest | E2Eテスト |
| --- | --- | --- |
| **対象範囲** | HTTPレイヤのみ | アプリケーション全体（DB、外部API含む） |
| **実行環境** | テスト環境のみ | Docker Composeでサービス起動 |
| **実行速度** | 中速（数秒〜数十秒） | 低速（数十秒〜数分） |
| **DB接続** | 不要 | 必要（実際のDB） |
| **外部サービス** | 不要 | 必要（モックまたは実際のサービス） |
| **CI/CDでの実行** | 常に実行 | マージ前やリリース前に実行 |

## 2. テスト観点

### 2.1 正常系テスト

#### 2.1.1 リクエスト/レスポンスの形式
- ✅ リクエストボディが正しくDTOにマッピングされること
- ✅ レスポンスが正しい形式で返却されること
- ✅ ステータスコードが200（または適切な成功コード）であること
- ✅ レスポンスの各フィールドが正しい型・値であること

#### 2.1.2 UseCaseの呼び出し
- ✅ UseCaseが正しい引数で呼び出されること
- ✅ UseCaseの戻り値がそのままレスポンスとして返却されること
- ✅ リクエスト情報（`req.ip`、`req.headers['user-agent']`など）がUseCaseに正しく渡されること

#### 2.1.3 HTTPヘッダー
- ✅ 必要なヘッダーが正しく設定されること（Content-Type、Authorizationなど）
- ✅ Cookieが正しく設定されること（必要に応じて）

### 2.2 異常系テスト

#### 2.2.1 バリデーションエラー（400 Bad Request）
- ✅ 必須フィールドが欠落している場合
- ✅ 型が不正な場合（文字列が期待されるが数値が送信されるなど）
- ✅ フォーマットが不正な場合（email形式、日付形式など）
- ✅ 値の範囲が不正な場合（最小値・最大値の超過など）

#### 2.2.2 認証エラー（401 Unauthorized）
- ✅ 認証が必要なエンドポイントでトークンが未指定の場合
- ✅ トークンが無効な場合
- ✅ トークンの形式が不正な場合（Bearer形式でないなど）

#### 2.2.3 認証失敗（401 Unauthorized）
- ✅ ユーザーが存在しない場合
- ✅ パスワードが不一致の場合
- ✅ ユーザーが非アクティブな場合
- ✅ Passkey検証が失敗した場合

#### 2.2.4 リソース不存在（404 Not Found）
- ✅ 指定されたリソースが存在しない場合

#### 2.2.5 ビジネスロジックエラー（400 Bad Request）
- ✅ 既にパスキーが登録されている場合
- ✅ チャレンジが期限切れの場合
- ✅ リソースの状態が不正な場合

#### 2.2.6 エラーレスポンスの形式
- ✅ エラーレスポンスが`ErrorResponseDto`の形式であること
- ✅ エラーコード、メッセージ、タイムスタンプ、パス、メソッドが正しく設定されること

### 2.3 エッジケーステスト

- ✅ 空のリクエストボディ
- ✅ null/undefinedの値
- ✅ 空文字列
- ✅ 非常に長い文字列（境界値テスト）
- ✅ 特殊文字を含む文字列
- ✅ Cookieからの値取得（ログアウト時など）

### 2.4 Guard/Interceptor/Filterのテスト

- ✅ Guardが正しく動作すること（認証成功/失敗）
- ✅ Interceptorが正しく動作すること（レスポンス変換など）
- ✅ ExceptionFilterが正しく動作すること（エラーレスポンスの形式統一）

## 3. UnitTest実装前提でのテスト範囲

### 3.1 テストする範囲

#### ✅ テストするもの

1. **Controller層の動作**
   - リクエストの受け取り
   - DTOへのマッピング
   - UseCaseの呼び出し
   - レスポンスの返却

2. **DTOのバリデーション**
   - `class-validator`によるバリデーション
   - バリデーションエラーのレスポンス形式

3. **HTTPレイヤの統合動作**
   - Guard、Interceptor、Filterの動作
   - エラーハンドリングの動作

4. **リクエスト情報の取得**
   - `req.ip`、`req.headers`などの取得
   - Cookieからの値取得

#### ❌ テストしないもの

1. **UseCaseのビジネスロジック**
   - UnitTestで検証済みのため、FeatureTestではモック化する
   - UseCaseの内部実装はテストしない

2. **Repositoryの実装**
   - UnitTestで検証済みのため、FeatureTestでは直接テストしない
   - UseCaseをモック化することで、Repositoryの動作は検証しない

3. **Domain層のロジック**
   - UnitTestで検証済みのため、FeatureTestではテストしない

4. **外部サービスの呼び出し**
   - E2Eテストで検証するため、FeatureTestではモック化する

### 3.2 モック化の方針

#### 3.2.1 UseCaseのモック化

```typescript
// ✅ Good: UseCaseをモック化
const mockSignInWithPasswordUseCase = {
  execute: jest.fn(),
};

const moduleFixture: TestingModule = await Test.createTestingModule({
  imports: [AdminAuthModule],
})
  .overrideProvider(SignInWithPasswordUseCase)
  .useValue(mockSignInWithPasswordUseCase)
  .compile();
```

#### 3.2.2 Guardのモック化（必要に応じて）

```typescript
// ✅ Good: Guardをモック化して認証成功/失敗をテスト
const mockJwtAuthGuard = {
  canActivate: jest.fn((context: ExecutionContext) => {
    const request = context.switchToHttp().getRequest();
    request.user = { userId: 'user-123', loginId: 'admin', role: 'SUPER_ADMIN' };
    return true;
  }),
};

const moduleFixture: TestingModule = await Test.createTestingModule({
  imports: [AdminAuthModule],
})
  .overrideGuard(JwtAuthGuard)
  .useValue(mockJwtAuthGuard)
  .compile();
```

#### 3.2.3 実際のGuardを使用する場合

```typescript
// ✅ Good: 実際のGuardを使用して、JWT検証の動作もテスト
const moduleFixture: TestingModule = await Test.createTestingModule({
  imports: [
    AdminAuthModule,
    JwtModule.register({
      secret: 'test-secret',
      signOptions: { expiresIn: '15m' },
    }),
  ],
}).compile();

// 実際のJWTトークンを生成してテスト
const token = jwtService.sign({ sub: 'user-123', loginId: 'admin', role: 'SUPER_ADMIN' });
```

**推奨**: 認証ロジックが複雑な場合は、実際のGuardを使用してテストすることを推奨します。

### 3.3 テストデータの準備

#### 3.3.1 モックUseCaseの戻り値

```typescript
// ✅ Good: 設計書に基づいた正しい形式でモックデータを準備
const mockLoginResponse: LoginResponseDto = {
  accessToken: 'mock-access-token',
  refreshToken: 'mock-refresh-token',
  admin: {
    id: 'user-123',
    loginId: 'admin_master',
    name: '管理者',
    role: 'SUPER_ADMIN',
  },
  refreshTokenExpiresAt: new Date().toISOString(),
};

mockSignInWithPasswordUseCase.execute.mockResolvedValue(mockLoginResponse);
```

#### 3.3.2 エラーケースのモック

```typescript
// ✅ Good: 設計書に基づいた正しい例外をスロー（共通モジュールのエラーコードを使用）
import { AppException } from '@core/exceptions/app.exception';
import { getErrorMessage, type ErrorCode } from '@shared/messages/errors';

mockSignInWithPasswordUseCase.execute.mockRejectedValue(
  new AppException('AUTH_INVALID_CREDENTIALS', getErrorMessage('AUTH_INVALID_CREDENTIALS'), 401)
);
```

## 3.4 生成AIがテストコードを実装する際の重要な注意点

### 3.4.1 設計書を必ず参照すること

**⚠️ 重要**: テストコードを実装する前に、必ず設計書を参照してください。

#### 設計書から読み取るべき情報

1. **ドメインルール**
   - ビジネスルール（例: Passkey認証では`rememberMe`は常に`true`として扱う）
   - データの制約（例: パスワードの最小長、ロールの種類）
   - 状態遷移のルール（例: 非アクティブなユーザーはログインできない）

2. **ビジネスロジック**
   - 認証フロー（例: Passkey認証のチャレンジ発行 → 検証の流れ）
   - トークンの有効期限（例: Access Token 15分、Refresh Token 8時間/30日）
   - エラーハンドリングのルール（例: 認証失敗時は監査ログに記録）

3. **機能要件**
   - APIの仕様（リクエスト/レスポンスの形式、ステータスコード）
   - エラーレスポンスの形式（エラーコード、メッセージ）
   - 認証が必要なエンドポイント

#### 設計書の参照方法

```typescript
// ✅ Good: 設計書を参照してテストケースを作成
// 設計書: Documents/admin/adminSignIn/運用管理者ログイン画面_詳細設計_バックエンド.md
// 要件: Passkey認証では、rememberMeは常にtrueとして扱い、Refresh Tokenの有効期限を30日に設定

it('Passkey認証ではrememberMeが常にtrueとして扱われる', async () => {
  // 設計書の要件に基づいたテスト
  const response = await request(app.getHttpServer())
    .post('/admin/auth/passkey/verify')
    .send({ credential: mockCredential })
    .expect(200);

  // 設計書の要件: Refresh Tokenの有効期限は30日
  const expiresAt = new Date(response.body.refreshTokenExpiresAt);
  const now = new Date();
  const daysUntilExpiry = Math.floor((expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  expect(daysUntilExpiry).toBeCloseTo(30, 0); // 30日に近い値であることを確認
});
```

### 3.4.2 期待結果は設計書から読み取ること

**⚠️ 禁止**: 実装コードを見て期待結果を設定しないこと。

#### ❌ Bad: 実装に合わせて期待結果を設定

```typescript
// ❌ Bad: 実装コードを見て期待結果を設定
// 実装: sign-in-with-password.use-case.ts を見て期待結果を設定
it('ログイン成功', async () => {
  // 実装コードの戻り値を見て期待結果を設定している（間違い）
  expect(response.body).toEqual({
    accessToken: '実装コードで返している値', // 実装依存
    // ...
  });
});
```

#### ✅ Good: 設計書から期待結果を読み取る

```typescript
// ✅ Good: 設計書から期待結果を読み取る
// 設計書: Documents/admin/adminSignIn/運用管理者ログイン画面_詳細設計_バックエンド.md
// レスポンス形式: { accessToken: string, refreshToken: string, admin: AdminDto, refreshTokenExpiresAt: string }

it('ログイン成功時、設計書に基づいたレスポンス形式で返却される', async () => {
  const response = await request(app.getHttpServer())
    .post('/admin/auth/login')
    .send({ loginId: 'admin', password: 'password' })
    .expect(200);

  // 設計書に基づいた期待結果
  expect(response.body).toMatchObject({
    accessToken: expect.any(String),
    refreshToken: expect.any(String),
    admin: {
      id: expect.any(String),
      loginId: expect.any(String),
      name: expect.any(String),
      role: expect.any(String),
    },
    refreshTokenExpiresAt: expect.any(String),
  });
});
```

#### 期待結果の設定手順

1. **設計書を確認**: まず設計書で期待される動作を確認
2. **テストケースを設計**: 設計書に基づいてテストケースを設計
3. **期待結果を設定**: 設計書に記載されている仕様に基づいて期待結果を設定
4. **実装を確認**: 実装が設計書通りであることを確認（実装が設計書と異なる場合は、実装を修正）

### 3.4.3 バグが隠蔽されるテストコードの禁止

**⚠️ 禁止**: バグを隠蔽するようなテストコードは書かないこと。

#### ❌ Bad: バグを隠蔽するテストコード

```typescript
// ❌ Bad: 実装のバグを隠蔽するテスト
it('ログイン成功', async () => {
  // 実装が間違っていてもテストが通ってしまう
  expect(response.body).toMatchObject({
    // 緩すぎるアサーション（実装のバグを見逃す）
    accessToken: expect.anything(),
  });

  // 実装が間違っていてもテストが通ってしまう
  expect(response.status).toBeLessThanOrEqual(200); // 200以外でも通る
});
```

#### ✅ Good: バグを検出できるテストコード

```typescript
// ✅ Good: バグを検出できるテスト
it('ログイン成功時、設計書に基づいた正確なレスポンスが返却される', async () => {
  const response = await request(app.getHttpServer())
    .post('/admin/auth/login')
    .send({ loginId: 'admin', password: 'password' })
    .expect(200); // 正確なステータスコードを検証

  // 設計書に基づいた正確なアサーション
  expect(response.body).toEqual({
    accessToken: 'mock-access-token',
    refreshToken: 'mock-refresh-token',
    admin: {
      id: 'user-123',
      loginId: 'admin_master',
      name: '管理者',
      role: 'SUPER_ADMIN',
    },
    refreshTokenExpiresAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/),
  });

  // UseCaseが正しい引数で呼び出されることを検証
  expect(signInWithPasswordUseCase.execute).toHaveBeenCalledWith({
    loginId: 'admin',
    password: 'password',
    rememberMe: false,
    ipAddress: expect.any(String),
    userAgent: expect.any(String),
  });
});
```

#### バグを隠蔽しないための原則

1. **正確なアサーション**: `expect.anything()`や`expect.any()`を多用しない
2. **設計書に基づいた検証**: 設計書に記載されている仕様を正確に検証
3. **エッジケースのテスト**: 境界値やエッジケースもテストする
4. **UseCaseの呼び出し検証**: UseCaseが正しい引数で呼び出されることを検証

### 3.4.4 その他の生成AI向け留意点

#### 1. テストケースの網羅性

**設計書に記載されているすべての要件をテストする**:

```typescript
// ✅ Good: 設計書の要件を網羅的にテスト
describe('POST /admin/auth/login', () => {
  // 設計書の要件1: 正常系のテスト
  it('正しいログインIDとパスワードでログイン成功', async () => {
    // ...
  });

  // 設計書の要件2: rememberMeがtrueの場合、Refresh Tokenの有効期限が30日
  it('rememberMeがtrueの場合、Refresh Tokenの有効期限が30日', async () => {
    // 設計書: Remember me が ON の場合、Refresh Token の TTL を 30 日
    // ...
  });

  // 設計書の要件3: rememberMeがfalseの場合、Refresh Tokenの有効期限が8時間
  it('rememberMeがfalseの場合、Refresh Tokenの有効期限が8時間', async () => {
    // 設計書: Remember me が OFF は 8 時間
    // ...
  });

  // 設計書の要件4: 認証失敗時は監査ログに記録
  it('認証失敗時、監査ログに記録される', async () => {
    // 設計書: 認証リクエストに対しての結果は、すべて監査ログに記録
    // ...
  });
});
```

#### 2. ドメインルールのテスト

**設計書に記載されているドメインルールを必ずテストする**:

```typescript
// ✅ Good: ドメインルールをテスト
// 設計書: Passkey認証では、rememberMeは常にtrueとして扱い、Refresh Tokenの有効期限を30日に設定

it('Passkey認証ではrememberMeが常にtrueとして扱われる', async () => {
  // 設計書のドメインルールをテスト
  const response = await request(app.getHttpServer())
    .post('/admin/auth/passkey/verify')
    .send({ credential: mockCredential })
    .expect(200);

  // 設計書の要件: rememberMeは常にtrueとして扱う
  expect(verifyPasskeyUseCase.execute).toHaveBeenCalledWith(
    expect.objectContaining({
      // rememberMeパラメータは渡されない（設計書の要件）
    })
  );

  // 設計書の要件: Refresh Tokenの有効期限は30日
  const expiresAt = new Date(response.body.refreshTokenExpiresAt);
  const now = new Date();
  const daysUntilExpiry = Math.floor((expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  expect(daysUntilExpiry).toBeCloseTo(30, 0);
});
```

#### 3. エラーレスポンスの検証

**設計書に記載されているエラーレスポンスの形式を正確に検証する**:

```typescript
// ✅ Good: 設計書に基づいたエラーレスポンスの検証（共通モジュールのエラーメッセージを使用）
// 設計書: エラーレスポンスは { statusCode, code, message, timestamp, path, method } の形式
import { getErrorMessage } from '@shared/messages/errors';

it('認証失敗時、設計書に基づいたエラーレスポンスが返却される', async () => {
  const errorCode = 'AUTH_INVALID_CREDENTIALS';
  signInWithPasswordUseCase.execute.mockRejectedValue(
    new AppException(errorCode, getErrorMessage(errorCode), 401)
  );

  const response = await request(app.getHttpServer())
    .post('/api/fan/auth/login')
    .send({ loginId: 'fan1', password: 'wrong' })
    .expect(401);

  // 設計書に基づいたエラーレスポンスの形式を検証
  expect(response.body).toMatchObject({
    statusCode: 401,
    code: errorCode,
    message: getErrorMessage(errorCode),
    timestamp: expect.any(String),
    path: '/api/fan/auth/login',
    method: 'POST',
  });
});
```

#### 4. 実装コードの参照方法

**実装コードは参考程度に参照し、期待結果は設計書から読み取る**:

```typescript
// ✅ Good: 実装コードを参考にしつつ、期待結果は設計書から読み取る
// 1. 設計書で期待される動作を確認
// 2. 実装コードでUseCaseのインターフェースを確認（引数、戻り値の型）
// 3. 設計書に基づいて期待結果を設定

it('ログイン成功', async () => {
  // 設計書から期待結果を読み取る
  const expectedResponse = {
    accessToken: 'mock-access-token', // 設計書に基づいた値
    refreshToken: 'mock-refresh-token', // 設計書に基づいた値
    // ...
  };

  // 実装コードでUseCaseのインターフェースを確認（型チェック用）
  signInWithPasswordUseCase.execute.mockResolvedValue(expectedResponse);

  const response = await request(app.getHttpServer())
    .post('/admin/auth/login')
    .send({ loginId: 'admin', password: 'password' })
    .expect(200);

  // 設計書に基づいた期待結果を検証
  expect(response.body).toEqual(expectedResponse);
});
```

#### 5. テストコメントの記載

**設計書の参照元をコメントで明記する**:

```typescript
// ✅ Good: 設計書の参照元をコメントで明記
/**
 * 設計書: Documents/admin/adminSignIn/運用管理者ログイン画面_詳細設計_バックエンド.md
 * 要件: 
 * - Remember me が ON の場合、Refresh Token の TTL を 30 日
 * - Remember me が OFF は 8 時間
 */
it('rememberMeがtrueの場合、Refresh Tokenの有効期限が30日', async () => {
  // テスト実装
});
```

#### 6. テストデータの準備

**設計書に基づいたテストデータを準備する**:

```typescript
// ✅ Good: 設計書に基づいたテストデータ
// 設計書: ログインIDは必須、パスワードは必須、rememberMeは任意（デフォルト: false）

function createLoginRequest(overrides?: Partial<LoginRequestDto>): LoginRequestDto {
  return {
    loginId: 'admin_master', // 設計書に基づいた必須フィールド
    password: 'password123', // 設計書に基づいた必須フィールド
    rememberMe: false, // 設計書に基づいたデフォルト値
    ...overrides,
  };
}
```

#### 7. チェックリスト

**テストコードを実装する際は、以下のチェックリストを確認してください**:

- [ ] 設計書を参照してテストケースを設計したか
- [ ] 期待結果を設計書から読み取ったか（実装コードに依存していないか）
- [ ] 設計書に記載されているすべての要件をテストしているか
- [ ] ドメインルールをテストしているか
- [ ] バグを隠蔽するようなテストコードになっていないか
- [ ] エラーレスポンスの形式を設計書に基づいて検証しているか
- [ ] テストコメントに設計書の参照元を記載したか
- [ ] テストデータが設計書に基づいているか

## 4. DB接続について

### 4.1 DB接続は不要

**FeatureTestでは、DB接続は不要です。**

理由：
1. **UseCaseをモック化するため**: UseCaseがDBにアクセスしないため、DB接続は不要
2. **実行速度の向上**: DB接続がないため、テストの実行が高速
3. **CI/CDでの実行**: DB接続が不要なため、CI/CD環境での実行が容易

### 4.2 DB接続が必要な場合はE2Eテスト

DB接続が必要なテストは、**E2Eテスト**で実装します：

```typescript
// ❌ Bad: FeatureTestでDB接続
const moduleFixture: TestingModule = await Test.createTestingModule({
  imports: [AdminAuthModule, PrismaModule], // DB接続
}).compile();

// ✅ Good: E2EテストでDB接続
// tests/e2e/admin-auth.e2e-spec.ts
describe('AdminAuthController (e2e)', () => {
  // Docker ComposeでDBを起動してからテスト
});
```

### 4.3 PrismaServiceのモック化

UseCaseがPrismaServiceを使用している場合でも、UseCaseをモック化するため、PrismaServiceのモック化は不要です：

```typescript
// ❌ Bad: PrismaServiceをモック化（不要）
const mockPrismaService = {
  adminUser: {
    findUnique: jest.fn(),
  },
};

// ✅ Good: UseCaseをモック化するため、PrismaServiceのモック化は不要
const mockSignInWithPasswordUseCase = {
  execute: jest.fn(),
};
```

## 5. CI/CDでの実行を考慮した設計と実装

### 5.1 テスト実行時間の目標

- **単一テストケース**: 1秒以内
- **単一テストファイル**: 10秒以内
- **全FeatureTest**: 5分以内

### 5.2 テストの並列実行

Jestはデフォルトで並列実行されますが、以下の設定で最適化できます：

```json
// jest.config.json
{
  "maxWorkers": "50%", // CPUコア数の50%を使用
  "maxConcurrency": 5, // 同時実行数を制限
  "testTimeout": 10000 // 10秒でタイムアウト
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
function createLoginRequest(): LoginRequestDto {
  return {
    loginId: 'admin_master',
    password: 'password123',
    rememberMe: false,
  };
}

function createLoginResponse(): LoginResponseDto {
  return {
    accessToken: 'mock-access-token',
    refreshToken: 'mock-refresh-token',
    admin: {
      id: 'user-123',
      loginId: 'admin_master',
      name: '管理者',
      role: 'SUPER_ADMIN',
    },
    refreshTokenExpiresAt: new Date().toISOString(),
  };
}

it('正常系: ログイン成功', async () => {
  const request = createLoginRequest();
  const response = createLoginResponse();
  
  mockSignInWithPasswordUseCase.execute.mockResolvedValue(response);
  
  // テスト実行
});
```

### 5.5 エラーハンドリングのテスト

エラーハンドリングのテストは、実際の例外をスローしてテストします：

```typescript
// ✅ Good: 実際の例外をスロー（共通モジュールのエラーメッセージを使用）
import { AppException } from '@core/exceptions/app.exception';
import { getErrorMessage } from '@shared/messages/errors';

it('異常系: ログイン失敗', async () => {
  const errorCode = 'AUTH_INVALID_CREDENTIALS';
  mockSignInWithPasswordUseCase.execute.mockRejectedValue(
    new AppException(errorCode, getErrorMessage(errorCode), 401)
  );

  const response = await request(app.getHttpServer())
    .post('/api/fan/auth/login')
    .send({ loginId: 'fan1', password: 'wrong' })
    .expect(401);

  expect(response.body).toMatchObject({
    statusCode: 401,
    code: errorCode,
    message: getErrorMessage(errorCode),
  });
});
```

### 5.6 CI/CDでの実行設定

#### 5.6.1 package.jsonの設定

```json
{
  "scripts": {
    "test:feature": "jest --config ./tests/feature/jest.config.json",
    "test:feature:ci": "jest --config ./tests/feature/jest.config.json --ci --coverage --maxWorkers=2"
  }
}
```

#### 5.6.2 GitHub Actionsの例

```yaml
# .github/workflows/test.yml
name: Test

on:
  pull_request:
    branches: [main]
  push:
    branches: [main]

jobs:
  test-feature:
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
      - run: pnpm test:feature:ci
      - uses: codecov/codecov-action@v3
        with:
          files: ./coverage/lcov.info
```

### 5.7 テストの安定性

#### 5.7.1 非決定的な動作の回避

```typescript
// ❌ Bad: 時刻に依存するテスト
it('should return current time', () => {
  const response = await request(app.getHttpServer())
    .get('/time')
    .expect(200);
  
  expect(response.body.time).toBe(new Date().toISOString()); // 時刻が一致しない可能性
});

// ✅ Good: 時刻をモック化
beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date('2024-01-01T00:00:00Z'));
});

afterEach(() => {
  jest.useRealTimers();
});

it('should return current time', () => {
  const response = await request(app.getHttpServer())
    .get('/time')
    .expect(200);
  
  expect(response.body.time).toBe('2024-01-01T00:00:00.000Z');
});
```

#### 5.7.2 非同期処理の適切な待機

```typescript
// ✅ Good: 適切にawaitを使用
it('should handle async operation', async () => {
  const response = await request(app.getHttpServer())
    .post('/async')
    .send({ data: 'test' })
    .expect(200);
  
  expect(response.body).toMatchObject({ success: true });
});
```

## 6. 実装パターン

### 6.1 テストファイルの構造

```typescript
// tests/feature/fan-management/auth/fan-auth.controller.feature-spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { FanAuthModule } from '@modules/fan-management/auth/presentation/fan-auth.module';
import { SignInUseCase } from '@modules/fan-management/auth/application/use-cases/sign-in.use-case';
import type { Fan } from '@shared/types/domain/fan';

describe('FanAuthController', () => {
  let app: INestApplication;
  let signInUseCase: jest.Mocked<SignInUseCase>;

  // テストデータの準備（共通モジュールの型定義を使用）
  function createLoginRequest() {
    return {
      loginId: 'fan1',
      password: 'password123',
    };
  }

  function createLoginResponse() {
    return {
      accessToken: 'mock-access-token',
      refreshToken: 'mock-refresh-token',
      fan: {
        id: 'fan-123',
        loginId: 'fan1',
        name: 'ファン1',
        email: 'fan1@example.com',
        tokenBalance: 100,
      } as Fan,
      refreshTokenExpiresAt: new Date().toISOString(),
    };
  }

  beforeEach(async () => {
    // モックUseCaseの作成
    const mockSignInWithPasswordUseCase = {
      execute: jest.fn(),
    };

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AdminAuthModule],
    })
      .overrideProvider(SignInWithPasswordUseCase)
      .useValue(mockSignInWithPasswordUseCase)
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    signInWithPasswordUseCase = moduleFixture.get(SignInWithPasswordUseCase);
  });

  afterEach(async () => {
    await app.close();
    jest.clearAllMocks();
  });

  describe('POST /api/fan/auth/login', () => {
    describe('正常系', () => {
      it('正しいログインIDとパスワードでログイン成功', async () => {
        const requestBody = createLoginRequest();
        const responseBody = createLoginResponse();

        signInUseCase.execute.mockResolvedValue(responseBody);

        const response = await request(app.getHttpServer())
          .post('/api/fan/auth/login')
          .send(requestBody)
          .expect(200);

        expect(response.body).toEqual(responseBody);
        expect(signInUseCase.execute).toHaveBeenCalledWith({
          loginId: requestBody.loginId,
          password: requestBody.password,
          ipAddress: expect.any(String),
          userAgent: expect.any(String),
        });
      });
    });

    describe('異常系', () => {
      it('loginIdが未指定の場合、400エラー', async () => {
        const response = await request(app.getHttpServer())
          .post('/api/fan/auth/login')
          .send({ password: 'password123' })
          .expect(400);

        expect(response.body).toMatchObject({
          statusCode: 400,
          code: 'COMMON_VALIDATION_ERROR',
        });
      });

      it('ログイン失敗時、401エラー（共通モジュールのエラーメッセージを使用）', async () => {
        const { getErrorMessage } = await import('@shared/messages/errors');
        const errorCode = 'AUTH_INVALID_CREDENTIALS';
        signInUseCase.execute.mockRejectedValue(
          new AppException(errorCode, getErrorMessage(errorCode), 401)
        );

        const response = await request(app.getHttpServer())
          .post('/api/fan/auth/login')
          .send({ loginId: 'fan1', password: 'wrong' })
          .expect(401);

        expect(response.body).toMatchObject({
          statusCode: 401,
          code: errorCode,
          message: getErrorMessage(errorCode),
        });
      });
    });
  });
});
```

### 6.2 認証が必要なエンドポイントのテスト

```typescript
describe('POST /admin/auth/passkey/registration/challenge', () => {
  let jwtService: JwtService;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        AdminAuthModule,
        JwtModule.register({
          secret: 'test-secret',
          signOptions: { expiresIn: '15m' },
        }),
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    jwtService = moduleFixture.get(JwtService);
  });

  it('有効なAccess Tokenでチャレンジが発行される', async () => {
    const token = jwtService.sign({
      sub: 'user-123',
      loginId: 'admin',
      role: 'SUPER_ADMIN',
    });

    const response = await request(app.getHttpServer())
      .post('/admin/auth/passkey/registration/challenge')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(response.body).toHaveProperty('challenge');
  });

  it('Authorizationヘッダーが未指定の場合、401エラー', async () => {
    const response = await request(app.getHttpServer())
      .post('/admin/auth/passkey/registration/challenge')
      .expect(401);

    expect(response.body).toMatchObject({
      statusCode: 401,
    });
  });
});
```

## 7. 品質担保と開発生産性のバランス

### 7.1 テストカバレッジの目標

- **正常系**: 100%カバレッジ（すべてのエンドポイントで正常系をテスト）
- **異常系**: 80%以上のカバレッジ（主要なエラーパターンをテスト）
- **エッジケース**: 60%以上のカバレッジ（重要なエッジケースをテスト）

### 7.2 テストの優先順位

1. **最優先**: 正常系テスト（すべてのエンドポイント）
2. **高優先**: バリデーションエラー、認証エラー
3. **中優先**: ビジネスロジックエラー、リソース不存在
4. **低優先**: エッジケース（必要に応じて）

### 7.3 テストの保守性

#### 7.3.1 テストヘルパーの活用

```typescript
// tests/feature/helpers/test-helpers.ts
export function createMockUseCase<T>(methods: string[]): jest.Mocked<T> {
  const mock = {} as any;
  methods.forEach((method) => {
    mock[method] = jest.fn();
  });
  return mock as jest.Mocked<T>;
}

export function createTestApp(module: any, overrides?: any[]): Promise<INestApplication> {
  // テストアプリケーションの作成ロジック
}
```

#### 7.3.2 テストデータの管理

```typescript
// tests/feature/fixtures/admin-auth.fixtures.ts
export const adminAuthFixtures = {
  loginRequest: {
    valid: () => ({
      loginId: 'admin_master',
      password: 'password123',
      rememberMe: false,
    }),
    invalid: {
      missingLoginId: () => ({
        password: 'password123',
      }),
      missingPassword: () => ({
        loginId: 'admin_master',
      }),
    },
  },
  loginResponse: () => ({
    accessToken: 'mock-access-token',
    refreshToken: 'mock-refresh-token',
    admin: {
      id: 'user-123',
      loginId: 'admin_master',
      name: '管理者',
      role: 'SUPER_ADMIN',
    },
    refreshTokenExpiresAt: new Date().toISOString(),
  }),
};
```

### 7.4 テストの実行時間の最適化

1. **並列実行**: Jestの並列実行を活用
2. **モックの活用**: DB接続や外部サービスをモック化
3. **テストの分離**: テストケース間の依存を排除
4. **不要なテストの削除**: 重複するテストを削除

## 8. チェックリスト

FeatureTestを実装する際は、以下のチェックリストを確認してください：

### 8.1 実装前

- [ ] テスト対象のエンドポイントを明確にしたか
- [ ] 正常系・異常系・エッジケースのテストケースを設計したか
- [ ] モック化するUseCaseを特定したか
- [ ] テストデータの準備方法を決定したか
- [ ] **設計書を参照してテストケースを設計したか**（生成AI向け）
- [ ] **設計書からドメインルール、ビジネスロジック、機能要件を読み取ったか**（生成AI向け）
- [ ] **設計書に記載されているすべての要件をテストする計画を立てたか**（生成AI向け）

### 8.2 実装中

- [ ] UseCaseをモック化しているか
- [ ] テストケースが独立しているか（他のテストに依存していないか）
- [ ] エラーレスポンスの形式を検証しているか
- [ ] リクエスト情報（ipAddress、userAgentなど）がUseCaseに正しく渡されることを検証しているか
- [ ] **期待結果を設計書から読み取って設定しているか**（実装コードに依存していないか）（生成AI向け）
- [ ] **設計書に記載されているドメインルールをテストしているか**（生成AI向け）
- [ ] **バグを隠蔽するようなテストコードになっていないか**（`expect.anything()`を多用していないか、正確なアサーションをしているか）（生成AI向け）
- [ ] **テストコメントに設計書の参照元を記載したか**（生成AI向け）
- [ ] **テストデータが設計書に基づいているか**（生成AI向け）
- [ ] **共通モジュールのエラーメッセージを使用しているか**
- [ ] **共通モジュールの型定義を使用しているか**

### 8.3 実装後

- [ ] すべてのテストが通過するか
- [ ] テストの実行時間が適切か（単一テスト: 1秒以内、単一ファイル: 10秒以内）
- [ ] CI/CDで実行できるか
- [ ] テストコードが保守しやすいか（重複がないか、ヘルパー関数を活用しているか）
- [ ] **設計書に記載されているすべての要件をテストしているか**（生成AI向け）
- [ ] **実装コードではなく設計書に基づいて期待結果を検証しているか**（生成AI向け）
- [ ] **バグを検出できるテストコードになっているか**（緩すぎるアサーションがないか）（生成AI向け）

## 9. 参考資料

- [NestJS Testing Documentation](https://docs.nestjs.com/fundamentals/testing)
- [Supertest Documentation](https://github.com/visionmedia/supertest)
- [Jest Documentation](https://jestjs.io/docs/getting-started)
- プロジェクト内のテスト戦略: `apps/backend/tests/README.md`
- APIコーディングガイドライン: `Documents/API_Coding_Guidelines.md`
