import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GroupMember, PartnerGroup, PartnerProfile } from './partner.entities';
import { PartnersService } from './partners.service';
import { PartnersController } from './partners.controller';
import { User } from '../users/user.entity';
import { Course } from '../courses/course.entity';
import { Enrollment } from '../courses/enrollment.entity';
import { Order } from '../orders/order.entity';
import { UsersModule } from '../users/users.module';
import { ProgressModule } from '../progress/progress.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([PartnerProfile, PartnerGroup, GroupMember, User, Course, Enrollment, Order]),
    UsersModule, ProgressModule, AuthModule,
  ],
  providers: [PartnersService],
  controllers: [PartnersController],
  exports: [PartnersService],
})
export class PartnersModule {}
