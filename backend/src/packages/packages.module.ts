import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Subject } from './subject.entity';
import { LearningPackage } from './learning-package.entity';
import { PackageRequest } from './package-request.entity';
import { PackagesService } from './packages.service';
import { PackagesController } from './packages.controller';
import { Course } from '../courses/course.entity';
import { Enrollment } from '../courses/enrollment.entity';
import { ParentLink } from '../parent/parent-link.entity';
import { User } from '../users/user.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Subject, LearningPackage, PackageRequest, Course, Enrollment, ParentLink, User])],
  providers: [PackagesService],
  controllers: [PackagesController],
  exports: [PackagesService],
})
export class PackagesModule {}
