import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello(): string {
    return 'Hello World!';
  }

  getHealth(): { status: 'ok'; service: 'health-app-api' } {
    return { status: 'ok', service: 'health-app-api' };
  }
}
