import { Body, Controller, Delete, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { GamesService } from './games.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { Role } from '../common/roles.enum';
import { CurrentUser, AuthUser } from '../common/current-user.decorator';
import { GameType } from './game.entity';

@Controller('games')
export class GamesController {
  constructor(private games: GamesService) {}

  @UseGuards(JwtAuthGuard)
  @Get('lesson/:lessonId')
  byLesson(@Param('lessonId') lessonId: string) {
    return this.games.listForLesson(lessonId);
  }

  @UseGuards(JwtAuthGuard)
  @Get('course/:courseId')
  byCourse(@Param('courseId') courseId: string) {
    return this.games.listForCourse(courseId);
  }

  @UseGuards(JwtAuthGuard)
  @Get(':id')
  one(@Param('id') id: string) {
    return this.games.getGame(id);
  }

  // Teacher: generate game from a lesson via Gemini
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN)
  @Post('generate/lesson/:lessonId')
  genForLesson(
    @Param('lessonId') lessonId: string,
    @Body() body: { type?: GameType; count?: number },
  ) {
    return this.games.generateForLesson(lessonId, body.type || 'QUIZ', body.count || 5);
  }

  // Teacher / Admin: generate from a free topic
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN)
  @Post('generate/topic')
  genFromTopic(@Body() body: { topic: string; age?: number; type?: GameType; count?: number; courseId?: string }) {
    return this.games.generateFromTopic(body.topic, body.age || 8, body.type || 'QUIZ', body.count || 5, body.courseId);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.games.remove(id);
  }

  // Student: generate an age-appropriate educational game by theme (via Gemini)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.STUDENT)
  @Post('kids')
  genForKid(@CurrentUser() user: AuthUser, @Body() body: { theme: string; type?: GameType; count?: number }) {
    return this.games.generateKidsGame(user.id, body.theme, body.type || 'QUIZ', body.count || 5);
  }

  // Student plays & submits
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.STUDENT)
  @Post(':id/submit')
  submit(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body('answers') answers: any) {
    return this.games.submit(user.id, id, answers);
  }
}
