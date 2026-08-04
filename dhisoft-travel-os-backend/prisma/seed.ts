import { PrismaClient, Prisma, BookingStatus, QuotationStatus, PaymentStatus, TaskStatus, ServiceType } from '@prisma/client';
import * as argon2 from 'argon2';

const db = new PrismaClient();
const password = 'Admin@12345';
const permissions = ['customer.manage', 'traveller.manage', 'enquiry.manage', 'itinerary.manage', 'quotation.manage', 'quotation.approve', 'payment.record', 'payment.verify', 'task.manage', 'branch.read.all', 'branch.manage.all'];

async function createUser(tenantId: string, branchId: string, roleId: string, email: string, firstName: string, lastName: string) {
  return db.user.upsert({ where: { tenantId_email: { tenantId, email } }, update: { passwordHash: await argon2.hash(password), branchId, roleId, status: 'ACTIVE' }, create: { tenantId, branchId, roleId, email, passwordHash: await argon2.hash(password), firstName, lastName } });
}

async function main() {
  const platform = await db.tenant.upsert({ where: { slug: 'platform' }, update: {}, create: { name: 'DHISOFT Platform', slug: 'platform' } });
  const platformBranch = await db.branch.upsert({ where: { tenantId_code: { tenantId: platform.id, code: 'HQ' } }, update: {}, create: { tenantId: platform.id, name: 'Platform HQ', code: 'HQ' } });
  const platformRole = await db.role.upsert({ where: { tenantId_name: { tenantId: platform.id, name: 'Platform Administrator' } }, update: { permissions: ['*'] }, create: { tenantId: platform.id, name: 'Platform Administrator', permissions: ['*'] } });
  await createUser(platform.id, platformBranch.id, platformRole.id, 'platform.admin@dhisoft.local', 'Platform', 'Administrator');

  const tenant = await db.tenant.upsert({ where: { slug: 'demo-travels' }, update: {}, create: { name: 'Demo Travels', slug: 'demo-travels' } });
  const chennai = await db.branch.upsert({ where: { tenantId_code: { tenantId: tenant.id, code: 'CHN' } }, update: {}, create: { tenantId: tenant.id, name: 'Chennai', code: 'CHN' } });
  const madurai = await db.branch.upsert({ where: { tenantId_code: { tenantId: tenant.id, code: 'MDU' } }, update: {}, create: { tenantId: tenant.id, name: 'Madurai', code: 'MDU' } });
  const ownerRole = await db.role.upsert({ where: { tenantId_name: { tenantId: tenant.id, name: 'Tenant Owner' } }, update: { permissions: ['*'] }, create: { tenantId: tenant.id, name: 'Tenant Owner', permissions: ['*'] } });
  const salesRole = await db.role.upsert({ where: { tenantId_name: { tenantId: tenant.id, name: 'Sales Executive' } }, update: { permissions: permissions.filter((item) => item.startsWith('customer') || item.startsWith('traveller') || item.startsWith('enquiry') || item.startsWith('itinerary') || item.startsWith('quotation')) }, create: { tenantId: tenant.id, name: 'Sales Executive', permissions: permissions.filter((item) => item.startsWith('customer') || item.startsWith('traveller') || item.startsWith('enquiry') || item.startsWith('itinerary') || item.startsWith('quotation')) } });
  const operationsRole = await db.role.upsert({ where: { tenantId_name: { tenantId: tenant.id, name: 'Operations Executive' } }, update: { permissions: ['itinerary.manage', 'task.manage', 'customer.manage', 'traveller.manage'] }, create: { tenantId: tenant.id, name: 'Operations Executive', permissions: ['itinerary.manage', 'task.manage', 'customer.manage', 'traveller.manage'] } });
  const financeRole = await db.role.upsert({ where: { tenantId_name: { tenantId: tenant.id, name: 'Finance User' } }, update: { permissions: ['payment.record', 'payment.verify', 'task.manage'] }, create: { tenantId: tenant.id, name: 'Finance User', permissions: ['payment.record', 'payment.verify', 'task.manage'] } });
  await createUser(tenant.id, chennai.id, ownerRole.id, 'owner@demo-travels.local', 'Demo', 'Owner');
  await createUser(tenant.id, chennai.id, salesRole.id, 'sales@demo-travels.local', 'Demo', 'Sales');
  await createUser(tenant.id, chennai.id, operationsRole.id, 'operations@demo-travels.local', 'Demo', 'Operations');
  await createUser(tenant.id, chennai.id, financeRole.id, 'finance@demo-travels.local', 'Demo', 'Finance');

  const second = await db.tenant.upsert({ where: { slug: 'second-travels' }, update: {}, create: { name: 'Second Travels', slug: 'second-travels' } });
  const secondBranch = await db.branch.upsert({ where: { tenantId_code: { tenantId: second.id, code: 'BLR' } }, update: {}, create: { tenantId: second.id, name: 'Bengaluru', code: 'BLR' } });
  const secondRole = await db.role.upsert({ where: { tenantId_name: { tenantId: second.id, name: 'Tenant Owner' } }, update: { permissions: ['*'] }, create: { tenantId: second.id, name: 'Tenant Owner', permissions: ['*'] } });
  await createUser(second.id, secondBranch.id, secondRole.id, 'owner@second-travels.local', 'Second', 'Owner');

  const customer = await db.customer.upsert({ where: { tenantId_code: { tenantId: tenant.id, code: 'CUS-2026-00001' } }, update: {}, create: { tenantId: tenant.id, code: 'CUS-2026-00001', name: 'Arun Kumar Family', email: 'arun@example.test', phone: '9000000001' } });
  await db.traveller.upsert({ where: { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' }, update: { customerId: customer.id }, create: { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', tenantId: tenant.id, customerId: customer.id, firstName: 'Arun', lastName: 'Kumar', travellerType: 'ADULT' } });
  const enquiry = await db.enquiry.upsert({ where: { tenantId_number: { tenantId: tenant.id, number: 'ENQ-2026-00001' } }, update: {}, create: { tenantId: tenant.id, branchId: chennai.id, customerId: customer.id, number: 'ENQ-2026-00001', source: 'Website', adults: 4, destinationInterests: ['Chennai', 'Mahabalipuram', 'Madurai'], budget: new Prisma.Decimal('150000') } });
  const itinerary = await db.itinerary.upsert({ where: { tenantId_number: { tenantId: tenant.id, number: 'ITI-2026-00001' } }, update: {}, create: { tenantId: tenant.id, branchId: chennai.id, customerId: customer.id, enquiryId: enquiry.id, number: 'ITI-2026-00001', title: 'Six-day Tamil Nadu Discovery', startDate: new Date('2026-09-10T00:00:00Z'), endDate: new Date('2026-09-15T00:00:00Z'), status: 'COSTED' } });
  const cities = [['Chennai', 'Mahabalipuram'], ['Mahabalipuram', 'Pondicherry'], ['Pondicherry', 'Thanjavur'], ['Thanjavur', 'Trichy'], ['Trichy', 'Madurai'], ['Madurai', 'Madurai']];
  for (let index = 0; index < cities.length; index += 1) await db.itineraryDay.upsert({ where: { itineraryId_dayNumber: { itineraryId: itinerary.id, dayNumber: index + 1 } }, update: {}, create: { tenantId: tenant.id, itineraryId: itinerary.id, dayNumber: index + 1, date: new Date(Date.UTC(2026, 8, 10 + index)), title: `Day ${index + 1}: ${cities[index][0]} to ${cities[index][1]}`, startCity: cities[index][0], endCity: cities[index][1], overnightCity: cities[index][1] } });
  await db.itineraryService.upsert({ where: { itineraryId_canonicalKey: { itineraryId: itinerary.id, canonicalKey: 'hotel:chennai:2026-09-10' } }, update: {}, create: { tenantId: tenant.id, itineraryId: itinerary.id, serviceType: ServiceType.HOTEL, canonicalKey: 'hotel:chennai:2026-09-10', serviceDate: new Date('2026-09-10'), description: 'Chennai heritage hotel, deluxe room', quantity: new Prisma.Decimal('2'), unitCost: new Prisma.Decimal('4500'), supplierTax: new Prisma.Decimal('810'), landedCost: new Prisma.Decimal('9810'), markupType: 'PERCENTAGE', markupValue: new Prisma.Decimal('15'), markupAmount: new Prisma.Decimal('1471.50'), discount: new Prisma.Decimal('0'), customerTax: new Prisma.Decimal('2030.85'), sellingPrice: new Prisma.Decimal('13312.35'), profit: new Prisma.Decimal('1471.50'), margin: new Prisma.Decimal('11.05'), calculationExplanation: { seeded: true } } });
  const quotation = await db.quotation.upsert({ where: { publicToken: 'demo-public-quotation-token' }, update: { status: QuotationStatus.APPROVED }, create: { tenantId: tenant.id, itineraryId: itinerary.id, number: 'QUO-2026-00001', revision: 1, status: QuotationStatus.APPROVED, subtotal: new Prisma.Decimal('13312.35'), tax: new Prisma.Decimal('2030.85'), total: new Prisma.Decimal('13312.35'), validUntil: new Date('2026-10-01'), publicToken: 'demo-public-quotation-token' } });
  const booking = await db.booking.upsert({ where: { quotationId: quotation.id }, update: {}, create: { tenantId: tenant.id, branchId: chennai.id, customerId: customer.id, quotationId: quotation.id, number: 'BKG-2026-00001', status: BookingStatus.PARTIALLY_PAID, total: quotation.total, paid: new Prisma.Decimal('2000'), outstanding: new Prisma.Decimal('11312.35') } });
  await db.payment.upsert({ where: { idempotencyKey: 'seed-payment-2026-00001' }, update: {}, create: { tenantId: tenant.id, bookingId: booking.id, amount: new Prisma.Decimal('2000'), mode: 'BANK_TRANSFER', reference: 'SEED-ADVANCE', idempotencyKey: 'seed-payment-2026-00001', status: PaymentStatus.VERIFIED, verifiedAt: new Date() } });
  for (const [title, id] of [['Confirm hotel', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'], ['Confirm vehicle', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'], ['Generate voucher', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd']]) await db.operationTask.upsert({ where: { id }, update: {}, create: { id, tenantId: tenant.id, bookingId: booking.id, title, department: 'OPERATIONS', autoCreated: true, status: TaskStatus.OPEN } });
  await db.customer.upsert({ where: { tenantId_code: { tenantId: second.id, code: 'CUS-2026-00001' } }, update: {}, create: { tenantId: second.id, code: 'CUS-2026-00001', name: 'Second Tenant Customer', email: 'second@example.test' } });
  console.log(JSON.stringify({ seeded: true, demoTenantId: tenant.id, secondTenantId: second.id, publicQuotation: quotation.publicToken, accounts: ['platform.admin@dhisoft.local', 'owner@demo-travels.local', 'sales@demo-travels.local', 'operations@demo-travels.local', 'finance@demo-travels.local', 'owner@second-travels.local'], password }, null, 2));
}

main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => db.$disconnect());
