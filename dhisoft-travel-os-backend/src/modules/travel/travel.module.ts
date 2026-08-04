import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { AuthModule } from '../auth/auth.module';
import { TravelController, PublicQuotationController } from './travel.controller';
import { TravelService } from './travel.service';

@Module({ imports: [AuthModule, AuditModule], controllers: [TravelController, PublicQuotationController], providers: [TravelService], exports: [TravelService] })
export class TravelModule {}
