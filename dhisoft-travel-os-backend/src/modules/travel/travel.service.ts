import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { BookingStatus, PaymentStatus, Prisma, QuotationStatus, TaskStatus } from '@prisma/client';
import { randomBytes, randomUUID } from 'crypto';
import { AuthContext } from '../../common/auth';
import { PrismaService } from '../../prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateCustomerDto, CreateDayDto, CreateEnquiryDto, CreateItineraryDto, CreateQuotationDto, CreateServiceDto, CreateTimelineDto, CreateTravellerDto, ListQueryDto, RecordPaymentDto, UpdateCustomerDto, UpdateEnquiryDto, UpdateTravellerDto } from './travel.dto';

@Injectable()
export class TravelService {
  constructor(private readonly db: PrismaService, private readonly audit: AuditService) {}

  health() { return { status: 'ok', service: 'dhisoft-travel-os-backend', time: new Date().toISOString() }; }

  async dashboard(auth: AuthContext) {
    const scope = this.branchScope(auth);
    const [customers, enquiries, itineraries, quotations, bookings, revenue] = await this.db.$transaction([
      this.db.customer.count({ where: { tenantId: auth.tenantId, deletedAt: null } }),
      this.db.enquiry.count({ where: { tenantId: auth.tenantId, ...scope } }),
      this.db.itinerary.count({ where: { tenantId: auth.tenantId, ...scope } }),
      this.db.quotation.count({ where: { tenantId: auth.tenantId, ...(auth.branchId && !this.allBranches(auth) ? { itinerary: { branchId: auth.branchId } } : {}) } }),
      this.db.booking.count({ where: { tenantId: auth.tenantId, ...scope } }),
      this.db.booking.aggregate({ where: { tenantId: auth.tenantId, ...scope }, _sum: { total: true, paid: true, outstanding: true } }),
    ]);
    return { customers, enquiries, itineraries, quotations, bookings, revenue: revenue._sum };
  }

  async listCustomers(auth: AuthContext, query: ListQueryDto) {
    const page = Math.max(1, query.page); const pageSize = Math.min(100, Math.max(1, query.pageSize));
    const where: Prisma.CustomerWhereInput = { tenantId: auth.tenantId, deletedAt: null, ...(query.search ? { OR: [{ name: { contains: query.search, mode: 'insensitive' } }, { email: { contains: query.search, mode: 'insensitive' } }, { phone: { contains: query.search } }] } : {}) };
    const [data, total] = await this.db.$transaction([this.db.customer.findMany({ where, skip: (page - 1) * pageSize, take: pageSize, orderBy: { createdAt: 'desc' }, include: { _count: { select: { travellers: true, enquiries: true, bookings: true } } } }), this.db.customer.count({ where })]);
    return { data, meta: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) } };
  }

  getCustomer(auth: AuthContext, id: string) { return this.db.customer.findFirst({ where: { id, tenantId: auth.tenantId, deletedAt: null }, include: { travellers: true, enquiries: { orderBy: { createdAt: 'desc' }, take: 10 }, bookings: { orderBy: { createdAt: 'desc' }, take: 10 } } }).then((value) => value ?? Promise.reject(new NotFoundException('Customer not found'))); }

  async createCustomer(auth: AuthContext, dto: CreateCustomerDto) {
    const code = await this.nextNumber('CUS', auth.tenantId);
    const customer = await this.db.customer.create({ data: { tenantId: auth.tenantId, code, name: dto.name.trim(), email: dto.email?.trim().toLowerCase(), phone: dto.phone, whatsapp: dto.whatsapp, billingAddress: dto.billingAddress as Prisma.InputJsonValue, preferences: dto.preferences as Prisma.InputJsonValue } });
    await this.audit.record({ auth, action: 'CREATE', entity: 'Customer', entityId: customer.id, newValues: { code, name: customer.name } });
    return customer;
  }

  async updateCustomer(auth: AuthContext, id: string, dto: UpdateCustomerDto) {
    const existing = await this.db.customer.findFirst({ where: { id, tenantId: auth.tenantId, deletedAt: null } });
    if (!existing) throw new NotFoundException('Customer not found');
    const customer = await this.db.customer.update({ where: { id }, data: { name: dto.name?.trim(), email: dto.email?.trim().toLowerCase(), phone: dto.phone, whatsapp: dto.whatsapp, billingAddress: dto.billingAddress as Prisma.InputJsonValue, preferences: dto.preferences as Prisma.InputJsonValue } });
    await this.audit.record({ auth, action: 'UPDATE', entity: 'Customer', entityId: id, previousValues: { name: existing.name, email: existing.email }, newValues: { name: customer.name, email: customer.email } });
    return customer;
  }

  async archiveCustomer(auth: AuthContext, id: string) {
    const result = await this.db.customer.updateMany({ where: { id, tenantId: auth.tenantId, deletedAt: null }, data: { deletedAt: new Date() } });
    if (!result.count) throw new NotFoundException('Customer not found');
    await this.audit.record({ auth, action: 'ARCHIVE', entity: 'Customer', entityId: id });
    return { success: true };
  }

  async listTravellers(auth: AuthContext, query: ListQueryDto) {
    const page = Math.max(1, query.page); const pageSize = Math.min(100, Math.max(1, query.pageSize));
    const where: Prisma.TravellerWhereInput = { tenantId: auth.tenantId, ...(query.search ? { OR: [{ firstName: { contains: query.search, mode: 'insensitive' } }, { lastName: { contains: query.search, mode: 'insensitive' } }] } : {}) };
    const [data, total] = await this.db.$transaction([this.db.traveller.findMany({ where, skip: (page - 1) * pageSize, take: pageSize, orderBy: { lastName: 'asc' }, include: { customer: { select: { id: true, name: true } } } }), this.db.traveller.count({ where })]);
    return { data, meta: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) } };
  }

  getTraveller(auth: AuthContext, id: string) { return this.db.traveller.findFirst({ where: { id, tenantId: auth.tenantId }, include: { customer: true } }).then((value) => value ?? Promise.reject(new NotFoundException('Traveller not found'))); }

  async createTraveller(auth: AuthContext, dto: CreateTravellerDto) {
    await this.requireCustomer(auth, dto.customerId);
    return this.db.traveller.create({ data: { tenantId: auth.tenantId, customerId: dto.customerId, firstName: dto.firstName.trim(), lastName: dto.lastName.trim(), travellerType: dto.travellerType, dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : undefined, childAge: dto.childAge, gender: dto.gender, passportNumber: dto.passportNumber, dietaryPreference: dto.dietaryPreference, accessibilityNote: dto.accessibilityNote, emergencyContact: dto.emergencyContact as Prisma.InputJsonValue } });
  }

  async updateTraveller(auth: AuthContext, id: string, dto: UpdateTravellerDto) {
    const existing = await this.db.traveller.findFirst({ where: { id, tenantId: auth.tenantId } });
    if (!existing) throw new NotFoundException('Traveller not found');
    await this.requireCustomer(auth, dto.customerId);
    return this.db.traveller.update({ where: { id }, data: { customerId: dto.customerId, firstName: dto.firstName, lastName: dto.lastName, travellerType: dto.travellerType, dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : null, childAge: dto.childAge, gender: dto.gender, passportNumber: dto.passportNumber, dietaryPreference: dto.dietaryPreference, accessibilityNote: dto.accessibilityNote, emergencyContact: dto.emergencyContact as Prisma.InputJsonValue } });
  }

  async listEnquiries(auth: AuthContext, query: ListQueryDto) {
    const page = Math.max(1, query.page); const pageSize = Math.min(100, Math.max(1, query.pageSize));
    const where: Prisma.EnquiryWhereInput = { tenantId: auth.tenantId, ...this.branchScope(auth), ...(query.status ? { status: query.status } : {}), ...(query.search ? { OR: [{ number: { contains: query.search, mode: 'insensitive' } }, { customer: { name: { contains: query.search, mode: 'insensitive' } } }] } : {}) };
    const [data, total] = await this.db.$transaction([this.db.enquiry.findMany({ where, include: { customer: true, branch: true }, skip: (page - 1) * pageSize, take: pageSize, orderBy: { createdAt: 'desc' } }), this.db.enquiry.count({ where })]);
    return { data, meta: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) } };
  }

  getEnquiry(auth: AuthContext, id: string) { return this.db.enquiry.findFirst({ where: { id, tenantId: auth.tenantId, ...this.branchScope(auth) }, include: { customer: true, branch: true, itineraries: true } }).then((value) => value ?? Promise.reject(new NotFoundException('Enquiry not found'))); }

  async createEnquiry(auth: AuthContext, dto: CreateEnquiryDto) {
    await this.requireCustomer(auth, dto.customerId); await this.requireBranch(auth, dto.branchId);
    const number = await this.nextNumber('ENQ', auth.tenantId);
    const enquiry = await this.db.enquiry.create({ data: { tenantId: auth.tenantId, branchId: dto.branchId, customerId: dto.customerId, number, source: dto.source, priority: dto.priority ?? 'NORMAL', travelStartDate: dto.travelStartDate ? new Date(dto.travelStartDate) : undefined, travelEndDate: dto.travelEndDate ? new Date(dto.travelEndDate) : undefined, adults: dto.adults, children: dto.children ?? 0, infants: dto.infants ?? 0, destinationInterests: dto.destinationInterests ?? [], budget: dto.budget ? new Prisma.Decimal(dto.budget) : undefined, currency: dto.currency ?? 'INR', requirements: dto.requirements as Prisma.InputJsonValue, nextFollowUpAt: dto.nextFollowUpAt ? new Date(dto.nextFollowUpAt) : undefined } });
    await this.audit.record({ auth, action: 'CREATE', entity: 'Enquiry', entityId: enquiry.id, newValues: { number, customerId: dto.customerId } });
    return enquiry;
  }

  async updateEnquiry(auth: AuthContext, id: string, dto: UpdateEnquiryDto) {
    const existing = await this.db.enquiry.findFirst({ where: { id, tenantId: auth.tenantId, ...this.branchScope(auth) } });
    if (!existing) throw new NotFoundException('Enquiry not found');
    await this.requireCustomer(auth, dto.customerId); await this.requireBranch(auth, dto.branchId);
    if (dto.assignedUserId) { const user = await this.db.user.findFirst({ where: { id: dto.assignedUserId, tenantId: auth.tenantId } }); if (!user) throw new NotFoundException('Assigned user not found'); }
    const enquiry = await this.db.enquiry.update({ where: { id }, data: { branchId: dto.branchId, customerId: dto.customerId, source: dto.source, priority: dto.priority, travelStartDate: dto.travelStartDate ? new Date(dto.travelStartDate) : null, travelEndDate: dto.travelEndDate ? new Date(dto.travelEndDate) : null, adults: dto.adults, children: dto.children ?? 0, infants: dto.infants ?? 0, destinationInterests: dto.destinationInterests ?? [], budget: dto.budget ? new Prisma.Decimal(dto.budget) : null, currency: dto.currency ?? 'INR', requirements: dto.requirements as Prisma.InputJsonValue, nextFollowUpAt: dto.nextFollowUpAt ? new Date(dto.nextFollowUpAt) : null, assignedUserId: dto.assignedUserId, status: dto.status } });
    await this.audit.record({ auth, action: dto.status && dto.status !== existing.status ? 'STATUS_CHANGE' : 'UPDATE', entity: 'Enquiry', entityId: id, previousValues: { status: existing.status }, newValues: { status: enquiry.status } });
    return enquiry;
  }

  async listItineraries(auth: AuthContext, query: ListQueryDto) {
    const page = Math.max(1, query.page); const pageSize = Math.min(100, Math.max(1, query.pageSize));
    const where: Prisma.ItineraryWhereInput = { tenantId: auth.tenantId, ...this.branchScope(auth), ...(query.search ? { OR: [{ number: { contains: query.search, mode: 'insensitive' } }, { title: { contains: query.search, mode: 'insensitive' } }] } : {}) };
    const [data, total] = await this.db.$transaction([this.db.itinerary.findMany({ where, include: { customer: true, _count: { select: { days: true, services: true, quotations: true } } }, skip: (page - 1) * pageSize, take: pageSize, orderBy: { createdAt: 'desc' } }), this.db.itinerary.count({ where })]);
    return { data, meta: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) } };
  }

  async createItinerary(auth: AuthContext, dto: CreateItineraryDto) {
    await this.requireCustomer(auth, dto.customerId); await this.requireBranch(auth, dto.branchId); if (dto.enquiryId) await this.requireEnquiry(auth, dto.enquiryId);
    const number = await this.nextNumber('ITI', auth.tenantId);
    const itinerary = await this.db.itinerary.create({ data: { tenantId: auth.tenantId, branchId: dto.branchId, customerId: dto.customerId, enquiryId: dto.enquiryId, number, title: dto.title, startDate: new Date(dto.startDate), endDate: new Date(dto.endDate), status: 'BUILDING' } });
    await this.audit.record({ auth, action: 'CREATE', entity: 'Itinerary', entityId: itinerary.id, newValues: { number } });
    return itinerary;
  }

  getItinerary(auth: AuthContext, id: string) { return this.db.itinerary.findFirst({ where: { id, tenantId: auth.tenantId, ...this.branchScope(auth) }, include: { customer: true, days: { orderBy: { dayNumber: 'asc' }, include: { timeline: { orderBy: { sequenceKey: 'asc' } } } }, services: { orderBy: { serviceDate: 'asc' } }, quotations: { orderBy: { createdAt: 'desc' } } } }).then((value) => value ?? Promise.reject(new NotFoundException('Itinerary not found'))); }

  async addDay(auth: AuthContext, itineraryId: string, dto: CreateDayDto) {
    await this.requireItinerary(auth, itineraryId);
    return this.db.itineraryDay.upsert({ where: { itineraryId_dayNumber: { itineraryId, dayNumber: dto.dayNumber } }, create: { tenantId: auth.tenantId, itineraryId, dayNumber: dto.dayNumber, date: new Date(dto.date), title: dto.title, startCity: dto.startCity, endCity: dto.endCity, overnightCity: dto.overnightCity, notes: dto.notes }, update: { date: new Date(dto.date), title: dto.title, startCity: dto.startCity, endCity: dto.endCity, overnightCity: dto.overnightCity, notes: dto.notes } });
  }

  async addTimeline(auth: AuthContext, dayId: string, dto: CreateTimelineDto) {
    const day = await this.db.itineraryDay.findFirst({ where: { id: dayId, tenantId: auth.tenantId }, include: { itinerary: true } }); if (!day || !this.canBranch(auth, day.itinerary.branchId)) throw new NotFoundException('Itinerary day not found');
    return this.db.timelineItem.upsert({ where: { dayId_sequenceKey: { dayId, sequenceKey: String(dto.sequence).padStart(8, '0') } }, create: { tenantId: auth.tenantId, dayId, type: dto.type, title: dto.title, sequenceKey: String(dto.sequence).padStart(8, '0'), startAt: dto.startAt ? new Date(dto.startAt) : undefined, endAt: dto.endAt ? new Date(dto.endAt) : undefined, location: dto.location, metadata: dto.metadata as Prisma.InputJsonValue }, update: { type: dto.type, title: dto.title, startAt: dto.startAt ? new Date(dto.startAt) : null, endAt: dto.endAt ? new Date(dto.endAt) : null, location: dto.location, metadata: dto.metadata as Prisma.InputJsonValue } });
  }

  async addService(auth: AuthContext, itineraryId: string, dto: CreateServiceDto) {
    const itinerary = await this.requireItinerary(auth, itineraryId);
    if (dto.supplierId) { const supplier = await this.db.supplier.findFirst({ where: { id: dto.supplierId, tenantId: auth.tenantId } }); if (!supplier) throw new NotFoundException('Supplier not found'); }
    const quantity = new Prisma.Decimal(dto.quantity); const unitCost = new Prisma.Decimal(dto.unitCost); const supplierTax = new Prisma.Decimal(dto.supplierTax ?? '0'); const discount = new Prisma.Decimal(dto.discount ?? '0'); const markupValue = new Prisma.Decimal(dto.markupValue ?? '0');
    const base = quantity.mul(unitCost); const landedCost = base.add(supplierTax); const afterDiscount = landedCost.sub(discount);
    const markupType = dto.markupType ?? 'FIXED';
    const markupAmount = markupType === 'PERCENTAGE' ? afterDiscount.mul(markupValue).div(100) : markupValue.mul(markupType === 'PER_BOOKING' ? 1 : quantity);
    const customerTax = new Prisma.Decimal(dto.customerTax ?? '0'); const sellingPrice = afterDiscount.add(markupAmount).add(customerTax); const profit = sellingPrice.sub(landedCost).sub(customerTax); const margin = sellingPrice.eq(0) ? new Prisma.Decimal(0) : profit.div(sellingPrice).mul(100);
    const service = await this.db.itineraryService.upsert({ where: { itineraryId_canonicalKey: { itineraryId, canonicalKey: dto.canonicalKey } }, create: { tenantId: auth.tenantId, itineraryId, supplierId: dto.supplierId, serviceType: dto.serviceType, canonicalKey: dto.canonicalKey, serviceDate: new Date(dto.serviceDate), description: dto.description, quantity, unitCost, supplierTax, landedCost, markupType, markupValue, markupAmount, discount, customerTax, sellingPrice, profit, margin, calculationExplanation: { base: base.toFixed(2), landedCost: landedCost.toFixed(2), markupType, markupValue: markupValue.toFixed(2), markupAmount: markupAmount.toFixed(2), discount: discount.toFixed(2), customerTax: customerTax.toFixed(2) } }, update: { supplierId: dto.supplierId, serviceType: dto.serviceType, serviceDate: new Date(dto.serviceDate), description: dto.description, quantity, unitCost, supplierTax, landedCost, markupType, markupValue, markupAmount, discount, customerTax, sellingPrice, profit, margin, calculationExplanation: { base: base.toFixed(2), landedCost: landedCost.toFixed(2), markupType, markupValue: markupValue.toFixed(2), markupAmount: markupAmount.toFixed(2), discount: discount.toFixed(2), customerTax: customerTax.toFixed(2) } } });
    await this.audit.record({ auth, action: 'UPSERT', entity: 'ItineraryService', entityId: service.id, newValues: { itineraryId, canonicalKey: dto.canonicalKey, sellingPrice: sellingPrice.toFixed(2) } });
    return { ...service, itineraryNumber: itinerary.number };
  }

  async costItinerary(auth: AuthContext, id: string) {
    await this.requireItinerary(auth, id); const services = await this.db.itineraryService.findMany({ where: { tenantId: auth.tenantId, itineraryId: id }, orderBy: { serviceDate: 'asc' } });
    const subtotal = services.reduce((sum, service) => sum.add(service.sellingPrice.sub(service.customerTax)), new Prisma.Decimal(0)); const tax = services.reduce((sum, service) => sum.add(service.customerTax), new Prisma.Decimal(0));
    return { subtotal: subtotal.toFixed(2), tax: tax.toFixed(2), total: subtotal.add(tax).toFixed(2), profit: services.reduce((sum, service) => sum.add(service.profit), new Prisma.Decimal(0)).toFixed(2), lines: services };
  }

  async listQuotations(auth: AuthContext, query: ListQueryDto) {
    const page = Math.max(1, query.page); const pageSize = Math.min(100, Math.max(1, query.pageSize));
    const where: Prisma.QuotationWhereInput = { tenantId: auth.tenantId, ...(auth.branchId && !this.allBranches(auth) ? { itinerary: { branchId: auth.branchId } } : {}), ...(query.search ? { OR: [{ number: { contains: query.search, mode: 'insensitive' } }, { itinerary: { title: { contains: query.search, mode: 'insensitive' } } }] } : {}) };
    const [data, total] = await this.db.$transaction([
      this.db.quotation.findMany({ where, skip: (page - 1) * pageSize, take: pageSize, include: { itinerary: { include: { customer: true } } }, orderBy: { createdAt: 'desc' } }),
      this.db.quotation.count({ where }),
    ]);
    return { data, meta: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) } };
  }

  async createQuotation(auth: AuthContext, dto: CreateQuotationDto) {
    const itinerary = await this.requireItinerary(auth, dto.itineraryId);
    const totals = await this.costItinerary(auth, dto.itineraryId);
    const validUntil = new Date(dto.validUntil);
    if (validUntil <= new Date()) throw new ConflictException('Quotation validUntil must be in the future');
    const number = await this.nextNumber('QUO', auth.tenantId);
    const quotation = await this.db.quotation.create({ data: { tenantId: auth.tenantId, itineraryId: dto.itineraryId, number, subtotal: new Prisma.Decimal(totals.subtotal), tax: new Prisma.Decimal(totals.tax), total: new Prisma.Decimal(totals.total), validUntil, publicToken: randomBytes(32).toString('hex'), status: QuotationStatus.DRAFT } });
    await this.audit.record({ auth, action: 'CREATE', entity: 'Quotation', entityId: quotation.id, newValues: { number, total: quotation.total.toFixed(2) } });
    return { ...quotation, customerName: (await this.db.customer.findUnique({ where: { id: itinerary.customerId } }))?.name };
  }

  async approveQuotation(auth: AuthContext, id: string) { const quotation = await this.db.quotation.findFirst({ where: { id, tenantId: auth.tenantId }, include: { itinerary: true } }); if (!quotation || !this.canBranch(auth, quotation.itinerary.branchId)) throw new NotFoundException('Quotation not found'); const result = await this.db.quotation.update({ where: { id }, data: { status: QuotationStatus.APPROVED } }); await this.audit.record({ auth, action: 'APPROVE', entity: 'Quotation', entityId: id }); return result; }

  async publicQuotation(token: string) {
    const quotation = await this.db.quotation.findUnique({ where: { publicToken: token }, include: { itinerary: { include: { customer: true, days: { orderBy: { dayNumber: 'asc' } }, services: { orderBy: { serviceDate: 'asc' } } } } } });
    if (!quotation) throw new NotFoundException('Quotation not found');
    const terminalStatuses: QuotationStatus[] = [QuotationStatus.ACCEPTED, QuotationStatus.CONVERTED];
    if (quotation.validUntil <= new Date() && !terminalStatuses.includes(quotation.status)) {
      return this.db.quotation.update({ where: { id: quotation.id }, data: { status: QuotationStatus.EXPIRED }, include: { itinerary: { include: { customer: true, days: { orderBy: { dayNumber: 'asc' } }, services: { orderBy: { serviceDate: 'asc' } } } } } });
    }
    const viewable: QuotationStatus[] = [QuotationStatus.SENT, QuotationStatus.APPROVED];
    if (viewable.includes(quotation.status)) await this.db.quotation.update({ where: { id: quotation.id }, data: { status: QuotationStatus.VIEWED } });
    return quotation;
  }

  async acceptQuotation(token: string, key: string) {
    try {
      return await this.db.$transaction(async (tx) => {
        const quotation = await tx.quotation.findUnique({ where: { publicToken: token }, include: { itinerary: true } });
        if (!quotation) throw new NotFoundException('Quotation not found');
        const existing = await tx.booking.findUnique({ where: { quotationId: quotation.id } });
        if (existing) {
          if (quotation.acceptanceKey !== key) throw new ConflictException('Quotation already accepted');
          return existing;
        }
        if (quotation.validUntil <= new Date()) {
          await tx.quotation.update({ where: { id: quotation.id }, data: { status: QuotationStatus.EXPIRED } });
          throw new ConflictException('Quotation has expired');
        }
        const acceptable: QuotationStatus[] = [QuotationStatus.APPROVED, QuotationStatus.SENT, QuotationStatus.VIEWED];
        if (!acceptable.includes(quotation.status)) throw new ConflictException('Quotation is not ready for acceptance');
        const bookingNumber = await this.nextNumber('BKG', quotation.tenantId, tx);
        await tx.quotation.update({ where: { id: quotation.id }, data: { status: QuotationStatus.ACCEPTED, acceptedAt: new Date(), acceptanceKey: key } });
        const booking = await tx.booking.create({ data: { tenantId: quotation.tenantId, branchId: quotation.itinerary.branchId, customerId: quotation.itinerary.customerId, quotationId: quotation.id, number: bookingNumber, status: BookingStatus.AWAITING_ADVANCE, total: quotation.total, outstanding: quotation.total } });
        await tx.operationTask.createMany({ data: ['Collect advance', 'Confirm hotel', 'Confirm vehicle', 'Confirm activity', 'Assign driver', 'Generate voucher', 'Send final documents'].map((title) => ({ tenantId: quotation.tenantId, bookingId: booking.id, title, description: `Automatically generated for ${booking.number}`, department: title.includes('advance') ? 'FINANCE' : 'OPERATIONS', autoCreated: true })) });
        return booking;
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const quotation = await this.db.quotation.findUnique({ where: { publicToken: token } });
        if (quotation) {
          const booking = await this.db.booking.findUnique({ where: { quotationId: quotation.id } });
          if (booking) return booking;
        }
      }
      throw error;
    }
  }

  async listBookings(auth: AuthContext, query: ListQueryDto) {
    const page = Math.max(1, query.page); const pageSize = Math.min(100, Math.max(1, query.pageSize));
    const where: Prisma.BookingWhereInput = { tenantId: auth.tenantId, ...this.branchScope(auth), ...(query.search ? { OR: [{ number: { contains: query.search, mode: 'insensitive' } }, { customer: { name: { contains: query.search, mode: 'insensitive' } } }] } : {}) };
    const [data, total] = await this.db.$transaction([
      this.db.booking.findMany({ where, skip: (page - 1) * pageSize, take: pageSize, include: { customer: true, quotation: true, payments: true, tasks: true }, orderBy: { createdAt: 'desc' } }),
      this.db.booking.count({ where }),
    ]);
    return { data, meta: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) } };
  }
  getBooking(auth: AuthContext, id: string) { return this.db.booking.findFirst({ where: { id, tenantId: auth.tenantId, ...this.branchScope(auth) }, include: { customer: true, quotation: { include: { itinerary: true } }, payments: true, tasks: true } }).then((value) => value ?? Promise.reject(new NotFoundException('Booking not found'))); }

  async recordPayment(auth: AuthContext, bookingId: string, dto: RecordPaymentDto) { const existing = await this.db.payment.findUnique({ where: { idempotencyKey: dto.idempotencyKey } }); if (existing) { if (existing.tenantId !== auth.tenantId) throw new NotFoundException('Payment not found'); return existing; } const result = await this.db.$transaction(async (tx) => { const booking = await tx.booking.findFirst({ where: { id: bookingId, tenantId: auth.tenantId, ...this.branchScope(auth) } }); if (!booking) throw new NotFoundException('Booking not found'); const amount = new Prisma.Decimal(dto.amount); if (amount.lte(0) || amount.gt(booking.outstanding)) throw new ConflictException('Payment must be greater than zero and not exceed outstanding'); return tx.payment.create({ data: { tenantId: auth.tenantId, bookingId, amount, mode: dto.mode, reference: dto.reference, idempotencyKey: dto.idempotencyKey, status: PaymentStatus.PENDING } }); }); await this.audit.record({ auth, action: 'CREATE', entity: 'Payment', entityId: result.id, newValues: { status: 'PENDING', amount: result.amount.toFixed(2) } }); return result; }

  async verifyPayment(auth: AuthContext, paymentId: string) { const result = await this.db.$transaction(async (tx) => { const payment = await tx.payment.findFirst({ where: { id: paymentId, tenantId: auth.tenantId }, include: { booking: true } }); if (!payment) throw new NotFoundException('Payment not found'); if (payment.status === PaymentStatus.VERIFIED) return payment; if (payment.status !== PaymentStatus.PENDING && payment.status !== PaymentStatus.CREATED) throw new ConflictException('Payment cannot be verified from its current status'); const paid = payment.booking.paid.add(payment.amount); const outstanding = payment.booking.total.sub(paid); await tx.booking.update({ where: { id: payment.bookingId }, data: { paid, outstanding, status: outstanding.eq(0) ? BookingStatus.READY_FOR_CONFIRMATION : BookingStatus.PARTIALLY_PAID } }); return tx.payment.update({ where: { id: payment.id }, data: { status: PaymentStatus.VERIFIED, verifiedAt: new Date(), verifiedById: auth.userId } }); }); await this.audit.record({ auth, action: 'VERIFY', entity: 'Payment', entityId: paymentId }); return result; }

  async listTasks(auth: AuthContext, query: ListQueryDto) {
    const page = Math.max(1, query.page); const pageSize = Math.min(100, Math.max(1, query.pageSize));
    const where: Prisma.OperationTaskWhereInput = { tenantId: auth.tenantId, ...(query.status ? { status: query.status as TaskStatus } : {}), ...(auth.branchId && !this.allBranches(auth) ? { booking: { branchId: auth.branchId } } : {}) };
    const [data, total] = await this.db.$transaction([
      this.db.operationTask.findMany({ where, skip: (page - 1) * pageSize, take: pageSize, include: { booking: { include: { customer: true } } }, orderBy: [{ status: 'asc' }, { dueAt: 'asc' }] }),
      this.db.operationTask.count({ where }),
    ]);
    return { data, meta: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) } };
  }
  async completeTask(auth: AuthContext, id: string, notes?: string) { const task = await this.db.operationTask.findFirst({ where: { id, tenantId: auth.tenantId, ...(auth.branchId && !this.allBranches(auth) ? { booking: { branchId: auth.branchId } } : {}) } }); if (!task) throw new NotFoundException('Task not found'); const result = await this.db.operationTask.update({ where: { id }, data: { status: TaskStatus.COMPLETED, description: notes ? `${task.description ?? ''}\n${notes}`.trim() : task.description } }); await this.audit.record({ auth, action: 'COMPLETE', entity: 'OperationTask', entityId: id, reason: notes }); return result; }
  listAudit(auth: AuthContext) { return this.db.auditLog.findMany({ where: { tenantId: auth.tenantId }, orderBy: { timestamp: 'desc' }, take: 200 }); }

  private async nextNumber(prefix: string, tenantId: string, db: PrismaService | Prisma.TransactionClient = this.db) {
    const year = new Date().getFullYear();
    const rows = await db.$queryRaw<{ value: number }[]>(Prisma.sql`
      INSERT INTO "NumberSequence" ("id", "tenantId", "prefix", "year", "value", "createdAt", "updatedAt")
      VALUES (${randomUUID()}::uuid, ${tenantId}::uuid, ${prefix}, ${year}, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      ON CONFLICT ("tenantId", "prefix", "year")
      DO UPDATE SET "value" = "NumberSequence"."value" + 1, "updatedAt" = CURRENT_TIMESTAMP
      RETURNING "value"
    `);
    return `${prefix}-${year}-${String(rows[0]?.value ?? 1).padStart(5, '0')}`;
  }
  private async requireCustomer(auth: AuthContext, id: string) { const value = await this.db.customer.findFirst({ where: { id, tenantId: auth.tenantId, deletedAt: null } }); if (!value) throw new NotFoundException('Customer not found'); return value; }
  private async requireBranch(auth: AuthContext, id: string) { const value = await this.db.branch.findFirst({ where: { id, tenantId: auth.tenantId } }); if (!value || !this.canBranch(auth, id)) throw new ForbiddenException('Branch access denied'); return value; }
  private async requireEnquiry(auth: AuthContext, id: string) { const value = await this.db.enquiry.findFirst({ where: { id, tenantId: auth.tenantId, ...this.branchScope(auth) } }); if (!value) throw new NotFoundException('Enquiry not found'); return value; }
  private async requireItinerary(auth: AuthContext, id: string) { const value = await this.db.itinerary.findFirst({ where: { id, tenantId: auth.tenantId, ...this.branchScope(auth) } }); if (!value) throw new NotFoundException('Itinerary not found'); return value; }
  private branchScope(auth: AuthContext): { branchId?: string } { return auth.branchId && !this.allBranches(auth) ? { branchId: auth.branchId } : {}; }
  private allBranches(auth: AuthContext) { return auth.permissions.includes('*') || auth.permissions.includes('branch.read.all') || auth.permissions.includes('branch.manage.all'); }
  private canBranch(auth: AuthContext, branchId: string) { return !auth.branchId || this.allBranches(auth) || auth.branchId === branchId; }
}
