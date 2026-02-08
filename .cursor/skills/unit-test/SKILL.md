---
name: unit-test
description: Application 層（UseCase）と Domain 層（Entity, ValueObject, DomainService）の単体テストを、設計書に基づいて実装するガイド。*.spec.ts の追加・修正、CommandHandler/QueryHandler/Entity/ValueObject のテスト、設計書からの期待結果設定、モック化、共通モジュール（@shared）の利用時に参照する。
license: MIT
metadata:
  version: "1.0"
---

# UnitTest 実装ガイド

Application 層・Domain 層のビジネスロジックを単体で検証する UnitTest の実装方針です。**設計書を根拠に期待結果を決め、バグを隠さないアサーション**を心がけてください。

## いつ使うか

- UseCase / CommandHandler / QueryHandler / Entity / ValueObject / DomainService の **UnitTest（*.spec.ts）を書く・直す**とき
- **設計書からテストケースや期待結果を決めたい**とき
- **モックの書き方**（Repository, Logger, EventPublisher）を確認したいとき
- **共通モジュール**（エラーメッセージ・型）をテストで使うとき

---

## ⚠️ 生成AI向け：必ず守ること

1. **設計書を必ず参照する**
   - ビジネスルール・ドメインルール・機能要件は設計書から読み取る。テスト設計の根拠となる設計書をコメントで明記する。

2. **期待結果は設計書から決める**
   - 実装コードを見て期待結果を設定しない。設計書の仕様に基づいてアサーションを書く。

3. **バグを隠さないテストにする**
   - `expect.anything()` / `expect.any()` の多用禁止。引数・戻り値は設計書に合わせて**正確に**検証する。

4. **設計書の要件を漏れなくテストする**
   - 記載されているビジネスルール・ドメインルールはすべてテストする。ドメイン例外とメッセージも検証する。

5. **共通モジュールを使う**
   - エラーメッセージの検証: `getErrorMessage(code)`（`@shared/messages/errors`）
   - 型・テストデータ: `@shared/types/`。詳細は `Shared_Module_Guidelines.md` 参照。

---

## テストの対象と観点

| 対象 | 検証する内容 |
|------|----------------|
| **CommandHandler** | コマンド処理、Repository の呼び出し（引数）、ドメインイベント発行、ビジネスルール違反時の例外、ログ |
| **QueryHandler** | クエリ処理、Repository の呼び出し、返却データ、リソース不存在時の例外 |
| **Entity** | 作成・状態変更時のビジネスルール、ルール違反時の例外 |
| **ValueObject** | 不変性、等価性、不正値での作成不可 |
| **DomainService** | ビジネスロジック、複数 Entity をまたぐルール |

依存（Repository, Logger, EventPublisher, 外部サービス）は**すべてモック化**する。DB・外部 API は使わない。

---

## テスト構造と命名

- **ファイル名**: 対象と同じディレクトリに `*.spec.ts`（例: `mint-token.use-case.spec.ts`）
- **配置**: 対象ファイルの隣（use-cases/, commands/, queries/, entities/, value-objects/, services/ の各配下）

```
application/use-cases/
  mint-token.use-case.ts
  mint-token.use-case.spec.ts
domain/entities/
  token.entity.ts
  token.entity.spec.ts
```

---

## モック化の要点

- **Repository**: `jest.Mocked<IXXXRepository>` でインターフェースの全メソッドを `jest.fn()` でモック。
- **Logger / EventPublisher**: 同様にモック。`beforeEach` で生成、`afterEach` で `jest.clearAllMocks()`。
- **時刻**: 必要なら `jest.useFakeTimers()` / `jest.setSystemTime()` を `beforeEach`、`afterEach` で `useRealTimers()` に戻す。
- テストケース間で**状態を共有しない**。各テストで必要なデータだけを用意する。

---

## 設計書の参照の書き方

テストケースまたは `describe` に、根拠となる設計書をコメントで書く。

```typescript
/**
 * 設計書: Documents/token/token-minting/トークン発行_詳細設計.md
 * 要件: ライブ参加で10トークン、グッズ購入で5トークン
 */
it('ライブ参加で10トークンが発行される', async () => {
  const command = createMintTokenCommand({ activityType: 'live-attendance' });
  await useCase.execute(command);

  expect(mockTokenRepository.mint).toHaveBeenCalledWith(
    command.fanId,
    10, // 設計書の要件
    'live-attendance',
  );
});
```

期待値（ここでは `10`）は**設計書の仕様**から決める。実装の戻り値や定数に合わせて「テストを通す」だけにしない。

---

## エラーメッセージの検証

共通モジュールのメッセージを使い、実装とテストの両方で一貫させる。

```typescript
import { getErrorMessage } from '@shared/messages/errors';

await expect(useCase.execute(command)).rejects.toThrow(
  getErrorMessage('TOKEN_INSUFFICIENT_BALANCE')
);
```

---

## 実装フロー（チェックリスト）

**実装前**
- [ ] 対象（UseCase / Entity / ValueObject / DomainService）を特定したか
- [ ] 設計書を参照し、ビジネスルール・ドメインルール・機能要件を洗い出したか
- [ ] 正常系・異常系・エッジケースのテストケースを設計したか
- [ ] モックする依存をリストアップしたか

**実装中**
- [ ] 期待結果を設計書から読み取り、実装コードに合わせた「通すだけ」のアサーションにしていないか
- [ ] 設計書の要件を網羅しているか（ビジネスルール・ドメインルールをすべてテスト）
- [ ] `expect.anything()` 等で緩くしていないか（引数・戻り値を具体的に検証）
- [ ] 各テストに設計書の参照をコメントで記載したか
- [ ] エラーメッセージは `getErrorMessage()`、型は `@shared/types/` を使用したか

**実装後**
- [ ] 全テストが通り、単体 100ms・ファイル 1 秒以内を目安に遅くないか
- [ ] テスト間で状態を共有しておらず、並列実行しても問題ないか

---

## CI と実行

- **コマンド**: `pnpm test:unit`（Jest）。CI では `pnpm test:unit:ci`（`--ci --coverage`）を想定。
- **目標**: 単一ケース 100ms 以内、単一ファイル 1 秒以内、全体 1 分以内。
- テストは**独立**させる。`beforeEach` でモックをリセットし、共有変数に頼らない。

---

## 参照

- **詳細な観点・パターン・コード例・チェックリスト**: [references/REFERENCE.md](references/REFERENCE.md) またはワークスペースの `guidelines/UnitTest_Guidelines.md` を参照。
- 共通モジュール: `guidelines/Shared_Module_Guidelines.md`
- Feature / E2E: `guidelines/FeatureTest_Guidelines.md`, `guidelines/E2ETest_Guidelines.md`
