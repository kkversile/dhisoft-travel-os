import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  // Prisma connects lazily so /health remains available while a local database is being set up.
  async onModuleInit() { return Promise.resolve(); }
  async onModuleDestroy() { await this.$disconnect(); }
}
