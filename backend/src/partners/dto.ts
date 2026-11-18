import { ArrayMaxSize, IsArray, IsEmail, IsIn, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';
import { PARTNER_KINDS, PartnerKind, PartnerStatus } from './partner.entities';

export class ApplyPartnerDto {
  @IsString() @MinLength(3, { message: 'الاسم قصير جداً' }) @MaxLength(80)
  fullName: string;

  @IsEmail({}, { message: 'البريد الإلكتروني غير صحيح' })
  email: string;

  @IsString() @MinLength(6, { message: 'كلمة المرور 6 أحرف على الأقل' })
  password: string;

  @IsString() @Matches(/^\+?[0-9 ]{8,15}$/, { message: 'رقم الهاتف غير صحيح' })
  phone: string;

  @IsString() @MinLength(2, { message: 'اكتب اسم المؤسسة أو القسم' }) @MaxLength(100)
  organization: string;

  @IsIn(PARTNER_KINDS)
  kind: PartnerKind;

  @IsString() @MinLength(2, { message: 'اختر الولاية' })
  region: string;

  @IsOptional() @IsString() @MaxLength(60)
  city?: string;

  @IsOptional() @IsString() @MaxLength(600)
  bio?: string;
}

export class UpdatePartnerDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(100)
  organization?: string;

  @IsOptional() @IsIn(PARTNER_KINDS)
  kind?: PartnerKind;

  @IsOptional() @IsString()
  region?: string;

  @IsOptional() @IsString() @MaxLength(60)
  city?: string;

  @IsOptional() @IsString() @MaxLength(600)
  bio?: string;

  @IsOptional() @IsString() @Matches(/^\+?[0-9 ]{8,15}$/, { message: 'رقم الهاتف غير صحيح' })
  phone?: string;
}

export class GroupDto {
  @IsString() @MinLength(2, { message: 'اسم المجموعة قصير جداً' }) @MaxLength(80)
  name: string;

  @IsOptional() @IsString() @MaxLength(400)
  description?: string;

  @IsOptional() @IsString() @MaxLength(60)
  grade?: string;

  @IsOptional() @IsString() @MaxLength(8)
  emoji?: string;
}

export class GroupStudentDto {
  @IsString() @MinLength(2) @MaxLength(60)
  fullName: string;

  @IsInt() @Min(3) @Max(18)
  age: number;

  @IsOptional() @IsString() @MinLength(3) @MaxLength(30)
  username?: string;

  @IsOptional() @IsString() @MinLength(4) @MaxLength(40)
  password?: string;
}

export class GroupCoursesDto {
  @IsArray() @ArrayMaxSize(50) @IsString({ each: true })
  courseIds: string[];
}

export class AdminPartnerDto {
  @IsOptional() @IsIn(['PENDING', 'APPROVED', 'SUSPENDED'])
  status?: PartnerStatus;

  @IsOptional() @IsInt() @Min(0) @Max(60)
  discountPercent?: number;

  @IsOptional() @IsString() @MaxLength(500)
  adminNote?: string;
}
