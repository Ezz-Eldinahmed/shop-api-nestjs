
import { Injectable } from '@nestjs/common';
import { HealthIndicatorService } from '@nestjs/terminus';
import { createConnection } from 'node:net';

@Injectable()
export class TcpHealthIndicator {
    constructor(
        private readonly healthIndicatorService: HealthIndicatorService,
    ) { }

    check(key: string, host: string, port: number) {
        return this.healthIndicatorService
            .check(key)
            .attempt(
                () =>
                    new Promise<void>((resolve, reject) => {
                        const socket = createConnection({ host, port });

                        const timeout = setTimeout(() => {
                            socket.destroy();
                            reject(new Error('Connection timed out'));
                        }, 1000);

                        socket.once('connect', () => {
                            clearTimeout(timeout);
                            socket.end();
                            resolve();
                        });

                        socket.once('error', (error) => {
                            clearTimeout(timeout);
                            reject(error);
                        });
                    }),
            )
            .withTimeout('1500ms');
    }
}
