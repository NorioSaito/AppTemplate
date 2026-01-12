import { Test, TestingModule } from '@nestjs/testing';
import { AppLoggerService } from './logger.service';

/**
 * アプリケーションロガーサービスのテスト
 * 設計書: design.md - カスタムロガーサービスの仕様に基づいて検証
 */
describe('AppLoggerService', () => {
	let service: AppLoggerService;

	beforeEach(async () => {
		const module: TestingModule = await Test.createTestingModule({
			providers: [AppLoggerService],
		}).compile();

		service = module.get<AppLoggerService>(AppLoggerService);
	});

	it('should be defined', () => {
		expect(service).toBeDefined();
	});

	/**
	 * 設計書: LOGレベルは通常の情報ログ（デフォルトレベル）
	 */
	describe('log', () => {
		it('should log info message according to design spec', () => {
			// biome-ignore lint/complexity/useLiteralKeys: loggerはprivateプロパティのため、テストでは文字列アクセスが必要
			const spy = jest.spyOn(service['logger'], 'info');
			service.log('Test message', { test: 'context' });
			// 設計書: LOGレベルはINFOレベルで出力される
			expect(spy).toHaveBeenCalledWith('Test message', { test: 'context' });
		});
	});

	/**
	 * 設計書: ERRORレベルはエラーが発生し、処理が継続できない状態
	 * 設計書: エラー情報には type, message, stack が含まれる
	 */
	describe('error', () => {
		it('should log error message with trace according to design spec', () => {
			// biome-ignore lint/complexity/useLiteralKeys: loggerはprivateプロパティのため、テストでは文字列アクセスが必要
			const spy = jest.spyOn(service['logger'], 'error');
			service.error('Error message', 'Error trace', { test: 'context' });
			// 設計書: ERRORレベルでエラー情報を含めて出力
			expect(spy).toHaveBeenCalledWith('Error message', {
				test: 'context',
				error: expect.any(Error), // 設計書: error オブジェクト
			});
		});

		it('should log error message without trace according to design spec', () => {
			// biome-ignore lint/complexity/useLiteralKeys: loggerはprivateプロパティのため、テストでは文字列アクセスが必要
			const spy = jest.spyOn(service['logger'], 'error');
			service.error('Error message', undefined, { test: 'context' });
			// 設計書: スタックトレースがない場合もエラーログを出力
			expect(spy).toHaveBeenCalledWith('Error message', {
				test: 'context',
				error: undefined,
			});
		});
	});

	/**
	 * 設計書: WARNレベルは警告。処理は継続できるが、注意が必要な状態
	 */
	describe('warn', () => {
		it('should log warn message according to design spec', () => {
			// biome-ignore lint/complexity/useLiteralKeys: loggerはprivateプロパティのため、テストでは文字列アクセスが必要
			const spy = jest.spyOn(service['logger'], 'warn');
			service.warn('Warning message', { test: 'context' });
			// 設計書: WARNレベルで警告を出力
			expect(spy).toHaveBeenCalledWith('Warning message', { test: 'context' });
		});
	});

	/**
	 * 設計書: DEBUGレベルはデバッグ情報（開発環境のみ）
	 * 設計書: 本番環境ではDEBUGレベルのログは出力しない
	 */
	describe('debug', () => {
		it('should log debug message in development according to design spec', () => {
			const originalEnv = process.env.NODE_ENV;
			process.env.NODE_ENV = 'development';
			const serviceDev = new AppLoggerService();
			// biome-ignore lint/complexity/useLiteralKeys: loggerはprivateプロパティのため、テストでは文字列アクセスが必要
			const spy = jest.spyOn(serviceDev['logger'], 'debug');
			serviceDev.debug('Debug message', { test: 'context' });
			// 設計書: 開発環境ではDEBUGレベルを出力
			expect(spy).toHaveBeenCalledWith('Debug message', { test: 'context' });
			process.env.NODE_ENV = originalEnv;
		});

		it('should not log debug message in production according to design spec', () => {
			const originalEnv = process.env.NODE_ENV;
			process.env.NODE_ENV = 'production';
			const serviceProd = new AppLoggerService();
			// biome-ignore lint/complexity/useLiteralKeys: loggerはprivateプロパティのため、テストでは文字列アクセスが必要
			const spy = jest.spyOn(serviceProd['logger'], 'debug');
			serviceProd.debug('Debug message', { test: 'context' });
			// 設計書: 本番環境ではDEBUGレベルのログは出力しない
			expect(spy).not.toHaveBeenCalled();
			process.env.NODE_ENV = originalEnv;
		});
	});

	/**
	 * 設計書: 環境別設定
	 * - 開発環境: DEBUGレベル以上
	 * - 本番環境: INFOレベル以上（DEBUGは除外）
	 */
	describe('environment-specific configuration', () => {
		it('should use DEBUG level in development according to design spec', () => {
			const originalEnv = process.env.NODE_ENV;
			process.env.NODE_ENV = 'development';
			const serviceDev = new AppLoggerService();
			// 設計書: 開発環境ではDEBUGレベル以上を出力
			// biome-ignore lint/complexity/useLiteralKeys: loggerはprivateプロパティのため、テストでは文字列アクセスが必要
			expect(serviceDev['logger'].level).toBe('debug');
			process.env.NODE_ENV = originalEnv;
		});

		it('should use INFO level in production according to design spec', () => {
			const originalEnv = process.env.NODE_ENV;
			process.env.NODE_ENV = 'production';
			const serviceProd = new AppLoggerService();
			// 設計書: 本番環境ではINFOレベル以上を出力（DEBUGは除外）
			// biome-ignore lint/complexity/useLiteralKeys: loggerはprivateプロパティのため、テストでは文字列アクセスが必要
			expect(serviceProd['logger'].level).toBe('info');
			process.env.NODE_ENV = originalEnv;
		});
	});
});
