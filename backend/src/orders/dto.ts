import { Type } from 'class-transformer';
import {
  ArrayMaxSize, ArrayMinSize, IsArray, IsEmail, IsIn, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength, ValidateNested,
} from 'class-validator';
import { ORDER_STATUSES, OrderStatus } from './order.entity';

export class OrderItemDto {
  @IsString()
  productId: string;

  @IsInt() @Min(1) @Max(20)
  qty: number;
}

export class CreateOrderDto {
  @IsString() @MinLength(3, { message: 'الاسم قصير جداً' }) @MaxLength(80)
  customerName: string;

  @IsString() @Matches(/^\+?[0-9 ]{8,15}$/, { message: 'رقم الهاتف غير صحيح (8 أرقام على الأقل)' })
  phone: string;

  @IsOptional() @IsEmail({}, { message: 'البريد الإلكتروني غير صحيح' })
  email?: string;

  @IsString() @MinLength(2, { message: 'اختر الولاية' }) @MaxLength(40)
  governorate: string;

  @IsString() @MinLength(2, { message: 'اكتب المدينة' }) @MaxLength(60)
  city: string;

  @IsString() @MinLength(5, { message: 'العنوان قصير جداً' }) @MaxLength(300)
  address: string;

  @IsOptional() @IsString() @MaxLength(500)
  notes?: string;

  // partners can order for one of their groups
  @IsOptional() @IsString()
  groupId?: string;

  @IsArray() @ArrayMinSize(1, { message: 'السلة فارغة' }) @ArrayMaxSize(30)
  @ValidateNested({ each: true }) @Type(() => OrderItemDto)
  items: OrderItemDto[];
}

export class UpdateOrderDto {
  @IsOptional() @IsIn(ORDER_STATUSES)
  status?: OrderStatus;

  @IsOptional() @IsString() @MaxLength(500)
  adminNote?: string;
}
