import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { TravelService } from './modules/travel/travel.service';

@ApiTags('system')
@Controller()
export class AppController {
  constructor(private readonly travel: TravelService) {}
  @Get('health') health() { return this.travel.health(); }
}
