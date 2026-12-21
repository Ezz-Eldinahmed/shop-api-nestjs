import { ArgumentsHost, BadRequestException, HttpStatus } from '@nestjs/common';
import { HttpExceptionFilter } from './http-exception.filter.js';

describe('HttpExceptionFilter', () => {
  const createMockHost = (url = '/test') => {
    const json = vi.fn();
    const status = vi.fn().mockReturnValue({ json });
    const host = {
      switchToHttp: () => ({
        getResponse: () => ({ status }),
        getRequest: () => ({ method: 'GET', url }),
      }),
    } as unknown as ArgumentsHost;
    return { host, status, json };
  };

  it('formats HttpException with validation array messages consistently', () => {
    const filter = new HttpExceptionFilter();
    const { host, status, json } = createMockHost('/products');

    filter.catch(new BadRequestException(['price must be an integer number']), host);

    expect(status).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 400,
        error: 'Bad Request',
        message: ['price must be an integer number'],
        path: '/products',
        timestamp: expect.any(String),
      }),
    );
  });

  it('formats unexpected errors as 500 without leaking internals', () => {
    const filter = new HttpExceptionFilter();
    const { host, status, json } = createMockHost('/customers');

    filter.catch(new Error('sensitive db crash'), host);

    expect(status).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 500,
        error: 'Internal Server Error',
        message: 'Internal server error',
        path: '/customers',
        timestamp: expect.any(String),
      }),
    );
  });
});
