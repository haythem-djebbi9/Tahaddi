import { IsDateString, IsIn, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength, IsEmail, IsBoolean } from 'class-validator';
import { CONSULT_CATEGORIES } from './community.entities';

export class ReviewDto {
  @IsInt() @Min(1) @Max(5)
  rating: number;

  @IsString() @MinLength(10, { message: 'اكتب رأيك في جملة على الأقل (10 أحرف)' }) @MaxLength(800)
  text: string;

  @IsOptional() @IsInt() @Min(3) @Max(18)
  childAge?: number;

  @IsOptional() @IsIn(['', 'DEVELOPMENT', 'FOUNDATION', 'EDUCATION'])
  track?: string;
}

export class ReviewStatusDto {
  @IsIn(['PENDING', 'APPROVED', 'HIDDEN'])
  status: 'PENDING' | 'APPROVED' | 'HIDDEN';
}

export class ConsultationDto {
  @IsString() @MinLength(3, { message: 'الاسم قصير جداً' }) @MaxLength(80)
  parentName: string;

  @IsString() @Matches(/^\+?[0-9 ]{8,15}$/, { message: 'رقم الهاتف غير صحيح' })
  phone: string;

  @IsOptional() @IsEmail({}, { message: 'البريد الإلكتروني غير صحيح' })
  email?: string;

  @IsString() @MinLength(2, { message: 'اختر الولاية' })
  region: string;

  @IsInt() @Min(2) @Max(18)
  childAge: number;

  @IsOptional() @IsString() @MaxLength(40)
  grade?: string;

  @IsIn(CONSULT_CATEGORIES as unknown as string[])
  category: string;

  @IsString() @MinLength(15, { message: 'صِف الحالة في جملتين على الأقل' }) @MaxLength(2000)
  message: string;

  @IsOptional() @IsIn(['PHONE', 'WHATSAPP', 'EMAIL'])
  contactBy?: string;

  @IsOptional() @IsString() @MaxLength(60)
  preferredTime?: string;
}

export class ConsultationAdminDto {
  @IsOptional() @IsIn(['NEW', 'SCHEDULED', 'DONE', 'CLOSED'])
  status?: 'NEW' | 'SCHEDULED' | 'DONE' | 'CLOSED';

  @IsOptional() @IsString() @MaxLength(80)
  assignedTo?: string;

  @IsOptional() @IsDateString()
  scheduledAt?: string;

  @IsOptional() @IsString() @MaxLength(2000)
  adminNote?: string;
}

export class SalonDto {
  @IsString() @MinLength(3) @MaxLength(120)
  title: string;

  @IsIn(['SALON', 'WORKSHOP', 'FAIR', 'MEETUP'])
  kind: 'SALON' | 'WORKSHOP' | 'FAIR' | 'MEETUP';

  @IsString()
  region: string;

  @IsOptional() @IsString() @MaxLength(60)
  city?: string;

  @IsOptional() @IsString() @MaxLength(120)
  venue?: string;

  @IsDateString()
  startDate: string;

  @IsOptional() @IsDateString()
  endDate?: string;

  @IsOptional() @IsString() @MaxLength(2000)
  description?: string;

  @IsOptional() @IsString() @MaxLength(300)
  image?: string;

  @IsOptional() @IsInt() @Min(0) @Max(100000)
  capacity?: number;

  @IsOptional() @IsBoolean()
  published?: boolean;
}

export class SalonRegisterDto {
  @IsString() @MinLength(3) @MaxLength(80)
  name: string;

  @IsString() @Matches(/^\+?[0-9 ]{8,15}$/, { message: 'رقم الهاتف غير صحيح' })
  phone: string;

  @IsOptional() @IsString()
  region?: string;

  @IsOptional() @IsInt() @Min(0) @Max(10)
  kidsCount?: number;
}
