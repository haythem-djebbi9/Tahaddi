import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Consultation, ParentReview, Salon, SalonRegistration } from './community.entities';
import { CommunityService } from './community.service';
import { CommunityController } from './community.controller';
import { User } from '../users/user.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ParentReview, Consultation, Salon, SalonRegistration, User])],
  providers: [CommunityService],
  controllers: [CommunityController],
  exports: [CommunityService],
})
export class CommunityModule {}
