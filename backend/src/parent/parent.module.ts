import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ParentLink } from './parent-link.entity';
import { ParentService } from './parent.service';
import { ParentController } from './parent.controller';
import { UsersModule } from '../users/users.module';
import { Enrollment } from '../courses/enrollment.entity';
import { Progress } from '../progress/progress.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ParentLink, Enrollment, Progress]), UsersModule],
  providers: [ParentService],
  controllers: [ParentController],
  exports: [ParentService, TypeOrmModule],
})
export class ParentModule {}
