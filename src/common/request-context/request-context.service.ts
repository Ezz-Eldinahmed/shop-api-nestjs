import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { AsyncLocalStorage } from 'node:async_hooks';
import { REQUEST_CONTEXT, type RequestStore } from './request-context.js';

@Injectable()
export class RequestContextService {
  constructor(
    @Inject(REQUEST_CONTEXT)
    private readonly storage: AsyncLocalStorage<RequestStore>,
  ) {}

  getUserId(): string | undefined {
    return this.storage.getStore()?.userId;
  }

  getRole(): string | undefined {
    return this.storage.getStore()?.role;
  }

  setUser(userId: string, role: string): void {
    const store = this.storage.getStore();
    if (!store) {
      throw new UnauthorizedException('Request context is missing');
    }
    store.userId = userId;
    store.role = role;
  }

  requireUserId(): string {
    const userId = this.getUserId();
    if (!userId) {
      throw new UnauthorizedException('Authentication is required');
    }
    return userId;
  }
}
