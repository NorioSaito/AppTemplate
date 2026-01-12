import { Body, Controller, Get, Post } from '@nestjs/common';
import { AppService } from './app.service';
import { AppLoggerService } from './core/logging/logger.service';
import { PrismaService } from './core/persistence/prisma.service';

@Controller()
export class AppController {
	constructor(
		private readonly appService: AppService,
		private readonly prisma: PrismaService,
		private readonly logger: AppLoggerService
	) {}

	@Get()
	getHello(): string {
		this.logger.log('Hello World');
		return this.appService.getHello();
	}

	@Get('health/db')
	async checkDatabase() {
		try {
			// シンプルなクエリでDB接続を確認
			await this.prisma.$queryRaw`SELECT 1`;
			return {
				status: 'ok',
				message: 'Database connection successful',
			};
		} catch (error) {
			return {
				status: 'error',
				message: 'Database connection failed',
				error: error instanceof Error ? error.message : String(error),
			};
		}
	}

	@Get('test/examples')
	async getExamples() {
		try {
			const examples = await this.prisma.example.findMany();
			return {
				status: 'ok',
				data: examples,
				count: examples.length,
			};
		} catch (error) {
			return {
				status: 'error',
				message: 'Failed to fetch examples',
				error: error instanceof Error ? error.message : String(error),
			};
		}
	}

	@Post('test/examples')
	async createExample(@Body() body: { name: string; description: string }) {
		try {
			const example = await this.prisma.example.create({
				data: {
					name: body.name || 'Test Example',
					description: body.description || 'Test Description',
				},
			});
			return {
				status: 'ok',
				message: 'Example created successfully',
				data: example,
			};
		} catch (error) {
			return {
				status: 'error',
				message: 'Failed to create example',
				error: error instanceof Error ? error.message : String(error),
			};
		}
	}
}
