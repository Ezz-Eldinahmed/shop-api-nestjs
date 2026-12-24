import { Test, TestingModule } from '@nestjs/testing';
import {
  HealthCheckService,
  MemoryHealthIndicator,
  PrismaHealthIndicator,
} from '@nestjs/terminus';
import { ConfigService } from '@nestjs/config';
import { vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import { HealthController } from './health.controller.js';
import { TcpHealthIndicator } from './tcp.health.js';

describe('HealthController', () => {
  let controller: HealthController;
  const healthCheck = vi.fn();
  const pingCheck = vi.fn();
  const tcpCheck = vi.fn();

  beforeEach(async () => {
    healthCheck.mockReset();
    pingCheck.mockReset();
    tcpCheck.mockReset();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        {
          provide: HealthCheckService,
          useValue: { check: healthCheck },
        },
        {
          provide: MemoryHealthIndicator,
          useValue: { checkHeap: vi.fn(), checkRSS: vi.fn() },
        },
        {
          provide: TcpHealthIndicator,
          useValue: { check: tcpCheck },
        },
        {
          provide: PrismaHealthIndicator,
          useValue: { pingCheck },
        },
        {
          provide: PrismaService,
          useValue: {},
        },
        {
          provide: ConfigService,
          useValue: {
            get: vi.fn((_key: string, defaultValue: unknown) => defaultValue),
          },
        },
      ],
    }).compile();

    controller = module.get<HealthController>(HealthController);
  });

  it('includes a Prisma database ping in the health check', async () => {
    healthCheck.mockImplementation((indicators: Array<() => unknown>) => {
      indicators.forEach((indicator) => indicator());
      return { status: 'ok' };
    });

    await controller.check();

    expect(pingCheck).toHaveBeenCalledWith('database', {});
    expect(tcpCheck).toHaveBeenCalledWith('redis', 'localhost', 6379);
  });
});

