import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Game } from './game.entity';
import { GameAttempt } from './game-attempt.entity';
import { Lesson } from '../courses/lesson.entity';
import { Course } from '../courses/course.entity';
import { GamesService } from './games.service';
import { GamesController } from './games.controller';
import { UsersModule } from '../users/users.module';
import { PackagesModule } from '../packages/packages.module';

@Module({
  imports: [TypeOrmModule.forFeature([Game, GameAttempt, Lesson, Course]), UsersModule, PackagesModule],
  providers: [GamesService],
  controllers: [GamesController],
  exports: [GamesService],
})
export class GamesModule {}
