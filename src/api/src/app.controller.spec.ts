import { ConfigModule } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AppLoggerService } from './core/logging/logger.service';
import { PrismaService } from './core/persistence/prisma.service';

describe('AppController', () => {
	let appController: AppController;

	beforeEach(async () => {
		const app: TestingModule = await Test.createTestingModule({
			imports: [ConfigModule.forRoot()],
			controllers: [AppController],
			providers: [
				AppService,
				{
					provide: PrismaService,
					useValue: {
						example: {
							findMany: jest.fn(),
							create: jest.fn(),
						},
						$connect: jest.fn(),
						$disconnect: jest.fn(),
						$queryRaw: jest.fn().mockResolvedValue(1),
					},
				},
				{
					provide: AppLoggerService,
					useValue: {
						log: jest.fn(),
						error: jest.fn(),
						warn: jest.fn(),
						debug: jest.fn(),
						verbose: jest.fn(),
					},
				},
			],
		}).compile();

		appController = app.get<AppController>(AppController);
	});

	describe('root', () => {
		it('should return "Hello World!"', () => {
			expect(appController.getHello()).toBe('Hello World!');
		});
	});
});
