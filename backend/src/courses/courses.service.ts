import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Course } from './course.entity';
import { Lesson } from './lesson.entity';
import { Material } from './material.entity';
import { CreateCourseDto, CreateLessonDto } from './dto';
import { SeoService } from '../seo/seo.service';
import { Role } from '../common/roles.enum';

@Injectable()
export class CoursesService {
  constructor(
    @InjectRepository(Course) private courses: Repository<Course>,
    @InjectRepository(Lesson) private lessons: Repository<Lesson>,
    @InjectRepository(Material) private materials: Repository<Material>,
    private seo: SeoService,
  ) {}

  private slugify(s: string) {
    return s
      .toLowerCase()
      .trim()
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'course-' + Date.now();
  }

  // Ensure the slug is unique (append -2, -3, … on collision).
  private async uniqueSlug(base: string, excludeId?: string): Promise<string> {
    const root = this.slugify(base);
    let slug = root;
    let n = 1;
    // eslint-disable-next-line no-constant-condition
    while (true) {
      const existing = await this.courses.findOne({ where: { slug } });
      if (!existing || existing.id === excludeId) return slug;
      n += 1;
      slug = `${root}-${n}`.slice(0, 60);
    }
  }

  private async combinedContent(courseId: string, fallback = '') {
    const ls = await this.lessons.find({ where: { courseId } });
    const text = ls.map((l) => `${l.title}. ${l.content}`).join('\n');
    return text || fallback;
  }

  /** Recompute + persist SEO/GEO scores for a course. */
  async rescoreSeo(course: Course) {
    const content = await this.combinedContent(course.id, course.description);
    const report = this.seo.analyze({
      title: course.title,
      slug: course.slug,
      description: course.description,
      metaTitle: course.metaTitle,
      metaDescription: course.metaDescription,
      keywords: course.keywords,
      content,
    });
    course.seoScore = report.seo.score;
    course.geoScore = report.geo.score;
    course.seoReport = report;
    // Update only the SEO columns — avoid cascading the eager lessons relation.
    await this.courses.update(course.id, {
      seoScore: report.seo.score,
      geoScore: report.geo.score,
      seoReport: report,
    } as any);
    return course;
  }

  async create(dto: CreateCourseDto, teacherId: string) {
    const course = this.courses.create({
      ...dto,
      slug: await this.uniqueSlug(dto.slug || dto.title),
      keywords: dto.keywords || [],
      teacherId,
    });
    const saved = await this.courses.save(course);
    return this.rescoreSeo(saved);
  }

  async update(id: string, dto: Partial<CreateCourseDto>, user: { id: string; role: Role }) {
    const course = await this.findOne(id);
    if (user.role !== Role.ADMIN && course.teacherId !== user.id) {
      throw new ForbiddenException('لا يمكنك تعديل دورة ليست لك');
    }
    Object.assign(course, dto);
    if (dto.slug) course.slug = await this.uniqueSlug(dto.slug, id);
    const saved = await this.courses.save(course);
    return this.rescoreSeo(saved);
  }

  async findOne(id: string) {
    const course = await this.courses.findOne({
      where: { id },
      relations: ['lessons', 'lessons.materials'],
    });
    if (!course) throw new NotFoundException('الدورة غير موجودة');
    course.lessons?.sort((a, b) => a.order - b.order);
    return course;
  }

  async findBySlug(slug: string) {
    const course = await this.courses.findOne({
      where: { slug },
      relations: ['lessons', 'lessons.materials'],
    });
    if (!course) throw new NotFoundException('الدورة غير موجودة');
    course.lessons?.sort((a, b) => a.order - b.order);
    return course;
  }

  listPublic(program?: string) {
    const where: any = { published: true };
    if (program) where.program = program;
    return this.courses.find({ where, order: { createdAt: 'DESC' } });
  }

  listByTeacher(teacherId: string, role: Role) {
    if (role === Role.ADMIN) return this.courses.find({ order: { createdAt: 'DESC' } });
    return this.courses.find({ where: { teacherId }, order: { createdAt: 'DESC' } });
  }

  async remove(id: string, user: { id: string; role: Role }) {
    const course = await this.findOne(id);
    if (user.role !== Role.ADMIN && course.teacherId !== user.id) {
      throw new ForbiddenException('لا يمكنك حذف دورة ليست لك');
    }
    await this.courses.remove(course);
    return { ok: true };
  }

  // ---------- Lessons ----------
  async addLesson(courseId: string, dto: CreateLessonDto, user: { id: string; role: Role }) {
    const course = await this.findOne(courseId);
    if (user.role !== Role.ADMIN && course.teacherId !== user.id) {
      throw new ForbiddenException('لا يمكنك إضافة درس لدورة ليست لك');
    }
    const count = await this.lessons.count({ where: { courseId } });
    const lesson = await this.lessons.save(
      this.lessons.create({ ...dto, courseId, order: dto.order ?? count }),
    );
    await this.rescoreSeo(course);
    return lesson;
  }

  async updateLesson(lessonId: string, dto: Partial<CreateLessonDto>) {
    const lesson = await this.lessons.findOne({ where: { id: lessonId } });
    if (!lesson) throw new NotFoundException('الدرس غير موجود');
    Object.assign(lesson, dto);
    const saved = await this.lessons.save(lesson);
    const course = await this.findOne(lesson.courseId);
    await this.rescoreSeo(course);
    return saved;
  }

  async removeLesson(lessonId: string) {
    const lesson = await this.lessons.findOne({ where: { id: lessonId } });
    if (!lesson) throw new NotFoundException('الدرس غير موجود');
    await this.lessons.remove(lesson);
    return { ok: true };
  }

  getLesson(lessonId: string) {
    return this.lessons.findOne({ where: { id: lessonId }, relations: ['materials', 'course'] });
  }

  // ---------- Materials ----------
  async addMaterial(lessonId: string, data: Partial<Material>) {
    const lesson = await this.lessons.findOne({ where: { id: lessonId } });
    if (!lesson) throw new NotFoundException('الدرس غير موجود');
    return this.materials.save(this.materials.create({ ...data, lessonId }));
  }

  async removeMaterial(id: string) {
    const m = await this.materials.findOne({ where: { id } });
    if (!m) throw new NotFoundException('الملف غير موجود');
    await this.materials.remove(m);
    return { ok: true };
  }
}
