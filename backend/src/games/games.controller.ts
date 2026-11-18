import { Body, Controller, Delete, ForbiddenException, Get, NotFoundException, Param, Post, Query, UseGuards } from '@nestjs/common';
import { GamesService, Level } from './games.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { Role } from '../common/roles.enum';
import { CurrentUser, AuthUser } from '../common/current-user.decorator';
import { GameType, GAME_TYPES } from './game.entity';

const typeOr = (t: any, d: GameType = 'QUIZ'): GameType => (GAME_TYPES.includes(t) ? t : d);
import { PackagesService } from '../packages/packages.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Lesson } from '../courses/lesson.entity';

@Controller('games')
export class GamesController {
  constructor(private games: GamesService, private packs: PackagesService, @InjectRepository(Lesson) private lessons: Repository<Lesson>) {}

  @UseGuards(JwtAuthGuard)
  @Get('lesson/:lessonId')
  async byLesson(@Param('lessonId') lessonId: string, @CurrentUser() user: AuthUser) {
    if (user.role === Role.STUDENT) {
      const lesson = await this.lessons.findOne({ where: { id: lessonId } });
      if (lesson && !(await this.packs.canAccessCourse(user.id, lesson.courseId))) return [];
    }
    return this.games.listForLesson(lessonId);
  }

  @UseGuards(JwtAuthGuard)
  @Get('course/:courseId')
  byCourse(@Param('courseId') courseId: string) {
    return this.games.listForCourse(courseId);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.STUDENT)
  @Get('my/recent')
  recent(@CurrentUser() user: AuthUser) {
    return this.games.recent(user.id);
  }

  @UseGuards(JwtAuthGuard)
  @Get(':id')
  one(@Param('id') id: string) {
    return this.games.getGame(id);
  }

  // Teacher: generate game from a lesson via Gemini
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN, Role.PARTNER)
  @Post('generate/lesson/:lessonId')
  async genForLesson(
    @Param('lessonId') lessonId: string,
    @Body() body: { type?: GameType; count?: number },
    @CurrentUser() user: AuthUser,
  ) {
    await this.assertOwnsLesson(lessonId, user);
    return this.games.generateForLesson(lessonId, typeOr(body.type), Math.min(body.count || 5, 10));
  }

  // Teacher / Admin: generate from a free topic
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN, Role.PARTNER)
  @Post('generate/topic')
  genFromTopic(@Body() body: { topic: string; age?: number; type?: GameType; count?: number; courseId?: string }) {
    return this.games.generateFromTopic(body.topic, body.age || 8, typeOr(body.type), Math.min(body.count || 5, 10), body.courseId);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN, Role.PARTNER)
  @Delete(':id')
  async remove(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    const game = await this.games.getGame(id);
    if (user.role !== Role.ADMIN) {
      if (!game.lessonId) throw new ForbiddenException('لا يمكنك حذف هذه اللعبة');
      await this.assertOwnsLesson(game.lessonId, user);
    }
    return this.games.remove(id);
  }

  /** Teachers and partners only manage games of lessons in their own courses. */
  private async assertOwnsLesson(lessonId: string, user: AuthUser) {
    if (user.role === Role.ADMIN) return;
    const lesson = await this.lessons.findOne({ where: { id: lessonId }, relations: ['course'] });
    if (!lesson) throw new NotFoundException('الدرس غير موجود');
    if (lesson.course?.teacherId !== user.id) throw new ForbiddenException('هذا الدرس ليس ضمن دوراتك');
  }

  // Student: generate an age-appropriate educational game by theme (via Gemini)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.STUDENT)
  @Post('kids')
  genForKid(@CurrentUser() user: AuthUser, @Body() body: { theme: string; type?: GameType | 'RANDOM'; count?: number; level?: string }) {
    const type = body.type === 'RANDOM' ? 'RANDOM' : typeOr(body.type);
    const level = (['easy', 'normal', 'hard'].includes(body.level as string) ? body.level : 'normal') as Level;
    return this.games.generateKidsGame(user.id, body.theme, type, Math.min(body.count || 5, 8), level);
  }

  // Student: a gentle AI clue for one question (never the answer)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.STUDENT, Role.TEACHER, Role.ADMIN, Role.PARTNER)
  @Post(':id/hint')
  hint(@Param('id') id: string, @Body('index') index: number) {
    return this.games.hint(id, Number(index) || 0);
  }

  // Student plays & submits
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.STUDENT)
  @Post(':id/submit')
  submit(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body('answers') answers: any) {
    return this.games.submit(user.id, id, answers);
  }
}
