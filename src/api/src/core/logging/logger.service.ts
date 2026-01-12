import { Injectable, LoggerService as NestLoggerService } from '@nestjs/common';
import { Logger, createLogger, format, transports } from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';
import { appLogFormatter } from './formatters/app-log.formatter';

/**
 * アプリケーションロガーサービス
 * NestJSの標準LoggerServiceを実装し、構造化ログを出力する
 *
 * 機能:
 * - 環境別設定（開発/本番）
 * - JSON形式の構造化ログ出力（本番環境）
 * - 日次ログファイル分割
 * - セッションIDとイベントIDの自動伝播（AsyncLocalStorage経由）
 */
@Injectable()
export class AppLoggerService implements NestLoggerService {
	private readonly logger: Logger;
	private readonly isDevelopment = process.env.NODE_ENV !== 'production';

	constructor() {
		if (this.isDevelopment) {
			// 開発環境: コンソール出力とファイル出力の両方
			// - コンソール: 人間が読みやすい形式（カラー出力）
			// - ファイル: JSON形式（テスト用、本番環境と同じ形式で確認可能）
			this.logger = createLogger({
				level: 'debug', // 開発環境ではDEBUGレベル以上を出力
				transports: [
					new transports.Console({
						format: format.combine(
							format.colorize(),
							format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
							format.printf(
								(info) =>
									`${info.timestamp} [${info.level}] ${info.message} ${
										info.context ? JSON.stringify(info.context) : ''
									}`
							)
						),
					}),
					new DailyRotateFile({
						filename: 'logs/app-%DATE%.log',
						datePattern: 'YYYY-MM-DD',
						zippedArchive: true,
						maxSize: '20m',
						maxFiles: '14d',
						format: format.combine(appLogFormatter),
					}),
				],
			});
		} else {
			// 本番環境: ファイル出力のみ（JSON形式）
			// - ログレベル: INFO以上（DEBUGは除外）
			// - フォーマット: JSON Lines形式（1行1ログエントリ）
			// - ローテーション: 日次、最大14日分保持、20MBで圧縮
			this.logger = createLogger({
				level: 'info', // 本番環境ではINFOレベル以上を出力
				transports: [
					new DailyRotateFile({
						filename: 'logs/app-%DATE%.log',
						datePattern: 'YYYY-MM-DD',
						zippedArchive: true,
						maxSize: '20m',
						maxFiles: '14d',
						format: format.combine(appLogFormatter),
					}),
				],
			});
		}
	}

	/**
	 * 情報ログを出力する
	 * @param message - ログメッセージ
	 * @param context - 追加のコンテキスト情報（機密情報は自動的にフィルタリングされる）
	 */
	log(message: string, context?: Record<string, unknown>): void {
		this.logger.info(message, context);
	}

	/**
	 * エラーログを出力する
	 * @param message - エラーメッセージ
	 * @param trace - スタックトレース（オプション）
	 * @param context - 追加のコンテキスト情報（機密情報は自動的にフィルタリングされる）
	 */
	error(message: string, trace?: string, context?: Record<string, unknown>): void {
		this.logger.error(message, {
			...(context || {}),
			error: trace ? new Error(trace) : undefined,
		});
	}

	/**
	 * 警告ログを出力する
	 * @param message - 警告メッセージ
	 * @param context - 追加のコンテキスト情報（機密情報は自動的にフィルタリングされる）
	 */
	warn(message: string, context?: Record<string, unknown>): void {
		this.logger.warn(message, context);
	}

	/**
	 * デバッグログを出力する（開発環境のみ）
	 * @param message - デバッグメッセージ
	 * @param context - 追加のコンテキスト情報（機密情報は自動的にフィルタリングされる）
	 */
	debug(message: string, context?: Record<string, unknown>): void {
		if (this.isDevelopment) {
			this.logger.debug(message, context);
		}
	}

	/**
	 * 詳細ログを出力する（開発環境のみ）
	 * @param message - 詳細メッセージ
	 * @param context - 追加のコンテキスト情報（機密情報は自動的にフィルタリングされる）
	 */
	verbose(message: string, context?: Record<string, unknown>): void {
		if (this.isDevelopment) {
			this.logger.verbose(message, { context });
		}
	}
}
