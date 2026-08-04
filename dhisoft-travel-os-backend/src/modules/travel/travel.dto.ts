import { IsArray, IsDateString, IsEnum, IsIn, IsInt, IsNumberString, IsObject, IsOptional, IsString, IsUUID, Min } from 'class-validator';
import { EnquiryStatus, ServiceType } from '@prisma/client';

export class ListQueryDto {
  @IsOptional() @IsInt() @Min(1) page = 1;
  @IsOptional() @IsInt() @Min(1) pageSize = 20;
  @IsOptional() @IsString() search?: string;
  @IsOptional() @IsEnum(EnquiryStatus) status?: EnquiryStatus;
}

export class CreateCustomerDto {
  @IsString() name!: string;
  @IsOptional() @IsString() @IsNumberString() phone?: string;
  @IsOptional() @IsString() email?: string;
  @IsOptional() @IsString() whatsapp?: string;
  @IsOptional() @IsObject() billingAddress?: Record<string, unknown>;
  @IsOptional() @IsObject() preferences?: Record<string, unknown>;
}

export class UpdateCustomerDto extends CreateCustomerDto {}
export class CreateTravellerDto {
  @IsUUID() customerId!: string;
  @IsString() firstName!: string;
  @IsString() lastName!: string;
  @IsString() @IsIn(['ADULT', 'CHILD', 'INFANT']) travellerType!: string;
  @IsOptional() @IsDateString() dateOfBirth?: string;
  @IsOptional() @IsInt() @Min(0) childAge?: number;
  @IsOptional() @IsString() gender?: string;
  @IsOptional() @IsString() passportNumber?: string;
  @IsOptional() @IsString() dietaryPreference?: string;
  @IsOptional() @IsString() accessibilityNote?: string;
  @IsOptional() @IsObject() emergencyContact?: Record<string, unknown>;
}
export class UpdateTravellerDto extends CreateTravellerDto {}

export class CreateEnquiryDto {
  @IsUUID() branchId!: string;
  @IsUUID() customerId!: string;
  @IsOptional() @IsString() source?: string;
  @IsOptional() @IsString() priority?: string;
  @IsOptional() @IsDateString() travelStartDate?: string;
  @IsOptional() @IsDateString() travelEndDate?: string;
  @IsInt() @Min(1) adults!: number;
  @IsOptional() @IsInt() @Min(0) children?: number;
  @IsOptional() @IsInt() @Min(0) infants?: number;
  @IsOptional() @IsArray() destinationInterests?: string[];
  @IsOptional() @IsNumberString() budget?: string;
  @IsOptional() @IsString() currency?: string;
  @IsOptional() @IsObject() requirements?: Record<string, unknown>;
  @IsOptional() @IsDateString() nextFollowUpAt?: string;
}
export class UpdateEnquiryDto extends CreateEnquiryDto {
  @IsOptional() @IsEnum(EnquiryStatus) status?: EnquiryStatus;
  @IsOptional() @IsUUID() assignedUserId?: string;
}

export class CreateItineraryDto {
  @IsUUID() branchId!: string;
  @IsUUID() customerId!: string;
  @IsOptional() @IsUUID() enquiryId?: string;
  @IsString() title!: string;
  @IsDateString() startDate!: string;
  @IsDateString() endDate!: string;
}
export class CreateDayDto { @IsInt() @Min(1) dayNumber!: number; @IsDateString() date!: string; @IsString() title!: string; @IsString() startCity!: string; @IsString() endCity!: string; @IsOptional() @IsString() overnightCity?: string; @IsOptional() @IsString() notes?: string; }
export class CreateTimelineDto { @IsString() type!: string; @IsString() title!: string; @IsInt() @Min(0) sequence!: number; @IsOptional() @IsDateString() startAt?: string; @IsOptional() @IsDateString() endAt?: string; @IsOptional() @IsString() location?: string; @IsOptional() @IsObject() metadata?: Record<string, unknown>; }
export class CreateServiceDto {
  @IsEnum(ServiceType) serviceType!: ServiceType;
  @IsString() canonicalKey!: string;
  @IsDateString() serviceDate!: string;
  @IsString() description!: string;
  @IsNumberString() quantity!: string;
  @IsNumberString() unitCost!: string;
  @IsOptional() @IsNumberString() supplierTax?: string;
  @IsOptional() @IsIn(['FIXED', 'PERCENTAGE', 'PER_PERSON', 'PER_ROOM', 'PER_VEHICLE', 'PER_BOOKING']) markupType?: string;
  @IsOptional() @IsNumberString() markupValue?: string;
  @IsOptional() @IsNumberString() discount?: string;
  @IsOptional() @IsNumberString() customerTax?: string;
  @IsOptional() @IsUUID() supplierId?: string;
}
export class CreateQuotationDto { @IsUUID() itineraryId!: string; @IsDateString() validUntil!: string; @IsOptional() @IsString() terms?: string; @IsOptional() @IsString() inclusions?: string; @IsOptional() @IsString() exclusions?: string; }
export class AcceptQuotationDto { @IsString() idempotencyKey!: string; }
export class RecordPaymentDto { @IsNumberString() amount!: string; @IsString() mode!: string; @IsString() idempotencyKey!: string; @IsOptional() @IsString() reference?: string; }
export class CompleteTaskDto { @IsOptional() @IsString() completionNotes?: string; }
