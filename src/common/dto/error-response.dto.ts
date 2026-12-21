import { ApiProperty } from '@nestjs/swagger';

export class ErrorResponseDto {
  @ApiProperty({ example: 400 })
  statusCode: number;

  @ApiProperty({ example: 'Bad Request' })
  error: string;

  @ApiProperty({
    oneOf: [
      { type: 'string', example: 'Category not found' },
      { type: 'array', items: { type: 'string' }, example: ['price must be a positive number'] },
    ],
  })
  message: string | string[];

  @ApiProperty({ example: '/products' })
  path: string;

  @ApiProperty({ example: '2026-12-17T09:30:00.000Z' })
  timestamp: string;
}
