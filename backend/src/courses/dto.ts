import {
  IsArray, IsBoolean, IsEnum, IsInt, IsOptional, IsString, Max, Min, MinLength,
} from 'class-validator';
import { Program } from '../common/roles.enum';

export class CreateCourseDto {
  @IsString() @MinLength(3)
  title: string;

  @IsString() @IsOptional()
  slug?: string;

  @IsString() @IsOptional()
  description?: string;

  @IsEnum(Program) @IsOptional()
  program?: Program;

  @IsInt() @IsOptional() @Min(3) @Max(18)
  ageMin?: number;

  @IsInt() @IsOptional() @Min(3) @Max(18)
  ageMax?: number;

  @IsString() @IsOptional()
  level?: string;

  @IsString() @IsOptional()
  coverImage?: string;

  @IsBoolean() @IsOptional()
  published?: boolean;

  @IsString() @IsOptional()
  subjectId?: string;

  @IsString() @IsOptional()
  metaTitle?: string;

  @IsString() @IsOptional()
  metaDescription?: string;

  @IsArray() @IsOptional()
  keywords?: string[];
}

export class UpdateCourseDto extends CreateCourseDto {
  @IsString() @IsOptional()
  declare title: string;
}

export class CreateLessonDto {
  @IsString() @MinLength(2)
  title: string;

  @IsString() @IsOptional()
  content?: string;

  @IsString() @IsOptional()
  videoUrl?: string;

  @IsInt() @IsOptional()
  durationMin?: number;

  @IsInt() @IsOptional()
  order?: number;

  @IsInt() @IsOptional()
  points?: number;

  @IsString() @IsOptional()
  section?: string;
}
