import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import type { ErrorResponseDto } from '../dto/error-response.dto.js';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const { statusCode, error, message } = this.extractErrorDetails(exception);

    if (statusCode >= 500) {
      this.logger.error(
        `${request.method} ${request.url} -> ${statusCode}`,
        exception instanceof Error ? exception.stack : undefined,
      );
    }

    const body: ErrorResponseDto = {
      statusCode,
      error,
      message,
      path: request.url,
      timestamp: new Date().toISOString(),
    };

    response.status(statusCode).json(body);
  }

  private extractErrorDetails(exception: unknown): {
    statusCode: number;
    error: string;
    message: string | string[];
  } {
    if (!(exception instanceof HttpException)) {
      return {
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        error: 'Internal Server Error',
        message: 'Internal server error',
      };
    }

    const statusCode = exception.getStatus();
    const exceptionResponse = exception.getResponse();

    if (typeof exceptionResponse === 'string') {
      return {
        statusCode,
        error: this.defaultErrorLabel(statusCode, exception.name),
        message: exceptionResponse,
      };
    }

    if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
      const resObj = exceptionResponse as Record<string, unknown>;
      const rawMessage = resObj.message;
      const message =
        typeof rawMessage === 'string' || Array.isArray(rawMessage)
          ? (rawMessage as string | string[])
          : exception.message;
      const error =
        typeof resObj.error === 'string'
          ? resObj.error
          : this.defaultErrorLabel(statusCode, exception.name);

      return { statusCode, error, message };
    }

    return {
      statusCode,
      error: this.defaultErrorLabel(statusCode, exception.name),
      message: exception.message,
    };
  }

  private defaultErrorLabel(statusCode: number, fallback: string): string {
    const label = HttpStatus[statusCode];
    if (typeof label === 'string') {
      return label
        .toLowerCase()
        .split('_')
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ');
    }
    return fallback;
  }
}
