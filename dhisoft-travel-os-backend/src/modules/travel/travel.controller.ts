import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuthContext, AuthGuard, CsrfGuard, CurrentAuth, PermissionGuard, RequirePermissions } from '../../common/auth';
import { CreateCustomerDto, CreateDayDto, CreateEnquiryDto, CreateItineraryDto, CreateQuotationDto, CreateServiceDto, CreateTimelineDto, CreateTravellerDto, ListQueryDto, RecordPaymentDto, CompleteTaskDto, UpdateCustomerDto, UpdateEnquiryDto, UpdateTravellerDto } from './travel.dto';
import { TravelService } from './travel.service';

@ApiTags('travel-os')
@Controller()
@UseGuards(AuthGuard, PermissionGuard, CsrfGuard)
export class TravelController {
  constructor(private readonly service: TravelService) {}
  @Get('dashboard') dashboard(@CurrentAuth() auth: AuthContext) { return this.service.dashboard(auth); }

  @Get('customers') customers(@CurrentAuth() auth: AuthContext, @Query() query: ListQueryDto) { return this.service.listCustomers(auth, query); }
  @Get('customers/:id') customer(@CurrentAuth() auth: AuthContext, @Param('id') id: string) { return this.service.getCustomer(auth, id); }
  @Post('customers') @RequirePermissions('customer.manage') createCustomer(@CurrentAuth() auth: AuthContext, @Body() dto: CreateCustomerDto) { return this.service.createCustomer(auth, dto); }
  @Patch('customers/:id') @RequirePermissions('customer.manage') updateCustomer(@CurrentAuth() auth: AuthContext, @Param('id') id: string, @Body() dto: UpdateCustomerDto) { return this.service.updateCustomer(auth, id, dto); }
  @Post('customers/:id/archive') @RequirePermissions('customer.manage') archiveCustomer(@CurrentAuth() auth: AuthContext, @Param('id') id: string) { return this.service.archiveCustomer(auth, id); }

  @Get('travellers') travellers(@CurrentAuth() auth: AuthContext, @Query() query: ListQueryDto) { return this.service.listTravellers(auth, query); }
  @Get('travellers/:id') traveller(@CurrentAuth() auth: AuthContext, @Param('id') id: string) { return this.service.getTraveller(auth, id); }
  @Post('travellers') @RequirePermissions('traveller.manage') createTraveller(@CurrentAuth() auth: AuthContext, @Body() dto: CreateTravellerDto) { return this.service.createTraveller(auth, dto); }
  @Patch('travellers/:id') @RequirePermissions('traveller.manage') updateTraveller(@CurrentAuth() auth: AuthContext, @Param('id') id: string, @Body() dto: UpdateTravellerDto) { return this.service.updateTraveller(auth, id, dto); }

  @Get('enquiries') enquiries(@CurrentAuth() auth: AuthContext, @Query() query: ListQueryDto) { return this.service.listEnquiries(auth, query); }
  @Get('enquiries/:id') enquiry(@CurrentAuth() auth: AuthContext, @Param('id') id: string) { return this.service.getEnquiry(auth, id); }
  @Post('enquiries') @RequirePermissions('enquiry.manage') createEnquiry(@CurrentAuth() auth: AuthContext, @Body() dto: CreateEnquiryDto) { return this.service.createEnquiry(auth, dto); }
  @Patch('enquiries/:id') @RequirePermissions('enquiry.manage') updateEnquiry(@CurrentAuth() auth: AuthContext, @Param('id') id: string, @Body() dto: UpdateEnquiryDto) { return this.service.updateEnquiry(auth, id, dto); }

  @Get('itineraries') itineraries(@CurrentAuth() auth: AuthContext, @Query() query: ListQueryDto) { return this.service.listItineraries(auth, query); }
  @Get('itineraries/:id') itinerary(@CurrentAuth() auth: AuthContext, @Param('id') id: string) { return this.service.getItinerary(auth, id); }
  @Post('itineraries') @RequirePermissions('itinerary.manage') createItinerary(@CurrentAuth() auth: AuthContext, @Body() dto: CreateItineraryDto) { return this.service.createItinerary(auth, dto); }
  @Post('itineraries/:id/days') @RequirePermissions('itinerary.manage') addDay(@CurrentAuth() auth: AuthContext, @Param('id') id: string, @Body() dto: CreateDayDto) { return this.service.addDay(auth, id, dto); }
  @Post('itinerary-days/:id/timeline') @RequirePermissions('itinerary.manage') addTimeline(@CurrentAuth() auth: AuthContext, @Param('id') id: string, @Body() dto: CreateTimelineDto) { return this.service.addTimeline(auth, id, dto); }
  @Post('itineraries/:id/services') @RequirePermissions('itinerary.manage') addService(@CurrentAuth() auth: AuthContext, @Param('id') id: string, @Body() dto: CreateServiceDto) { return this.service.addService(auth, id, dto); }
  @Get('itineraries/:id/cost') cost(@CurrentAuth() auth: AuthContext, @Param('id') id: string) { return this.service.costItinerary(auth, id); }

  @Get('quotations') quotations(@CurrentAuth() auth: AuthContext, @Query() query: ListQueryDto) { return this.service.listQuotations(auth, query); }
  @Post('quotations') @RequirePermissions('quotation.manage') quotation(@CurrentAuth() auth: AuthContext, @Body() dto: CreateQuotationDto) { return this.service.createQuotation(auth, dto); }
  @Post('quotations/:id/approve') @RequirePermissions('quotation.approve') approve(@CurrentAuth() auth: AuthContext, @Param('id') id: string) { return this.service.approveQuotation(auth, id); }

  @Get('bookings') bookings(@CurrentAuth() auth: AuthContext, @Query() query: ListQueryDto) { return this.service.listBookings(auth, query); }
  @Get('bookings/:id') booking(@CurrentAuth() auth: AuthContext, @Param('id') id: string) { return this.service.getBooking(auth, id); }
  @Post('bookings/:id/payments') @RequirePermissions('payment.record') payment(@CurrentAuth() auth: AuthContext, @Param('id') id: string, @Body() dto: RecordPaymentDto) { return this.service.recordPayment(auth, id, dto); }
  @Post('payments/:id/verify') @RequirePermissions('payment.verify') verifyPayment(@CurrentAuth() auth: AuthContext, @Param('id') id: string) { return this.service.verifyPayment(auth, id); }

  @Get('tasks') tasks(@CurrentAuth() auth: AuthContext, @Query() query: ListQueryDto) { return this.service.listTasks(auth, query); }
  @Post('tasks/:id/complete') @RequirePermissions('task.manage') completeTask(@CurrentAuth() auth: AuthContext, @Param('id') id: string, @Body() dto: CompleteTaskDto) { return this.service.completeTask(auth, id, dto.completionNotes); }
  @Get('audit') audit(@CurrentAuth() auth: AuthContext) { return this.service.listAudit(auth); }
}

@ApiTags('public')
@Controller('public/quotations')
export class PublicQuotationController {
  constructor(private readonly service: TravelService) {}
  @Get(':token') quotation(@Param('token') token: string) { return this.service.publicQuotation(token); }
  @Post(':token/accept') accept(@Param('token') token: string, @Body() dto: import('./travel.dto').AcceptQuotationDto) { return this.service.acceptQuotation(token, dto.idempotencyKey); }
}
