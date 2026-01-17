import { PrismaClient } from '@generated-prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcryptjs';

// PrismaClient は環境変数の DATABASE_URL を自動的に読み込む
// PrismaService では adapter を使用するが、seed では通常の PrismaClient を使用
const prisma = new PrismaClient({
	adapter: new PrismaPg({
		connectionString: process.env.DATABASE_URL,
	}),
});

async function main() {
	const saltRounds = 10;
	const plainText = 'text';
	const hashedText = await bcrypt.hash(plainText, saltRounds);

	// Example テーブルにデータを投入
	const example1 = await prisma.example.upsert({
		where: { id: 1 },
		update: {
			name: 'Example 1',
			description: hashedText,
		},
		create: {
			name: 'Example 1',
			description: hashedText,
		},
	});

	console.log('Created example records:', {
		example1: { id: example1.id, name: example1.name, description: example1.description },
	});
}

main()
	.catch((e) => {
		console.error(e);
		process.exit(1);
	})
	.finally(async () => {
		await prisma.$disconnect();
	});