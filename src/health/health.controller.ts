import { Controller, Get } from '@nestjs/common';
import {
  HealthCheck,
  HealthCheckService,
  MemoryHealthIndicator,
} from '@nestjs/terminus';
import { ConfigService } from '@nestjs/config';
import { TcpHealthIndicator } from './tcp.health.js';

@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly memory: MemoryHealthIndicator,
    private readonly tcp: TcpHealthIndicator,
    private readonly config: ConfigService,
  ) {}

  @Get()
  @HealthCheck()
  check() {
    const databaseUrl = new URL(this.config.getOrThrow<string>('DATABASE_URL'));

    const postgresHost = databaseUrl.hostname;
    const postgresPort = Number(databaseUrl.port || 5432);

    // const postgresHost = this.config.get<string>('DATABASE_HOST', 'postgres');
    // const postgresPort = this.config.get<number>('DATABASE_PORT', 5432);

    const redisHost = this.config.get<string>('REDIS_HOST', 'redis');
    const redisPort = this.config.get<number>('REDIS_PORT', 6379);

    return this.health.check([
      () => this.memory.checkHeap('memory_heap', 200 * 1024 * 1024),
      () => this.memory.checkRSS('memory_rss', 300 * 1024 * 1024),
      () => this.tcp.check('postgres', postgresHost, postgresPort),
      () => this.tcp.check('redis', redisHost, redisPort),
    ]);
  }
}
