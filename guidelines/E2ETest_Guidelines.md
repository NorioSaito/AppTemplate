# E2Eテスト（ブラウザベース）作成ガイドライン

## ⚠️ 生成AIがテストコードを実装する際の重要な注意点

**生成AIがテストコードを実装する際は、以下の点を必ず遵守してください：**

1. **設計書を必ず参照すること**
   - テスト設計は、設計書から読み取れるUI/UX要件、画面遷移、ユーザー操作フローをテストできるようにする
   - 設計書の参照元をコメントで明記する

2. **期待結果は設計書から読み取ること**
   - 実装コードを見て期待結果を設定しないこと
   - 設計書に記載されている仕様に基づいて期待結果を設定する

3. **実際のユーザー操作をシミュレートすること**
   - ブラウザの実際の動作を再現する（クリック、入力、待機など）
   - タイミングの問題を考慮した適切な待機処理を実装する

4. **その他の留意点**
   - 設計書に記載されているすべての画面遷移をテストする
   - UI要素の存在確認とテキスト内容の検証を行う
   - エラーメッセージの表示を設計書に基づいて検証する（共通モジュールのエラーメッセージを使用）
   - テストデータは設計書に基づいて準備する（共通モジュールの型定義を使用）

5. **共通モジュールの利用**
   - エラーメッセージの検証では `@shared/messages/errors` から取得
   - 型定義は `@shared/types/` からインポート
   - 詳細は `Shared_Module_Guidelines.md` を参照

詳細は「[3.4 生成AIがテストコードを実装する際の重要な注意点](#34-生成aiがテストコードを実装する際の重要な注意点)」を参照してください。

---

## 1. E2Eテスト（ブラウザベース）の目的

### 1.1 なぜE2Eテスト（ブラウザベース）が必要か

E2Eテスト（ブラウザベース）は、**フロントエンド（Next.js）とバックエンド（NestJS）を統合し、実際のブラウザでユーザー操作をシミュレート**するためのテストです。以下の目的で実装します：

1. **アプリケーション全体の統合検証**
   - フロントエンドとバックエンドが正しく連携することを確認
   - 実際のDB、外部APIとの統合動作を確認
   - エンドツーエンドのユーザーフローの検証

2. **UI/UXの検証**
   - 画面表示が正しく行われることを確認
   - ユーザー操作（クリック、入力、選択など）が正しく動作することを確認
   - 画面遷移が正しく行われることを確認
   - エラーメッセージが適切に表示されることを確認

3. **回帰テストの基盤**
   - 機能追加・変更時に、既存の動作が壊れていないことを確認
   - リファクタリング時の安全性を担保

### 1.2 既存のテストとの違い

| 観点 | Unit | Feature | E2E（API） | E2E（ブラウザ） |
|------|------|---------|------------|----------------|
| **対象レイヤ** | Application層、Domain層 | Presentation層（Controller） | Nest + DB + 外部API | フロントエンド + バックエンド + DB + 外部API |
| **テスト範囲** | ビジネスロジック単体 | HTTPレイヤ全体 | API統合 | アプリケーション全体 |
| **実行環境** | モックのみ | Nest TestingModule | Docker Compose | Docker Compose + ブラウザ |
| **実行速度** | 高速（数ms〜数秒） | 中速（数秒〜数十秒） | 低速（数十秒〜数分） | 低速（数十秒〜数分） |
| **DB接続** | 不要（モック） | 不要（UseCaseをモック化） | 必要（実際のDB） | 必要（実際のDB） |
| **ブラウザ** | 不要 | 不要 | 不要 | 必要（Playwright） |
| **CI/CDでの実行** | 常に実行 | 常に実行 | マージ前やリリース前に実行 | マージ前やリリース前に実行 |

### 1.3 テストツールの選定

**Playwright** を採用します。理由：

1. **高速**: 他のツール（Cypress、Puppeteer）と比較して高速
2. **複数ブラウザ対応**: Chromium、Firefox、WebKit をサポート
3. **TypeScript対応**: プロジェクトのTypeScript環境に最適
4. **自動待機**: 要素の出現を自動的に待機し、フレーキーなテストを防止
5. **スクリーンショット/動画記録**: 失敗時のデバッグが容易
6. **モノレポ対応**: モノレポ構成に適している

## 2. テスト観点

### 2.1 画面表示のテスト

#### 2.1.1 要素の存在確認
- ✅ 必要なUI要素（ボタン、入力欄、リンクなど）が表示されていること
- ✅ ローディング状態が適切に表示されること
- ✅ エラーメッセージが適切に表示されること

#### 2.1.2 テキスト内容の確認
- ✅ 画面タイトル、ラベル、ボタンテキストが正しいこと
- ✅ エラーメッセージが設計書通りに表示されること
- ✅ 成功メッセージが設計書通りに表示されること

#### 2.1.3 スタイリングの確認
- ✅ レイアウトが崩れていないこと（必要に応じて）
- ✅ レスポンシブデザインが正しく動作すること（必要に応じて）

### 2.2 画面での操作のテスト

#### 2.2.1 フォーム入力
- ✅ テキスト入力が正しく動作すること
- ✅ パスワード入力が正しく動作すること（マスク表示）
- ✅ チェックボックスが正しく動作すること
- ✅ セレクトボックスが正しく動作すること

#### 2.2.2 ボタン操作
- ✅ ボタンクリックが正しく動作すること
- ✅ ローディング中はボタンが無効化されること
- ✅ 送信ボタンが正しく動作すること

#### 2.2.3 タブ切り替え
- ✅ タブ切り替えが正しく動作すること
- ✅ タブ切り替え時にフォーム状態がリセットされること（必要に応じて）

### 2.3 画面遷移のテスト

#### 2.3.1 正常系の遷移
- ✅ ログイン成功後に適切なページに遷移すること
- ✅ ログアウト後に適切なページに遷移すること
- ✅ 認証が必要なページへのアクセスが正しくリダイレクトされること

#### 2.3.2 異常系の遷移
- ✅ 認証失敗時にログイン画面に留まること
- ✅ エラー発生時に適切なエラーページに遷移すること（必要に応じて）

#### 2.3.3 URLの確認
- ✅ 遷移後のURLが正しいこと
- ✅ クエリパラメータが正しく設定されること（必要に応じて）

### 2.4 認証フローのテスト

#### 2.4.1 ID/パスワードログイン
- ✅ 正しい認証情報でログイン成功すること
- ✅ 間違った認証情報でログイン失敗すること
- ✅ Remember me が正しく動作すること
- ✅ エラーメッセージが正しく表示されること

#### 2.4.2 Passkeyログイン
- ✅ Passkey認証が正しく動作すること
- ✅ Passkey認証失敗時に適切なエラーが表示されること
- ✅ Passkey未登録時に適切なメッセージが表示されること

#### 2.4.3 ログアウト
- ✅ ログアウトが正しく動作すること
- ✅ ログアウト後に認証が必要なページにアクセスできないこと

### 2.5 エラーハンドリングのテスト

#### 2.5.1 バリデーションエラー
- ✅ 必須項目未入力時にエラーメッセージが表示されること
- ✅ 不正な形式の入力時にエラーメッセージが表示されること

#### 2.5.2 APIエラー
- ✅ サーバーエラー時に適切なエラーメッセージが表示されること
- ✅ ネットワークエラー時に適切なエラーメッセージが表示されること

## 3. テスト設計方針

### 3.1 テスト構造

```
tests/
└── e2e/                              # ブラウザベースE2Eテスト
    ├── playwright.config.ts          # Playwright設定ファイル
    ├── fixtures/                     # テストデータ・ヘルパー
    │   ├── test-data.ts             # テストデータ
    │   ├── auth-helpers.ts          # 認証ヘルパー
    │   └── db-helpers.ts            # DB操作ヘルパー
    ├── pages/                        # Page Object Model
    │   ├── admin-signin.page.ts     # ログイン画面
    │   └── admin-dashboard.page.ts  # ダッシュボード画面
    └── specs/                        # テストスペック
        └── admin-signin.spec.ts     # ログイン機能のE2Eテスト
```

### 3.2 テストファイル命名規則

- テストファイル: `*.spec.ts`（例: `admin-signin.spec.ts`）
- Page Object: `*.page.ts`（例: `admin-signin.page.ts`）
- ヘルパー: `*-helpers.ts`（例: `auth-helpers.ts`）
- テストデータ: `test-data.ts` または `*-fixtures.ts`

### 3.3 Page Object Model（POM）の採用

Page Object Modelを採用し、テストコードの保守性と可読性を向上させます。

#### 3.3.1 Page Objectの構造

```typescript
// tests/e2e/pages/admin-signin.page.ts
import { Page, Locator } from '@playwright/test';

export class AdminSignInPage {
  readonly page: Page;
  readonly loginIdInput: Locator;
  readonly passwordInput: Locator;
  readonly rememberMeCheckbox: Locator;
  readonly submitButton: Locator;
  readonly errorAlert: Locator;
  readonly passkeyTab: Locator;
  readonly passwordTab: Locator;

  constructor(page: Page) {
    this.page = page;
    this.loginIdInput = page.getByLabel('ログインID');
    this.passwordInput = page.getByLabel('パスワード');
    this.rememberMeCheckbox = page.getByLabel('Remember me');
    this.submitButton = page.getByRole('button', { name: 'ログイン' });
    this.errorAlert = page.getByRole('alert');
    this.passkeyTab = page.getByRole('tab', { name: 'パスキー' });
    this.passwordTab = page.getByRole('tab', { name: 'ID/パスワード' });
  }

  async goto() {
    await this.page.goto('/admin/signin');
  }

  async fillLoginForm(loginId: string, password: string, rememberMe = false) {
    await this.loginIdInput.fill(loginId);
    await this.passwordInput.fill(password);
    if (rememberMe) {
      await this.rememberMeCheckbox.check();
    }
  }

  async submit() {
    await this.submitButton.click();
  }

  async switchToPasskeyTab() {
    await this.passkeyTab.click();
  }

  async switchToPasswordTab() {
    await this.passwordTab.click();
  }

  async getErrorMessage(): Promise<string | null> {
    return await this.errorAlert.textContent();
  }
}
```

#### 3.3.2 Page Objectの利点

1. **保守性**: UI要素の変更時に、Page Objectのみを修正すればよい
2. **可読性**: テストコードが簡潔で読みやすくなる
3. **再利用性**: 複数のテストで同じPage Objectを再利用できる

### 3.4 テストデータの管理

#### 3.4.1 テストデータの準備

**共通モジュールの利用**:
- 型定義は共通モジュールからインポート
- エラーメッセージの検証で共通モジュールを使用

```typescript
// tests/e2e/fixtures/test-data.ts
import type { Fan } from '@shared/types/domain/fan';

export const testUsers = {
  validAdmin: {
    loginId: 'admin_master',
    password: 'password123',
    name: '管理者',
    role: 'SUPER_ADMIN',
  },
  inactiveAdmin: {
    loginId: 'admin_inactive',
    password: 'password123',
  },
  nonExistentUser: {
    loginId: 'non_existent',
    password: 'password123',
  },
};

export const testFans: Record<string, Partial<Fan>> = {
  validFan: {
    id: 'fan-1',
    name: 'ファン1',
    email: 'fan1@example.com',
    tokenBalance: 100,
  },
  fanWithLowBalance: {
    id: 'fan-2',
    name: 'ファン2',
    email: 'fan2@example.com',
    tokenBalance: 5,
  },
};
```

#### 3.4.2 DB操作ヘルパー

```typescript
// tests/e2e/fixtures/db-helpers.ts
import { PrismaClient } from '@prisma/client';

export async function createTestUser(prisma: PrismaClient, userData: any) {
  return await prisma.operationsAdmin.create({
    data: userData,
  });
}

export async function cleanupTestUser(prisma: PrismaClient, loginId: string) {
  await prisma.operationsAdmin.deleteMany({
    where: { loginId },
  });
}
```

### 3.5 認証ヘルパー

```typescript
// tests/e2e/fixtures/auth-helpers.ts
import { Page } from '@playwright/test';
import { AdminSignInPage } from '../pages/admin-signin.page';

export async function loginAsAdmin(
  page: Page,
  loginId: string,
  password: string,
  rememberMe = false,
) {
  const signInPage = new AdminSignInPage(page);
  await signInPage.goto();
  await signInPage.fillLoginForm(loginId, password, rememberMe);
  await signInPage.submit();
  // ログイン成功後のページ遷移を待機
  await page.waitForURL('/admin/**');
}
```

## 4. テスト実行環境

### 4.1 必要な環境

1. **Docker Compose**: 以下のサービスを起動
   - PostgreSQL（データベース）
   - Backend（NestJS API）
   - Web（Next.js フロントエンド）

2. **Playwright**: ブラウザの自動操作

### 4.2 Playwright設定

```typescript
// tests/e2e/playwright.config.ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './specs',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
  ],
  webServer: [
    {
      command: 'docker-compose up -d',
      port: 3000,
      reuseExistingServer: !process.env.CI,
      timeout: 120 * 1000,
    },
  ],
});
```

### 4.3 テスト実行前のセットアップ

各テストスイートの実行前に、以下を実行：

1. **DBのクリーンアップ**: テストデータの削除
2. **テストデータの準備**: 必要なテストデータの作成
3. **サービスの起動確認**: フロントエンド・バックエンドが起動していることを確認

```typescript
// tests/e2e/specs/admin-signin.spec.ts
import { test, expect } from '@playwright/test';
import { PrismaClient } from '@prisma/client';
import { createTestUser, cleanupTestUser } from '../fixtures/db-helpers';
import { AdminSignInPage } from '../pages/admin-signin.page';
import { testUsers } from '../fixtures/test-data';

let prisma: PrismaClient;

test.beforeAll(async () => {
  prisma = new PrismaClient();
  // テストデータの準備
  await createTestUser(prisma, testUsers.validAdmin);
});

test.afterAll(async () => {
  // テストデータのクリーンアップ
  await cleanupTestUser(prisma, testUsers.validAdmin.loginId);
  await prisma.$disconnect();
});

test.beforeEach(async ({ page }) => {
  // 各テスト前にクッキーをクリア
  await page.context().clearCookies();
});
```

## 5. テストケース設計例

### 5.1 ログイン機能のE2Eテスト

```typescript
// tests/e2e/specs/admin-signin.spec.ts
import { test, expect } from '@playwright/test';
import { AdminSignInPage } from '../pages/admin-signin.page';
import { testUsers } from '../fixtures/test-data';

test.describe('運用管理者ログイン画面', () => {
  test('正しい認証情報でログイン成功', async ({ page }) => {
    const signInPage = new AdminSignInPage(page);
    await signInPage.goto();
    await signInPage.fillLoginForm(
      testUsers.validAdmin.loginId,
      testUsers.validAdmin.password,
    );
    await signInPage.submit();

    // ログイン成功後のページ遷移を確認
    await expect(page).toHaveURL(/\/admin/);
    // ダッシュボード画面の要素が表示されていることを確認
    await expect(page.getByText('ダッシュボード')).toBeVisible();
  });

  test('間違った認証情報でログイン失敗', async ({ page }) => {
    const signInPage = new AdminSignInPage(page);
    await signInPage.goto();
    await signInPage.fillLoginForm(
      testUsers.validAdmin.loginId,
      'wrong-password',
    );
    await signInPage.submit();

    // エラーメッセージが表示されることを確認（共通モジュールのエラーメッセージを使用）
    const errorMessage = await signInPage.getErrorMessage();
    const { getErrorMessage } = await import('@shared/messages/errors');
    expect(errorMessage).toContain(getErrorMessage('AUTH_INVALID_CREDENTIALS'));
    // ログイン画面に留まることを確認
    await expect(page).toHaveURL(/\/admin\/signin/);
  });

  test('Remember me が正しく動作する', async ({ page, context }) => {
    const signInPage = new AdminSignInPage(page);
    await signInPage.goto();
    await signInPage.fillLoginForm(
      testUsers.validAdmin.loginId,
      testUsers.validAdmin.password,
      true, // rememberMe = true
    );
    await signInPage.submit();

    // ログイン成功を確認
    await expect(page).toHaveURL(/\/admin/);

    // クッキーにRefresh Tokenが設定されていることを確認
    const cookies = await context.cookies();
    const refreshTokenCookie = cookies.find((c) => c.name === 'refreshToken');
    expect(refreshTokenCookie).toBeDefined();
    expect(refreshTokenCookie?.maxAge).toBeGreaterThan(0);
  });

  test('タブ切り替えが正しく動作する', async ({ page }) => {
    const signInPage = new AdminSignInPage(page);
    await signInPage.goto();

    // パスキータブに切り替え
    await signInPage.switchToPasskeyTab();
    await expect(signInPage.passkeyTab).toHaveAttribute('aria-selected', 'true');

    // ID/パスワードタブに切り替え
    await signInPage.switchToPasswordTab();
    await expect(signInPage.passwordTab).toHaveAttribute('aria-selected', 'true');
  });
});
```

### 5.2 画面遷移のテスト

```typescript
test('認証が必要なページに未認証でアクセスするとログイン画面にリダイレクト', async ({
  page,
}) => {
  // 認証が必要なページに直接アクセス
  await page.goto('/admin/dashboard');

  // ログイン画面にリダイレクトされることを確認
  await expect(page).toHaveURL(/\/admin\/signin/);
});

test('ログアウト後に認証が必要なページにアクセスできない', async ({
  page,
}) => {
  // ログイン
  await loginAsAdmin(page, testUsers.validAdmin.loginId, testUsers.validAdmin.password);

  // ログアウト
  await page.getByRole('button', { name: 'ログアウト' }).click();

  // 認証が必要なページにアクセス
  await page.goto('/admin/dashboard');

  // ログイン画面にリダイレクトされることを確認
  await expect(page).toHaveURL(/\/admin\/signin/);
});
```

## 6. ベストプラクティス

### 6.1 テストの独立性

- 各テストケースは独立して実行できるようにする
- テストケース間で状態を共有しない
- 各テストの前に必要なセットアップを行う

### 6.2 適切な待機処理

- Playwrightの自動待機機能を活用する（`waitFor`、`waitForURL`など）
- 固定の`sleep`は避け、要素の出現を待機する
- ネットワークリクエストの完了を待機する（`waitForResponse`）

### 6.3 アサーションの明確性

- アサーションは明確で、失敗時に原因が分かりやすくする
- 複数のアサーションを組み合わせて、より詳細な検証を行う

### 6.4 テストデータの管理

- テストデータは各テストで必要なものだけを作成する
- テスト後にテストデータをクリーンアップする
- テストデータの作成・削除はヘルパー関数で統一する

### 6.5 エラーハンドリング

- テスト失敗時のデバッグを容易にするため、スクリーンショットや動画を記録する
- エラーメッセージを明確にする

## 7. テスト実行

### 7.1 ローカルでの実行

```bash
# すべてのテストを実行
pnpm test:e2e

# 特定のテストファイルを実行
pnpm test:e2e admin-signin

# UIモードで実行（デバッグ用）
pnpm test:e2e:ui

# 特定のブラウザで実行
pnpm test:e2e --project=chromium
```

### 7.2 CI/CDでの実行

```yaml
# .github/workflows/e2e.yml の例
name: E2E Tests
on:
  pull_request:
    branches: [main]
  push:
    branches: [main]

jobs:
  e2e:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: pnpm/action-setup@v2
      - uses: actions/setup-node@v3
        with:
          node-version: 20
      - run: pnpm install
      - run: docker-compose up -d
      - run: pnpm test:e2e
      - uses: actions/upload-artifact@v3
        if: always()
        with:
          name: playwright-report
          path: playwright-report/
```

## 8. チェックリスト

E2Eテストを実装する際は、以下のチェックリストを確認してください：

### 8.1 実装前

- [ ] テスト対象の画面・機能を明確にしたか
- [ ] 正常系・異常系・エッジケースのテストケースを設計したか
- [ ] Page Object Modelの設計を決定したか
- [ ] テストデータの準備方法を決定したか
- [ ] **設計書を参照してテストケースを設計したか**（生成AI向け）
- [ ] **設計書からUI/UX要件、画面遷移、ユーザー操作フローを読み取ったか**（生成AI向け）
- [ ] **設計書に記載されているすべての要件をテストする計画を立てたか**（生成AI向け）

### 8.2 実装中

- [ ] Page Object Modelを採用しているか
- [ ] テストケースが独立しているか（他のテストに依存していないか）
- [ ] 適切な待機処理を実装しているか（固定のsleepを使っていないか）
- [ ] アサーションが明確で、失敗時に原因が分かりやすいか
- [ ] **期待結果を設計書から読み取って設定しているか**（実装コードに依存していないか）（生成AI向け）
- [ ] **設計書に記載されているUI/UX要件をテストしているか**（生成AI向け）
- [ ] **実際のユーザー操作をシミュレートしているか**（生成AI向け）
- [ ] **テストコメントに設計書の参照元を記載したか**（生成AI向け）
- [ ] **テストデータが設計書に基づいているか**（生成AI向け）
- [ ] **共通モジュールのエラーメッセージを使用しているか**
- [ ] **共通モジュールの型定義を使用しているか**

### 8.3 実装後

- [ ] すべてのテストが通過するか
- [ ] テストの実行時間が適切か（単一テスト: 10秒以内、単一ファイル: 1分以内）
- [ ] CI/CDで実行できるか
- [ ] テストコードが保守しやすいか（重複がないか、Page Objectを活用しているか）
- [ ] **設計書に記載されているすべての要件をテストしているか**（生成AI向け）
- [ ] **実装コードではなく設計書に基づいて期待結果を検証しているか**（生成AI向け）
- [ ] **実際のユーザー操作を正しくシミュレートしているか**（生成AI向け）

## 9. 参考資料

- [Playwright Documentation](https://playwright.dev/)
- [Playwright Best Practices](https://playwright.dev/docs/best-practices)
- [Page Object Model Pattern](https://playwright.dev/docs/pom)
- プロジェクト内のテスト戦略: `apps/backend/tests/README.md`
- Featureテストガイドライン: `Documents/backend/FEATURE_TEST_GUIDELINE.md`
- 設計書: `Documents/admin/adminSignIn/運用管理者ログイン画面_設計.md`
