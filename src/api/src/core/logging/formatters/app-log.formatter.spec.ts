import { loggingContext } from '../logging.context';
import { appLogFormatter } from './app-log.formatter';

/**
 * アプリケーションログフォーマッターのテスト
 * 設計書: design.md - ログフォーマットの仕様に基づいて検証
 */
describe('appLogFormatter', () => {
	beforeEach(() => {
		// コンテキストをクリア
		loggingContext.enterWith({});
	});

	/**
	 * 設計書: 各ログエントリには timestamp, sessionId, eventId, level, userId, ip, request, message, context フィールドが含まれる
	 * 設計書: timestamp は ISO 8601形式（JST、+09:00）
	 */
	it('should format log entry with context according to design spec', () => {
		const testContext = {
			sessionId: 'test-session-id',
			eventId: 'test-event-id',
			userId: 'test-user',
			ip: '192.168.1.1',
		};

		loggingContext.run(testContext, () => {
			const info = {
				level: 'info',
				message: 'Test message',
				request: { method: 'GET', path: '/test' },
			};

			// WinstonのフォーマッターはFormatオブジェクトで、transformメソッドを持つ
			// transformメソッドはTransformableInfoを返し、Symbol.for('message')に文字列が格納される
			const formatter = appLogFormatter as unknown as {
				transform: (info: unknown, opts?: unknown) => unknown;
			};
			const result = formatter.transform(info, {});
			// transformの戻り値から文字列を取得（設計書: JSON形式）
			const messageSymbol = Symbol.for('message');
			const logString = (result as { [key: symbol]: string })[messageSymbol];
			if (!logString || typeof logString !== 'string') {
				throw new Error(
					`Expected string in Symbol.for('message') but got ${typeof logString}`
				);
			}
			const logEntry = JSON.parse(logString);

			// 設計書に基づいた検証（実装の詳細ではなく、設計書の要件を検証）
			expect(logEntry).toMatchObject({
				sessionId: 'test-session-id', // 設計書: セッションID
				eventId: 'test-event-id', // 設計書: イベントID
				level: 'info', // 設計書: ログレベル
				userId: 'test-user', // 設計書: ユーザーID
				ip: '192.168.1.1', // 設計書: IPアドレス
				message: 'Test message', // 設計書: メッセージ
				request: { method: 'GET', path: '/test' }, // 設計書: リクエスト情報
			});

			// 設計書: timestamp は ISO 8601形式（JST、+09:00）
			expect(logEntry.timestamp).toMatch(
				/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}\+09:00$/
			);
			expect(logEntry.timestamp).toContain('+09:00');

			// context フィールドが存在することを確認
			expect(logEntry).toHaveProperty('context');
		});
	});

	/**
	 * 設計書: エラー情報（ERRORレベルのみ）には type, message, stack が含まれる
	 */
	it('should format log entry with error according to design spec', () => {
		const testContext = {
			sessionId: 'test-session-id',
			eventId: 'test-event-id',
			userId: 'test-user',
			ip: '192.168.1.1',
		};

		loggingContext.run(testContext, () => {
			const error = new Error('Test error');
			error.stack = 'Error stack trace';
			const info = {
				level: 'error',
				message: 'Error message',
				error,
			};

			// WinstonのフォーマッターはFormatオブジェクトで、transformメソッドを持つ
			// transformメソッドはTransformableInfoを返し、Symbol.for('message')に文字列が格納される
			const formatter = appLogFormatter as unknown as {
				transform: (info: unknown, opts?: unknown) => unknown;
			};
			const result = formatter.transform(info, {});
			// transformの戻り値から文字列を取得（設計書: JSON形式）
			const messageSymbol = Symbol.for('message');
			const logString = (result as { [key: symbol]: string })[messageSymbol];
			if (!logString || typeof logString !== 'string') {
				throw new Error(
					`Expected string in Symbol.for('message') but got ${typeof logString}`
				);
			}
			const logEntry = JSON.parse(logString);

			// 設計書: エラー情報には type, message, stack が含まれる
			expect(logEntry).toMatchObject({
				level: 'error',
				message: 'Error message',
				error: {
					type: 'Error', // 設計書: error.type
					message: 'Test error', // 設計書: error.message
					stack: 'Error stack trace', // 設計書: error.stack
				},
			});
		});
	});

	/**
	 * 設計書: セッションID、イベントID、ユーザーID、IPアドレスのデフォルト値
	 * - sessionId: 'unknown'（コンテキストがない場合）
	 * - eventId: 'unknown'（コンテキストがない場合）
	 * - userId: 'anonymous'（未認証の場合）
	 * - ip: 'unknown'（取得できない場合）
	 */
	it('should use default values when context is missing according to design spec', () => {
		loggingContext.run({}, () => {
			const info = {
				level: 'info',
				message: 'Test message',
			};

			// WinstonのフォーマッターはFormatオブジェクトで、transformメソッドを持つ
			// transformメソッドはTransformableInfoを返し、Symbol.for('message')に文字列が格納される
			const formatter = appLogFormatter as unknown as {
				transform: (info: unknown, opts?: unknown) => unknown;
			};
			const result = formatter.transform(info, {});
			// transformの戻り値から文字列を取得（設計書: JSON形式）
			const messageSymbol = Symbol.for('message');
			const logString = (result as { [key: symbol]: string })[messageSymbol];
			if (!logString || typeof logString !== 'string') {
				throw new Error(
					`Expected string in Symbol.for('message') but got ${typeof logString}`
				);
			}
			const logEntry = JSON.parse(logString);

			// 設計書に基づいたデフォルト値の検証
			expect(logEntry).toMatchObject({
				sessionId: 'unknown', // 設計書: デフォルト値
				eventId: 'unknown', // 設計書: デフォルト値
				userId: 'anonymous', // 設計書: 未認証ユーザー
				ip: 'unknown', // 設計書: 取得できない場合
				level: 'info',
				message: 'Test message',
			});
		});
	});

	/**
	 * 設計書: 機密情報（パスワード、認証トークン、APIキー、秘密鍵、ニーモニックなど）はログに出力しない
	 */
	it('should filter sensitive data from context according to design spec', () => {
		const testContext = {
			sessionId: 'test-session-id',
			eventId: 'test-event-id',
			userId: 'test-user',
			ip: '192.168.1.1',
		};

		loggingContext.run(testContext, () => {
			const info = {
				level: 'info',
				message: 'Test message',
				context: {
					password: 'secret123', // 設計書: パスワードは出力しない
					apiKey: 'key123', // 設計書: APIキーは出力しない
					accessToken: 'Bearer token123', // 設計書: 認証トークン（一部マスク可）
					normalField: 'value', // 通常のフィールドは出力される
				},
			};

			// WinstonのフォーマッターはFormatオブジェクトで、transformメソッドを持つ
			// transformメソッドはTransformableInfoを返し、Symbol.for('message')に文字列が格納される
			const formatter = appLogFormatter as unknown as {
				transform: (info: unknown, opts?: unknown) => unknown;
			};
			const result = formatter.transform(info, {});
			// transformの戻り値から文字列を取得（設計書: JSON形式）
			const messageSymbol = Symbol.for('message');
			const logString = (result as { [key: symbol]: string })[messageSymbol];
			if (!logString || typeof logString !== 'string') {
				throw new Error(
					`Expected string in Symbol.for('message') but got ${typeof logString}`
				);
			}
			const logEntry = JSON.parse(logString);

			// 設計書: 機密情報はログに出力しない（フィルタリングされる）
			expect(logEntry.context.password).toBe('[FILTERED]');
			expect(logEntry.context.apiKey).toBe('[FILTERED]');
			// 設計書: 認証トークンは一部マスク可（先頭4文字を表示）
			// 'Bearer token123' は15文字なので、'Bear' + '*' * 11 = 'Bear***********'
			expect(logEntry.context.accessToken).toBe('Bear***********');
			// 通常のフィールドは出力される
			expect(logEntry.context.normalField).toBe('value');
		});
	});

	/**
	 * 設計書: リクエスト情報も機密情報フィルタリングされる
	 */
	it('should filter sensitive data from request according to design spec', () => {
		const testContext = {
			sessionId: 'test-session-id',
			eventId: 'test-event-id',
			userId: 'test-user',
			ip: '192.168.1.1',
		};

		loggingContext.run(testContext, () => {
			const info = {
				level: 'info',
				message: 'Test message',
				request: {
					method: 'POST',
					path: '/api/auth/login',
					body: {
						email: 'user@example.com',
						password: 'secret123', // 設計書: パスワードは出力しない
					},
				},
			};

			// WinstonのフォーマッターはFormatオブジェクトで、transformメソッドを持つ
			// transformメソッドはTransformableInfoを返し、Symbol.for('message')に文字列が格納される
			const formatter = appLogFormatter as unknown as {
				transform: (info: unknown, opts?: unknown) => unknown;
			};
			const result = formatter.transform(info, {});
			// transformの戻り値から文字列を取得（設計書: JSON形式）
			const messageSymbol = Symbol.for('message');
			const logString = (result as { [key: symbol]: string })[messageSymbol];
			if (!logString || typeof logString !== 'string') {
				throw new Error(
					`Expected string in Symbol.for('message') but got ${typeof logString}`
				);
			}
			const logEntry = JSON.parse(logString);

			// 設計書: リクエスト情報も機密情報フィルタリングされる
			expect(logEntry.request.body.password).toBe('[FILTERED]');
			expect(logEntry.request.body.email).toBe('user@example.com');
		});
	});
});
