import { IsEmail, IsEnum, IsInt, IsOptional, IsString, Min, MinLength, Max } from 'class-validator';
import { Role } from '../common/roles.enum';

export class RegisterDto {
  @IsEmail()
  email: string;

  @MinLength(4)
  password: string;

  @IsString()
  fullName: string;

  @IsEnum(Role)
  @IsOptional()
  role?: Role;

  @IsInt()
  @IsOptional()
  @Min(3)
  @Max(18)
  age?: number;
}

export class LoginDto {
  @IsEmail()
  email: string;

  @IsString()
  password: string;
}

// A parent creates a child account directly (and gets auto-linked).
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
  password?: string;
}
