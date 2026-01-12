import { Request } from 'express';

/**
 * クライアントIPアドレスを取得する共通ユーティリティ
 * 優先順位: X-Client-IP > X-Forwarded-For > req.ip > req.connection.remoteAddress > req.socket.remoteAddress
 *
 * 注意: このユーティリティは NestJS API プロジェクト内で使用されるため、Express Request のみをサポートします。
 * Next.js の API Route では、別ファイル（`src/web/app/api/proxy/[...path]/route.ts`）で独自に実装されています。
 *
 * @param request - Express Request
 * @returns クライアントIPアドレス、取得できない場合は 'unknown'
 */
export function getClientIpAddress(request: Request): string {
	const headers = request.headers;
	const connection = request.connection as { remoteAddress?: string } | undefined;
	const socket = request.socket as { remoteAddress?: string } | undefined;

	const xClientIp = headers['x-client-ip'] as string | undefined;
	const xForwardedFor = (headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim();
	const reqIp = request.ip;
	const connRemoteAddr = connection?.remoteAddress;
	const socketRemoteAddr = socket?.remoteAddress;

	return xClientIp ?? xForwardedFor ?? reqIp ?? connRemoteAddr ?? socketRemoteAddr ?? 'unknown';
}
