import { Injectable } from '@nestjs/common';

@Injectable()
export class NotesService {
    findAll() {
        return [
            { id: 1, title: 'Learn NestJS', content: 'Understand dependency injection' },
            { id: 2, title: 'Learn PostgreSQL', content: 'Understand transactions' },
        ];
    }
}