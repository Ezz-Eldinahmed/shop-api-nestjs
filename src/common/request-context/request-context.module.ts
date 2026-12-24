import { Global, Module } from '@nestjs/common';
import { REQUEST_CONTEXT, requestContextStorage } from './request-context.js';
import { RequestContextMiddleware } from './request-context.middleware.js';
import { RequestContextService } from './request-context.service.js';

@Global()
@Module({
  providers: [
    {
      provide: REQUEST_CONTEXT,
      useValue: requestContextStorage,
    },
    RequestContextService,
    RequestContextMiddleware,
  ],
  exports: [REQUEST_CONTEXT, RequestContextService, RequestContextMiddleware],
})
export class RequestContextModule {}
