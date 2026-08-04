import { IsEmail, IsString, Matches, MinLength } from 'class-validator';

export class LoginDto { @IsString() @MinLength(2) tenantSlug!: string; @IsEmail() email!: string; @IsString() @MinLength(8) password!: string; }
export class ForgotPasswordDto { @IsString() @MinLength(2) tenantSlug!: string; @IsEmail() email!: string; }
export class ResetPasswordDto { @IsString() token!: string; @IsString() @MinLength(12) @Matches(/[A-Z]/) @Matches(/[a-z]/) @Matches(/[0-9]/) password!: string; }
