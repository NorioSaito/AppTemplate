import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Request } from 'express';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { v4 as uuidv4 } from 'uuid';
import { AppLoggerService } from '../logger.service';
import { loggingContext } from '../logging.context';
import { getClientIpAddress } from '../utils/ip-address.util';

/**
 * リクエストロギングインターセプター
 * HTTPリクエストの開始、完了、エラーを自動的にログに記録する
 *
 * 機能:
 * - セッションIDとイベントIDの取得・伝播
 * - クライアントIPアドレスの取得
 * - ユーザーIDの取得（認証情報から）
 * - リクエスト/レスポンスのログ出力
 * - エラーログの出力
 */
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
	constructor(private readonly logger: AppLoggerService) {}

	/**
	 * リクエストをインターセプトし、ログを出力する
	 * @param context - 実行コンテキスト
	 * @param next - 次のハンドラー
	 * @returns Observable
	 */
	intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
		const request = context.switchToHttp().getRequest<Request>();
		const { method, path, headers } = request;

		// セッションIDの取得（X-Session-IDヘッダーから、または新規生成）
		// セッションIDは16文字のUUID短縮版を使用
		let sessionId = headers['x-session-id'] as string | undefined;
		if (sessionId && !this.isValidSessionId(sessionId)) {
			// 無効なセッションIDの場合は新規生成
			sessionId = undefined;
		}
		if (!sessionId) {
			sessionId = uuidv4().substring(0, 16);
		}

		// イベントIDの取得（X-Request-IDヘッダーから、または新規生成）
		const eventId = (headers['x-request-id'] as string | undefined) ?? uuidv4();

		// IPアドレスの取得（共通ユーティリティを使用）
		const clientIp = getClientIpAddress(request);

		// デバッグ用（開発環境のみ）
		if (process.env.NODE_ENV !== 'production' && clientIp === 'unknown') {
			this.logger.debug('IP address debug', {
				'x-client-ip': headers['x-client-ip'],
				'x-forwarded-for': headers['x-forwarded-for'],
				'req.ip': request.ip,
			});
		}

		// ユーザーIDの取得
		// 認証情報がリクエストに含まれている場合は取得、なければ 'anonymous'
		const userId = this.getUserId(request);

		// コンテキストを設定
		const contextData = {
			sessionId,
			eventId,
			userId,
			ip: clientIp,
		};

		const startTime = Date.now();

		return loggingContext.run(contextData, () => {
			// リクエスト開始ログ（DEBUGレベル: 正常なリクエストは詳細ログを抑制）
			this.logger.debug(`Request: ${method} ${path}`, {
				request: { method, path },
			});

			return next.handle().pipe(
				tap({
					next: () => {
						const duration = Date.now() - startTime;
						// コンテキストを再設定してからログ出力
						// 注意: RxJSのtap内でAsyncLocalStorageのコンテキストが失われる可能性があるため、
						// 明示的にコンテキストを再設定する必要がある
						loggingContext.run(contextData, () => {
							// 正常なレスポンスはDEBUGレベル（本番環境では出力されない）
							this.logger.debug(`Response: ${method} ${path} (${duration}ms)`, {
								request: { method, path },
								duration,
							});
						});
					},
					error: (error) => {
						const duration = Date.now() - startTime;
						// コンテキストを再設定してからログ出力
						loggingContext.run(contextData, () => {
							// エラーはLOGレベル（本番環境でも出力される）
							this.logger.log(`Error: ${method} ${path} (${duration}ms)`, {
								request: { method, path },
								duration,
								error: {
									name: error.name,
									message: error.message,
									stack:
										process.env.NODE_ENV === 'production'
											? undefined
											: error.stack, // 本番環境ではスタックトレースを省略
								},
							});
						});
					},
				})
			);
		});
	}

	/**
	 * セッションIDの形式を検証する
	 * @param sessionId - 検証するセッションID
	 * @returns 有効な場合は true
	 */
	private isValidSessionId(sessionId: string): boolean {
		// セッションIDは16文字の英数字（UUID短縮版）
		return /^[0-9a-f]{16}$/i.test(sessionId);
	}

	/**
	 * リクエストからユーザーIDを取得する
	 * 認証情報がリクエストに含まれている場合は取得、なければ 'anonymous' を返す
	 *
	 * 注意: 認証実装に応じて、このメソッドを拡張する必要がある
	 * 例: JWTトークンからユーザーIDを取得、セッションからユーザーIDを取得など
	 *
	 * @param _request - Express Request（認証実装後に使用）
	 * @returns ユーザーID（未認証の場合は 'anonymous'）
	 */
	private getUserId(_request: Request): string {
		// 認証情報がリクエストに含まれている場合の取得ロジック
		// 例: request.user?.id, request.session?.userId など
		// 現在は認証が未実装のため、'anonymous' を返す

		// JWTトークンから取得する場合の例（認証実装後に有効化）
		// const authHeader = request.headers.authorization;
		// if (authHeader && authHeader.startsWith('Bearer ')) {
		//   const token = authHeader.substring(7);
		//   const decoded = jwt.verify(token, process.env.JWT_SECRET);
		//   return decoded.userId;
		// }

		// セッションから取得する場合の例（認証実装後に有効化）
		// if (request.session && request.session.userId) {
		//   return request.session.userId;
		// }

		return 'anonymous';
	}
}
