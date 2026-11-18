import {
  Body, Controller, Delete, Get, Param, Post, Put, Query, UseGuards,
  UseInterceptors, UploadedFile, BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { CoursesService } from './courses.service';
import { CreateCourseDto, CreateLessonDto, UpdateCourseDto } from './dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { Role } from '../common/roles.enum';
import { CurrentUser, AuthUser } from '../common/current-user.decorator';
import { PackagesService } from '../packages/packages.service';

const storage = diskStorage({
  destination: join(process.cwd(), 'uploads'),
  filename: (_req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `${unique}${extname(file.originalname)}`);
  },
});

@Controller('courses')
export class CoursesController {
  constructor(private courses: CoursesService, private packs: PackagesService) {}

  // ---------- Public ----------
  @Get('public')
  listPublic(@Query('program') program?: string, @Query('track') track?: string) {
    return this.courses.listPublic(program, track);
  }

  @Get('slug/:slug')
  bySlug(@Param('slug') slug: string) {
    return this.courses.findBySlug(slug);
  }

  // ---------- Teacher ----------
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN, Role.PARTNER)
  @Get('mine')
  mine(@CurrentUser() user: AuthUser) {
    return this.courses.listByTeacher(user.id, user.role as Role);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN, Role.PARTNER)
  @Post()
  create(@Body() dto: CreateCourseDto, @CurrentUser() user: AuthUser) {
    return this.courses.create(dto, user.id, user.role as Role);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN, Role.PARTNER)
  @Put(':id')
  update(@Param('id') id: string, @Body() dto: UpdateCourseDto, @CurrentUser() user: AuthUser) {
    return this.courses.update(id, dto, { id: user.id, role: user.role as Role });
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN, Role.PARTNER)
  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.courses.remove(id, { id: user.id, role: user.role as Role });
  }

  // Single course (teacher editing view — full relations)
  @UseGuards(JwtAuthGuard)
  @Get(':id')
  async one(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    const course = await this.courses.findOne(id);
    // Students without access (package not approved / not in the partner's group), and partners looking at
    // someone else's course, get an outline only (no videos / files / text).
    const outlineOnly = (user.role === Role.STUDENT && !(await this.packs.canAccessCourse(user.id, id)))
      || (user.role === Role.PARTNER && course.teacherId !== user.id);
    if (outlineOnly) {
      return {
        ...course, locked: true,
        lessons: (course.lessons || []).map((l) => ({ ...l, content: '', videoUrl: null, materials: [] })),
      };
    }
    return { ...course, locked: false };
  }

  // ---------- Lessons ----------
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN, Role.PARTNER)
  @Post(':id/lessons')
  addLesson(@Param('id') id: string, @Body() dto: CreateLessonDto, @CurrentUser() user: AuthUser) {
    return this.courses.addLesson(id, dto, { id: user.id, role: user.role as Role });
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN, Role.PARTNER)
  @Put('lessons/:lessonId')
  async updateLesson(@Param('lessonId') lessonId: string, @Body() dto: Partial<CreateLessonDto>, @CurrentUser() user: AuthUser) {
    await this.courses.assertLessonOwner(lessonId, user);
    return this.courses.updateLesson(lessonId, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN, Role.PARTNER)
  @Delete('lessons/:lessonId')
  async removeLesson(@Param('lessonId') lessonId: string, @CurrentUser() user: AuthUser) {
    await this.courses.assertLessonOwner(lessonId, user);
    return this.courses.removeLesson(lessonId);
  }

  @UseGuards(JwtAuthGuard)
  @Get('lessons/:lessonId')
  async getLesson(@Param('lessonId') lessonId: string, @CurrentUser() user: AuthUser) {
    const lesson = await this.courses.getLesson(lessonId);
    if (lesson && user.role === Role.STUDENT) await this.packs.assertCourseAccess(user.id, lesson.courseId);
    return lesson;
  }

  // ---------- Materials (PDF upload) ----------
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN, Role.PARTNER)
  @Post('lessons/:lessonId/materials')
  @UseInterceptors(FileInterceptor('file', {
    storage,
    limits: { fileSize: 25 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      const ok = /pdf|image|png|jpe?g|gif|webp/.test(file.mimetype);
      cb(ok ? null : new BadRequestException('يسمح برفع ملفات PDF أو الصور فقط'), ok);
    },
  }))
  async uploadMaterial(
    @Param('lessonId') lessonId: string,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: AuthUser,
    @Body('title') title?: string,
  ) {
    if (!file) throw new BadRequestException('لم يتم رفع أي ملف');
    await this.courses.assertLessonOwner(lessonId, user);
    const type = file.mimetype.includes('pdf') ? 'PDF' : 'IMAGE';
    return this.courses.addMaterial(lessonId, {
      type: type as any,
      title: title || file.originalname,
      fileUrl: `/uploads/${file.filename}`,
      originalName: file.originalname,
      sizeBytes: file.size,
    });
  }

  // ---------- Lesson video upload (MP4 / WebM) ----------
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN, Role.PARTNER)
  @Post('lessons/:lessonId/video')
  @UseInterceptors(FileInterceptor('file', {
    storage,
    limits: { fileSize: 500 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      const ok = /^video\//.test(file.mimetype);
      cb(ok ? null : new BadRequestException('يسمح برفع ملفات الفيديو فقط (MP4, WebM)'), ok);
    },
  }))
  async uploadVideo(@Param('lessonId') lessonId: string, @UploadedFile() file: Express.Multer.File, @CurrentUser() user: AuthUser) {
    if (!file) throw new BadRequestException('لم يتم رفع أي فيديو');
    await this.courses.assertLessonOwner(lessonId, user);
    return this.courses.updateLesson(lessonId, { videoUrl: `/uploads/${file.filename}` });
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN, Role.PARTNER)
  @Post('lessons/:lessonId/materials/link')
  async addLink(@Param('lessonId') lessonId: string, @Body() body: { title: string; url: string; type?: string }, @CurrentUser() user: AuthUser) {
    await this.courses.assertLessonOwner(lessonId, user);
    return this.courses.addMaterial(lessonId, {
      type: (body.type as any) || 'LINK',
      title: body.title,
      fileUrl: body.url,
    });
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN, Role.PARTNER)
  @Delete('materials/:id')
  async removeMaterial(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    const lessonId = await this.courses.lessonOfMaterial(id);
    await this.courses.assertLessonOwner(lessonId, user);
    return this.courses.removeMaterial(id);
  }
}
