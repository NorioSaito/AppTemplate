# UnitTest 詳細参照

## 完全なガイドライン

ワークスペースルートの **`guidelines/UnitTest_Guidelines.md`** に以下が記載されています。

- UnitTest の目的と Feature/E2E との違い
- Application 層・Domain 層のテスト観点（CommandHandler, QueryHandler, Entity, ValueObject, DomainService, ドメイン例外）
- テスト構造・命名規則（`*.spec.ts`、配置）
- モック化（Repository, DomainService, Logger, EventPublisher, 時刻）のコード例
- 生成AI向けの注意点（設計書参照、期待結果の根拠、バグ隠蔽の禁止、共通モジュール利用）
- テストデータの準備（共通モジュールの型・エラーメッセージ）
- UseCase / Entity / ValueObject / DomainService の実装パターン（コード例）
- CI/CD（実行時間目標、並列実行、分離、package.json / GitHub Actions 例）
- カバレッジ目標・優先順位・テストヘルパー・フィクスチャ
- 実装前・実装中・実装後のチェックリスト
- 参考リンク（Jest, NestJS Testing, 他ガイドライン）

## クイック参照

| 項目 | 内容 |
|------|------|
| ファイル名 | `*.spec.ts`（対象と同ディレクトリ） |
| モック | Repository / Logger / EventPublisher は `jest.Mocked<IFoo>`、`jest.fn()` |
| 設計書 | テストまたは describe に「設計書: パス」「要件: 〜」をコメントで記載 |
| 期待結果 | 設計書の仕様から決める。実装の戻り値に合わせない |
| エラー検証 | `getErrorMessage('ERROR_CODE')`（`@shared/messages/errors`） |
| 実行 | `pnpm test:unit`。目標: 1 ケース 100ms、1 ファイル 1 秒、全体 1 分 |

詳細は必ず `guidelines/UnitTest_Guidelines.md` を参照してください。
