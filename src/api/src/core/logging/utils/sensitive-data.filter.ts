/**
 * 機密情報をフィルタリングするユーティリティ
 * 設計書に基づき、以下の情報をログから除外する:
 * - パスワード
 * - 認証トークン（一部マスク可）
 * - 個人情報（必要最小限に留める）
 * - APIキー
 * - 秘密鍵、ニーモニック
 */

/**
 * 機密情報を含む可能性のあるフィールド名のリスト
 */
const SENSITIVE_FIELDS = [
	'password',
	'passwd',
	'pwd',
	'secret',
	'secretKey',
	'apiKey',
	'api_key',
	'apikey',
	'token',
	'accessToken',
	'access_token',
	'refreshToken',
	'refresh_token',
	'authToken',
	'auth_token',
	'authorization',
	'privateKey',
	'private_key',
	'mnemonic',
	'seed',
	'seedPhrase',
	'seed_phrase',
	'creditCard',
	'credit_card',
	'cardNumber',
	'card_number',
	'cvv',
	'cvc',
	'ssn',
	'socialSecurityNumber',
	'personalIdentificationNumber',
] as const;

/**
 * 機密情報をマスクする
 * @param value - マスクする値
 * @param maskChar - マスク文字（デフォルト: '*'）
 * @param visibleLength - 表示する文字数（デフォルト: 0、すべてマスク）
 * @returns マスクされた値
 */
function maskSensitiveValue(value: string, maskChar = '*', visibleLength = 0): string {
	if (value.length <= visibleLength) {
		return maskChar.repeat(value.length);
	}
	const visible = value.substring(0, visibleLength);
	const masked = maskChar.repeat(value.length - visibleLength);
	return visible + masked;
}

/**
 * オブジェクトから機密情報をフィルタリングする
 * @param obj - フィルタリングするオブジェクト
 * @param depth - 再帰の深さ（デフォルト: 5、無限ループを防ぐ）
 * @returns フィルタリングされたオブジェクト
 */
export function filterSensitiveData(
	obj: unknown,
	depth = 5
): Record<string, unknown> | unknown[] | unknown {
	if (depth <= 0) {
		return '[Max depth reached]';
	}

	if (obj === null || obj === undefined) {
		return obj;
	}

	// プリミティブ型の場合はそのまま返す
	if (typeof obj !== 'object') {
		return obj;
	}

	// 配列の場合は各要素を再帰的にフィルタリング
	if (Array.isArray(obj)) {
		return obj.map((item) => filterSensitiveData(item, depth - 1));
	}

	// オブジェクトの場合は各プロパティをフィルタリング
	const filtered: Record<string, unknown> = {};
	for (const [key, value] of Object.entries(obj)) {
		const lowerKey = key.toLowerCase();

		// 機密情報を含むフィールドかチェック
		const isSensitive = SENSITIVE_FIELDS.some((field) =>
			lowerKey.includes(field.toLowerCase())
		);

		if (isSensitive) {
			// 機密情報はマスク
			if (typeof value === 'string') {
				// トークンの場合は先頭4文字を表示（例: "Bearer xxxx..."）
				if (lowerKey.includes('token') && value.length > 4) {
					filtered[key] = maskSensitiveValue(value, '*', 4);
				} else {
					filtered[key] = '[FILTERED]';
				}
			} else {
				filtered[key] = '[FILTERED]';
			}
		} else if (typeof value === 'object' && value !== null) {
			// ネストされたオブジェクトは再帰的にフィルタリング
			filtered[key] = filterSensitiveData(value, depth - 1);
		} else {
			filtered[key] = value;
		}
	}

	return filtered;
}
