import { Global, Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { LoggingInterceptor } from './interceptors/logging.interceptor';
import { AppLoggerService } from './logger.service';

/**
 * ロガーモジュール
 * アプリケーション全体で使用するロガーサービスとロギングインターセプターを提供する
 *
 * 機能:
 * - グローバルモジュールとして登録され、すべてのモジュールで使用可能
 * - ロギングインターセプターをグローバルに適用し、すべてのHTTPリクエストを自動的にログに記録
 */
@Global()
@Module({
	providers: [
		AppLoggerService,
		{
			provide: APP_INTERCEPTOR,
			useClass: LoggingInterceptor,
		},
	],
	exports: [AppLoggerService],
})
export class LoggerModule {}
