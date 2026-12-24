import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../common/decorators/public.decorator.js';
import { NotesService } from './notes.service.js';

@ApiTags('Notes')
@Public()
@Controller('notes')
export class NotesController {
  constructor(private readonly notesService: NotesService) {}

  @Get()
  @ApiOperation({ summary: 'List sample notes' })
  @ApiOkResponse({
    description: 'Sample notes',
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'number', example: 1 },
          title: { type: 'string', example: 'Learn NestJS' },
          content: {
            type: 'string',
            example: 'Understand dependency injection',
          },
        },
      },
    },
  })
  findAll() {
    return this.notesService.findAll();
  }
}
