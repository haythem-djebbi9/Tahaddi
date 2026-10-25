import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Game } from './game.entity';
import { GameAttempt } from './game-attempt.entity';
import { Lesson } from '../courses/lesson.entity';
import { Course } from '../courses/course.entity';
import { GamesService } from './games.service';
import { GamesController } from './games.controller';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [TypeOrmModule.forFeature([Game, GameAttempt, Lesson, Course]), UsersModule],
  providers: [GamesService],
  controllers: [GamesController],
})
export class GamesModule {}
