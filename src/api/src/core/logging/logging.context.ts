import { AsyncLocalStorage } from 'node:async_hooks';

/**
 * ロギングコンテキスト
 * セッションID、イベントID、ユーザーID、IPアドレスなどのログに必要な情報を保持する
 */
export interface LoggingContext {
	/** セッションID（16文字のUUID短縮版） */
	sessionId?: string;
	/** イベントID（UUID v4） */
	eventId?: string;
	/** ユーザーID（未認証の場合は 'anonymous'） */
	userId?: string;
	/** クライアントIPアドレス */
	ip?: string;
}

/**
 * AsyncLocalStorageを使用したロギングコンテキスト
 * 非同期処理内でもコンテキストを保持・伝播するために使用
 */
export const loggingContext = new AsyncLocalStorage<LoggingContext>();

/**
 * 現在のロギングコンテキストを取得する
 * @returns ロギングコンテキスト（コンテキストが存在しない場合は空オブジェクト）
 */
export function getLoggingContext(): LoggingContext {
	return loggingContext.getStore() ?? {};
}

/**
 * ロギングコンテキストを設定する
 * 注意: この関数は既存のコンテキストを上書きするため、通常は使用しない
 * 通常は `loggingContext.run()` を使用してコンテキストを設定する
 *
 * @param context - 設定するロギングコンテキスト
 */
export function setLoggingContext(context: LoggingContext): void {
	const current = getLoggingContext();
	loggingContext.enterWith({ ...current, ...context });
}
