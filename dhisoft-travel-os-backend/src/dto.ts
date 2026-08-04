import { IsArray, IsDateString, IsEmail, IsEnum, IsInt, IsNumberString, IsOptional, IsString, IsUUID, Min } from 'class-validator'; import { EnquiryStatus, ServiceType } from '@prisma/client';
export class LoginDto{@IsEmail() email!:string; @IsString() password!:string}
export class CreateCustomerDto{@IsString() name!:string; @IsOptional() @IsEmail() email?:string; @IsOptional() @IsString() phone?:string}
export class CreateEnquiryDto{@IsUUID() branchId!:string; @IsUUID() customerId!:string; @IsOptional() @IsString() source?:string; @IsOptional() @IsDateString() travelStartDate?:string; @IsOptional() @IsDateString() travelEndDate?:string; @IsInt() @Min(1) adults!:number; @IsOptional() @IsInt() children?:number; @IsOptional() @IsArray() destinationInterests?:string[]; @IsOptional() @IsNumberString() budget?:string}
export class UpdateEnquiryStatusDto{@IsEnum(EnquiryStatus) status!:EnquiryStatus}
export class CreateItineraryDto{@IsUUID() branchId!:string; @IsUUID() customerId!:string; @IsOptional() @IsUUID() enquiryId?:string; @IsString() title!:string; @IsDateString() startDate!:string; @IsDateString() endDate!:string}
export class AddServiceDto{@IsEnum(ServiceType) serviceType!:ServiceType; @IsString() canonicalKey!:string; @IsDateString() serviceDate!:string; @IsString() description!:string; @IsNumberString() quantity!:string; @IsNumberString() unitCost!:string; @IsOptional() @IsNumberString() supplierTax?:string; @IsOptional() @IsNumberString() markupAmount?:string; @IsOptional() @IsNumberString() customerTax?:string}
export class CreateQuotationDto{@IsUUID() itineraryId!:string; @IsDateString() validUntil!:string}
export class AcceptQuotationDto{@IsString() idempotencyKey!:string}
export class RecordPaymentDto{@IsNumberString() amount!:string; @IsString() mode!:string; @IsString() idempotencyKey!:string; @IsOptional() @IsString() reference?:string}
