import { ApiProperty } from '@nestjs/swagger';
import { CustomerResponseDto } from '../../customers/dto/customer-response.dto.js';

export class AuthTokensResponseDto {
  @ApiProperty()
  accessToken: string;

  @ApiProperty()
  refreshToken: string;

  @ApiProperty({ example: 'Bearer' })
  tokenType: string;

  @ApiProperty({
    example: 900,
    description: 'Access token lifetime in seconds',
  })
  expiresIn: number;

  @ApiProperty({ type: CustomerResponseDto })
  user: CustomerResponseDto;
}
