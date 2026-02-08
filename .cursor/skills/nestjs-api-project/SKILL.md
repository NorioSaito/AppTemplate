---
name: nestjs-api-project
description: NestJS の汎用ベストプラクティスを前提に、オニオンアーキテクチャ・DDD・CQRS・Bounded Context に沿って API を実装する。NestJS のモジュール／Controller／Service の追加・レビュー・リファクタ時、または API 仕様（Swagger）・コマンド／クエリ分離・ディレクトリ構成について指示するときに参照する。
license: MIT
metadata:
  version: "1.0"
---

# NestJS API プロジェクト実装ガイド

このスキルは **NestJS の汎用ルール** を土台に、**このプロジェクトの開発思想**（オニオン、DDD、CQRS、Bounded Context）を組み合わせた API 実装ガイドです。新規実装・レビュー・リファクタ時に参照してください。

## いつ使うか

- NestJS でモジュール・Controller・Service・UseCase を追加・変更するとき
- ディレクトリ構成・レイヤー・依存方向を確認したいとき
- CQRS（Command/Query）や DDD（エンティティ・値オブジェクト・リポジトリ）の実装方針を確認したいとき
- API 仕様（Swagger）・ログ・エラーメッセージ・共通モジュールのルールを確認したいとき
- コードレビューでアーキテクチャとセキュリティをチェックするとき

---

## 前提：NestJS 汎用ルール（優先度順）

実装時は以下のカテゴリを守ってください。詳細は既存の `nestjs-best-practices` スキルまたはその `rules/` を参照してください。

| 優先度 | カテゴリ | 要点 |
|--------|----------|------|
| CRITICAL | アーキテクチャ | 循環依存禁止、機能単位モジュール、リポジトリパターン、単一責務 |
| CRITICAL | 依存性注入 | コンストラクタ注入、インターフェース＋トークン、スコープ理解 |
| HIGH | エラー処理 | Exception Filter、HTTP Exception、非同期エラーの扱い |
| HIGH | セキュリティ | JWT、入力検証（class-validator）、Guards、XSS 対策、レート制限 |
| HIGH | パフォーマンス | キャッシュ、DB 最適化、N+1 回避、必要に応じて遅延ロード |
| MEDIUM-HIGH | テスト | TestingModule、E2E（Supertest）、外部依存のモック |
| MEDIUM-HIGH | DB/ORM | トランザクション、マイグレーション |
| MEDIUM | API 設計 | DTO・シリアライズ、インターセプター、パイプ、バージョニング |

---

## このプロジェクトの開発思想

### アーキテクチャ

- **オニオンアーキテクチャ**: `application` → `domain` → `infrastructure` → `presentation` の依存方向。外周だけが Nest/HTTP に依存し、内側は Nest に依存しない。
- **DDD**: エンティティ・値オブジェクト・集約・ドメインサービス・リポジトリインターフェースをドメイン層に置く。永続化実装は infrastructure に配置。
- **CQRS**: 書き込みは Command/CommandHandler、読み取りは Query/QueryHandler で分離。コマンドは `application/commands/`、クエリは `application/queries/`。
- **Bounded Context**: モジュールは `modules/<context>/<feature>/` で分割（例: members, token-management, voting）。コンテキストごとに責務を閉じる。

### ディレクトリ構成（api の src）

```
src/api/src/
├── core/                    # 横断サービス（logging, persistence, jwt）
├── shared/                  # 共通 DTO・ValueObject・Pipes
├── modules/
│   └── [context]/           # Bounded Context
│       └── [feature]/
│           ├── [feature].module.ts
│           ├── application/   # commands/, queries/, dto/, use-cases
│           ├── domain/        # entities/, value-objects/, repositories/, services/
│           ├── infrastructure/
│           └── presentation/ # controllers, DTO
└── tests/                   # unit, feature, e2e
```

- **インポート**: `@core/*`, `@modules/*`, `@shared/*`, `@app/*` のエイリアスを使用。presentation から infrastructure への依存はモジュール境界内のみ。
- **命名**: UseCase → `<action>.use-case.ts`、DTO → `<entity>-<purpose>.dto.ts`、Repository トークン → `Symbol(...)`。

### CQRS の扱い

- **Command**: 副作用のみ。配置は `application/commands/`、ファイル名は `<action>.command.ts`。トランザクションとドメインイベントはハンドラー内で実施。
- **Query**: 読み取り専用。配置は `application/queries/`、ファイル名は `<action>.query.ts`。戻りは DTO（ドメインエンティティをそのまま返さない）。

### API 仕様（Swagger）

- **Single Source of Truth**: すべてのエンドポイントで `@nestjs/swagger` のデコレータで仕様を定義する。OpenAPI から型を生成し web/mobile と共有。
- 各エンドポイントに `@ApiTags`（機能別）、`@ApiOperation`（日本語の summary/description）、`@ApiBody` / `@ApiQuery` / `@ApiHeader`、正常・エラー系の `@Api*Response` を付与。DTO のプロパティには `@ApiProperty` で説明・example を記載。

### ログ・エラー・共通モジュール

- **ログ**: `console.log` は使わない。`@core/logger` のロガーを使い、ERROR/WARN/LOG/DEBUG を用途に応じて使い分ける。機密情報は含めない。
- **エラー**: メッセージは `@shared/` の `getErrorMessage` 等で一元管理。NestJS の HTTP Exception を投げる。
- **共通**: エラーメッセージ・バリデーション・型・定数は `@shared/` を優先して利用する。

### Lint とテスト

- **Lint**: `pnpm lint`（Biome）を必ず通過させる。修正は `pnpm lint:fix`。
- **テスト**: Unit（`*.spec.ts`）、Feature（`*.feature-spec.ts`）、E2E（`*.e2e-spec.ts`）。実装追加後は `pnpm lint && pnpm test:unit` を実行する。

---

## 実装フロー（チェックリスト）

1. 対象モジュールを確認し、必要なら `modules/<context>/<feature>` を追加する。
2. CQRS を考慮し、**DTO → Command/Query Handler → Repository インターフェース → Infra 実装 → Module → Controller** の順で追加する。
3. 依存サービスが `core/` に無い場合は抽象化して配置する。
4. ドメインロジックはエンティティ・値オブジェクト・ドメインサービスに実装する。
5. ログ（開始・完了・エラー）と Swagger デコレータを追加する。
6. テスト（Unit/Feature/E2E）を追加し、`pnpm lint && pnpm test:unit` を実行する。

---

## 参照ドキュメント

- **詳細規約・テンプレート・参照先一覧**: [references/REFERENCE.md](references/REFERENCE.md) を参照。プロジェクトの完全な API 規約（`guidelines/API_Coding_Guidelines.md`）と NestJS 汎用ルール（`nestjs-best-practices/rules/`）への案内を記載。

このスキルを有効にしたうえで、上記ガイドラインに沿って実装・レビューを行うと、NestJS の汎用ベストプラクティスとこのプロジェクトの開発思想の両方を満たせます。
