import { Inject, Injectable, type NestMiddleware } from '@nestjs/common';
import { AsyncLocalStorage } from 'node:async_hooks';
import type { NextFunction, Request, Response } from 'express';
import { REQUEST_CONTEXT, type RequestStore } from './request-context.js';

@Injectable()
export class RequestContextMiddleware implements NestMiddleware {
  constructor(
    @Inject(REQUEST_CONTEXT)
    private readonly storage: AsyncLocalStorage<RequestStore>,
  ) {}

  use(_req: Request, _res: Response, next: NextFunction): void {
    this.storage.run({}, () => next());
  }
}
