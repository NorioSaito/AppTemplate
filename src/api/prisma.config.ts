import { resolve } from 'node:path';
import { config } from 'dotenv';

// .env.development を読み込む
config({ path: resolve(__dirname, '.env.development') });

export default {
	datasource: {
		url: process.env.DATABASE_URL,
	},
	migrations: {
		seed: 'pnpm exec tsx prisma/seed.ts',
	},
};
