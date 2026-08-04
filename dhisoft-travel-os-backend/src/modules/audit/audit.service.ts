import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma.service';
import { AuthContext } from '../../common/auth';

@Injectable()
export class AuditService {
  constructor(private readonly db: PrismaService) {}

  async record(input: {
    auth?: AuthContext;
    action: string;
    entity: string;
    entityId?: string;
    previousValues?: Prisma.InputJsonValue;
    newValues?: Prisma.InputJsonValue;
    reason?: string;
  }) {
    return this.db.auditLog.create({
      data: {
        tenantId: input.auth?.tenantId,
        userId: input.auth?.userId,
        action: input.action,
        entity: input.entity,
        entityId: input.entityId,
        previousValues: input.previousValues,
        newValues: input.newValues,
        reason: input.reason,
      },
    });
  }
}
