import { format } from 'winston';
import { getLoggingContext } from '../logging.context';
import { filterSensitiveData } from '../utils/sensitive-data.filter';

/**
 * アプリケーションログフォーマッター
 * ログエントリをJSON形式に変換し、機密情報をフィルタリングする
 *
 * ログエントリの構造:
 * - timestamp: ISO 8601形式（JST）
 * - sessionId: セッションID
 * - eventId: イベントID
 * - level: ログレベル
 * - userId: ユーザーID
 * - ip: クライアントIPアドレス
 * - request: リクエスト情報（メソッド、パスなど）
 * - message: ログメッセージ
 * - context: 追加のコンテキスト情報（機密情報はフィルタリングされる）
 * - error: エラー情報（ERRORレベルのみ）
 */
export const appLogFormatter = format.printf((info: Record<string, unknown>) => {
	const context = getLoggingContext();
	// infoから message, level, error, request, context を除外し、残りを context として扱う
	const { message, level, request, context: contextFromInfo, ...rest } = info;

	// リクエスト情報とコンテキスト情報を機密情報フィルタリング
	const filteredRequest = request
		? (filterSensitiveData(request) as Record<string, unknown>)
		: {};
	const filteredContext = filterSensitiveData(
		(contextFromInfo as Record<string, unknown>) || rest || {}
	) as Record<string, unknown>;

	const logEntry: Record<string, unknown> = {
		timestamp: new Date().toISOString().replace('Z', '+09:00'),
		sessionId: context.sessionId ?? 'unknown',
		eventId: context.eventId ?? 'unknown',
		level: level,
		userId: context.userId ?? 'anonymous',
		ip: context.ip ?? 'unknown',
		request: filteredRequest,
		message: message,
		context: filteredContext,
	};

	if (info.error && typeof info.error === 'object') {
		const error = info.error as Error;
		// エラーメッセージとスタックトレースも機密情報フィルタリング
		const filteredError = filterSensitiveData({
			type: error.name ?? 'Error',
			message: error.message,
			stack: error.stack,
		}) as Record<string, unknown>;
		logEntry.error = filteredError;
	}

	return JSON.stringify(logEntry);
}) as ReturnType<typeof format.printf>;
