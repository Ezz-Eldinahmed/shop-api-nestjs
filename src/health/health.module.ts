import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';
import { HealthController } from './health.controller.js';
import { TcpHealthIndicator } from './tcp.health.js';

@Module({
  imports: [TerminusModule],
  controllers: [HealthController],
  providers: [TcpHealthIndicator],
})
export class HealthModule {}
