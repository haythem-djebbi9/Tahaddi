import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Course } from './course.entity';
import { Lesson } from './lesson.entity';
import { Material } from './material.entity';
import { CoursesService } from './courses.service';
import { CoursesController } from './courses.controller';
import { SeoModule } from '../seo/seo.module';
import { PackagesModule } from '../packages/packages.module';

@Module({
  imports: [TypeOrmModule.forFeature([Course, Lesson, Material]), SeoModule, PackagesModule],
  providers: [CoursesService],
  controllers: [CoursesController],
  exports: [CoursesService, TypeOrmModule],
})
export class CoursesModule {}
