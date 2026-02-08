# 参照：詳細規約とテンプレート

## プロジェクトの完全な API 規約

詳細なルール・コード例・テンプレートは、ワークスペースルートの次のファイルにあります。

- **`guidelines/API_Coding_Guidelines.md`**

記載内容の要点:

- プロジェクト概要・技術スタック（NestJS, PostgreSQL/Prisma, Polygon zkEVM）
- ディレクトリ構成と Bounded Context の例
- CQRS のコマンド／クエリの配置・命名・実装例
- DDD（エンティティ・値オブジェクト・集約・リポジトリ）の実装例
- Web3 連携（Polygon zkEVM、スマートコントラクト）
- Swagger の書き方（@ApiTags, @ApiOperation, @ApiProperty 等）
- ログ・コメントのルールとベストプラクティス
- 共通モジュール（@shared）の利用
- コード生成用テンプレート（CommandHandler, QueryHandler, Entity, DTO, Controller 等）
- テスト戦略と CI/CD フロー

実装やレビューで具体例やテンプレートが必要なときは、上記ファイルを開いて該当セクションを参照してください。

## NestJS 汎用ルールの詳細

各ルールの Bad/Good 例や説明は、次のスキルの `rules/` 配下にあります。

- **`.cursor/skills/nestjs-best-practices/rules/`**

例: `arch-avoid-circular-deps.md`, `security-validate-all-input.md`, `di-prefer-constructor-injection.md` など。
