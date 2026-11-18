import { IsEmail, IsEnum, IsIn, IsInt, IsOptional, IsString, Min, MinLength, Max } from 'class-validator';
import { Role } from '../common/roles.enum';

export class RegisterDto {
  @IsEmail()
  email: string;

  @MinLength(4)
  password: string;

  @IsString()
  fullName: string;

  // Self-registration is only for families and teachers; partners apply at /partners/apply, admins are never self-made.
  @IsIn([Role.PARENT, Role.STUDENT, Role.TEACHER], { message: 'نوع الحساب غير مسموح' })
  @IsOptional()
  role?: Role;

  @IsOptional() @IsString()
  region?: string;

  @IsOptional() @IsString()
  phone?: string;

  @IsInt()
  @IsOptional()
  @Min(3)
  @Max(18)
  age?: number;
}

export class LoginDto {
  // Accepts email OR username (children log in with a simple username).
  @IsString()
  email: string;

  @IsString()
  password: string;
}

// A parent creates a child account directly (and gets auto-linked).
// The parent sets the child's own username + password.
export class CreateChildDto {
  @IsString()
  fullName: string;

  @IsInt()
  @Min(3)
  @Max(18)
  age: number;

  @IsString()
  @IsOptional()
  avatarUrl?: string;

  @IsString()
  @IsOptional()
  @MinLength(3)
  username?: string;

  @IsString()
  @IsOptional()
  @MinLength(4)
  password?: string;
}
