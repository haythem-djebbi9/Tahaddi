import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminController } from './admin.controller';
import { StatsController } from './stats.controller';
import { BiController } from './bi.controller';
import { PartnerProfile } from '../partners/partner.entities';
import { Consultation, ParentReview } from '../community/community.entities';
import { User } from '../users/user.entity';
import { Course } from '../courses/course.entity';
import { Lesson } from '../courses/lesson.entity';
import { Enrollment } from '../courses/enrollment.entity';
import { Product } from '../products/product.entity';
import { PackageRequest } from '../packages/package-request.entity';
import { LearningPackage } from '../packages/learning-package.entity';
import { Order } from '../orders/order.entity';

@Module({
  imports: [TypeOrmModule.forFeature([User, Course, Lesson, Enrollment, Product, PackageRequest, LearningPackage, Order, PartnerProfile, ParentReview, Consultation])],
  controllers: [AdminController, StatsController, BiController],
})
export class AdminModule {}
