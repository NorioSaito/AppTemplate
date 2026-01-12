import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { LoggerModule } from './core/logging/logger.module';
import { PrismaService } from './core/persistence/prisma.service';

@Module({
	imports: [
		ConfigModule.forRoot({
			// 開発環境では .env.development を優先的に読み込む
			// 本番環境では .env を読み込む
			envFilePath: [
				process.env.NODE_ENV === 'development' ? '.env.development' : '.env',
				'.env',
			],
			isGlobal: true, // グローバルに設定して、他のモジュールでも使用可能にする
		}),
		LoggerModule,
	],
	controllers: [AppController],
	providers: [AppService, PrismaService],
	exports: [PrismaService],
})
export class AppModule {}
