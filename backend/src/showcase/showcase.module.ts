import {
  BadRequestException, Body, Controller, Delete, Get, Injectable, Module, NotFoundException, Param, ParseUUIDPipe, Post, Put, UseGuards,
} from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import {
  ArrayMaxSize, IsArray, IsBoolean, IsIn, IsOptional, IsString, IsUUID, MaxLength, MinLength,
} from 'class-validator';
import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, Repository, UpdateDateColumn } from 'typeorm';
import { Course } from '../courses/course.entity';
import { GeminiService } from '../ai/gemini.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { Program, PROGRAM_LABELS, Role } from '../common/roles.enum';

export const SHOWCASE_COLORS = ['blue', 'pink', 'amber', 'violet', 'emerald', 'orange'];
const PROGRAMS = Object.values(Program) as string[];

/** A program card of «برامجنا» (home page carousel + its own page), created and ordered by the admin. */
@Entity('showcase_programs')
export class ShowcaseProgram {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  slug: string;

  @Column({ default: 'برنامج' })
  label: string; // small line above the title

  @Column()
  title: string; // «تحدي الدماغ»

  @Column({ type: 'text', default: '' })
  description: string; // the card text

  @Column({ type: 'text', default: '' })
  details: string; // longer text for the program page

  @Column({ default: '' })
  image: string;

  @Column({ default: 'blue' })
  color: string;

  @Column({ type: 'varchar', nullable: true })
  courseProgram: string | null; // courses of this category are listed on the program page

  @Column({ default: '' })
  link: string; // '' = the automatic page /programs/p/:slug

  @Column({ default: 'اكتشف البرنامج' })
  buttonLabel: string;

  @Column({ type: 'jsonb', default: () => "'[]'" })
  points: string[]; // «ماذا يتعلم الطفل؟»

  @Column({ default: '' })
  ages: string; // «6 - 12 سنة»

  @Column({ type: 'int', default: 0 })
  order: number;

  @Column({ default: true })
  published: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

class ShowcaseUpdateDto {
  @IsOptional() @IsString() @MaxLength(30)
  label?: string;

  @IsOptional() @IsString() @MinLength(2, { message: 'العنوان قصير جداً' }) @MaxLength(80, { message: 'العنوان طويل جداً' })
  title?: string;

  @IsOptional() @IsString() @MaxLength(400, { message: 'الوصف القصير طويل جداً (400 حرف كحد أقصى)' })
  description?: string;

  @IsOptional() @IsString() @MaxLength(4000)
  details?: string;

  @IsOptional() @IsString() @MaxLength(300)
  image?: string;

  @IsOptional() @IsIn(SHOWCASE_COLORS, { message: 'اختر لوناً من القائمة' })
  color?: string;

  @IsOptional() @IsIn([...PROGRAMS, ''], { message: 'فئة الدورات غير صحيحة' })
  courseProgram?: string;

  @IsOptional() @IsString() @MaxLength(200)
  link?: string;

  @IsOptional() @IsString() @MaxLength(40)
  buttonLabel?: string;

  @IsOptional() @IsArray() @ArrayMaxSize(8) @IsString({ each: true }) @MaxLength(140, { each: true })
  points?: string[];

  @IsOptional() @IsString() @MaxLength(30)
  ages?: string;

  @IsOptional() @IsBoolean()
  published?: boolean;
}

class ReorderDto {
  @IsArray() @IsUUID('4', { each: true })
  ids: string[];
}

class AiDto {
  @IsString() @MinLength(2) @MaxLength(80)
  title: string;

  @IsOptional() @IsString() @MaxLength(30)
  ages?: string;
}

@Injectable()
export class ShowcaseService {
  constructor(
    @InjectRepository(ShowcaseProgram) private repo: Repository<ShowcaseProgram>,
    @InjectRepository(Course) private courses: Repository<Course>,
    private gemini: GeminiService,
  ) {}

  private slugify(s: string) {
    return s.toLowerCase().trim().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 60) || `program-${Date.now()}`;
  }

  private async uniqueSlug(base: string) {
    const root = this.slugify(base);
    let slug = root;
    for (let n = 2; await this.repo.findOne({ where: { slug } }); n++) slug = `${root}-${n}`.slice(0, 64);
    return slug;
  }

  /** trims texts and refuses links / images that are not ours or not web addresses */
  private clean(dto: ShowcaseUpdateDto) {
    const out: Partial<ShowcaseProgram> = {};
    for (const k of ['label', 'title', 'description', 'details', 'image', 'color', 'link', 'buttonLabel', 'ages'] as const) {
      if (dto[k] !== undefined) (out as any)[k] = String(dto[k]).trim();
    }
    if (out.link && !/^(\/[^\s]*|https?:\/\/[^\s]+)$/.test(out.link)) throw new BadRequestException('الرابط يجب أن يبدأ بـ / أو https://');
    if (out.image && !/^(\/assets\/|\/uploads\/|https:\/\/)[^\s]*$/.test(out.image)) throw new BadRequestException('الصورة غير صحيحة');
    if (dto.courseProgram !== undefined) out.courseProgram = dto.courseProgram || null;
    if (dto.points !== undefined) out.points = dto.points.map((p) => String(p).trim()).filter(Boolean);
    if (dto.published !== undefined) out.published = dto.published;
    if (out.label === '') out.label = 'برنامج';
    if (out.buttonLabel === '') out.buttonLabel = 'اكتشف البرنامج';
    return out;
  }

  private async counts() {
    const rows = await this.courses.createQueryBuilder('c').select('c.program', 'program').addSelect('COUNT(*)', 'n')
      .where('c.published = true AND c.visibility = :v', { v: 'PUBLIC' }).groupBy('c.program').getRawMany();
    return Object.fromEntries(rows.map((r) => [r.program, Number(r.n)])) as Record<string, number>;
  }

  private shape(p: ShowcaseProgram, counts: Record<string, number>) {
    return {
      ...p,
      courses: p.courseProgram ? counts[p.courseProgram] || 0 : 0,
      courseProgramLabel: p.courseProgram ? PROGRAM_LABELS[p.courseProgram as Program] || '' : '',
    };
  }

  private ordered(where: any = {}) {
    return this.repo.find({ where, order: { order: 'ASC', createdAt: 'ASC' } });
  }

  async publicList() {
    const [list, counts] = await Promise.all([this.ordered({ published: true }), this.counts()]);
    return list.map((p) => this.shape(p, counts));
  }

  async bySlug(slug: string) {
    const p = await this.repo.findOne({ where: { slug, published: true } });
    if (!p) throw new NotFoundException('البرنامج غير موجود');
    const list = p.courseProgram
      ? await this.courses.find({ where: { program: p.courseProgram as Program, published: true, visibility: 'PUBLIC' }, order: { createdAt: 'ASC' } })
      : [];
    return {
      program: this.shape(p, { [p.courseProgram || '']: list.length }),
      courses: list.map((c) => ({
        id: c.id, title: c.title, description: c.metaDescription || c.description, ageMin: c.ageMin, ageMax: c.ageMax,
        level: c.level, lessons: c.lessons?.length || 0,
      })),
    };
  }

  async adminList() {
    const [list, counts] = await Promise.all([this.ordered(), this.counts()]);
    return list.map((p) => this.shape(p, counts));
  }

  async create(dto: ShowcaseUpdateDto) {
    if (!dto.title?.trim()) throw new BadRequestException('اكتب عنوان البرنامج');
    const max = await this.repo.createQueryBuilder('p').select('MAX(p.order)', 'm').getRawOne();
    const p = this.repo.create({ ...this.clean(dto), slug: await this.uniqueSlug(dto.title!), order: (Number(max?.m) || 0) + 1 });
    return this.repo.save(p);
  }

  async update(id: string, dto: ShowcaseUpdateDto) {
    const p = await this.repo.findOne({ where: { id } });
    if (!p) throw new NotFoundException('البرنامج غير موجود');
    Object.assign(p, this.clean(dto)); // the slug stays: links already shared keep working
    return this.repo.save(p);
  }

  async remove(id: string) {
    const r = await this.repo.delete(id);
    if (!r.affected) throw new NotFoundException('البرنامج غير موجود');
    return { ok: true };
  }

  async reorder(ids: string[]) {
    for (const [i, id] of ids.entries()) await this.repo.update(id, { order: i + 1 });
    return this.adminList();
  }

  /** Gemini writes the card text, the «what the child learns» points and a paragraph for the page. */
  async describe(dto: AiDto) {
    const fallback = {
      description: `برنامج «${dto.title}» رحلة ممتعة يتعلم فيها الطفل بالأنشطة والألعاب التفاعلية، خطوة بخطوة وحسب مستواه.`,
      points: ['أنشطة تفاعلية ممتعة', 'ألعاب ذكية حسب المستوى', 'تقدّم واضح ونقاط وأوسمة', 'متابعة مستمرة من الولي'],
      details: `يقدّم برنامج «${dto.title}» دروساً قصيرة بالفيديو وأنشطة وألعاباً ذكية تساعد الطفل على التعلم بثقة. يتابع الولي تقدّم طفله في تقرير واضح، وتنتقل التحديات تدريجياً من السهل إلى الأصعب.`,
      ai: false,
    };
    if (!this.gemini.enabled) return fallback;
    try {
      const out: any = await this.gemini.generateJSON(`أنت كاتب محتوى تربوي لأكاديمية «تحدي» للأطفال (تونس).
اكتب بالعربية الفصحى المبسطة نصوص بطاقة برنامج عنوانه «${dto.title}»${dto.ages ? ` للأطفال من ${dto.ages}` : ''}.
النبرة: إيجابية، دافئة، موجهة للأولياء، دون مبالغة ودون وعود غير واقعية.
أعِد JSON فقط: {"description":"جملة أو جملتان (20 إلى 30 كلمة) تظهر على البطاقة","points":["4 نقاط قصيرة: ماذا يتعلم الطفل"],"details":"فقرة من 50 إلى 80 كلمة لصفحة البرنامج"}`);
      if (out?.description && Array.isArray(out.points) && out.points.length >= 2) {
        return { description: String(out.description).slice(0, 400), points: out.points.slice(0, 6).map((x: any) => String(x).slice(0, 140)), details: String(out.details || '').slice(0, 4000), ai: true };
      }
    } catch {
      // fall back below
    }
    return fallback;
  }
}

@Controller('showcase')
class ShowcaseController {
  constructor(private s: ShowcaseService) {}

  // ---------- public ----------
  @Get('programs')
  list() {
    return this.s.publicList();
  }

  @Get('programs/:slug')
  one(@Param('slug') slug: string) {
    return this.s.bySlug(slug);
  }

  // ---------- admin ----------
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Get('admin/programs')
  adminList() {
    return this.s.adminList();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Post('admin/programs')
  create(@Body() dto: ShowcaseUpdateDto) {
    return this.s.create(dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Post('admin/programs/reorder')
  reorder(@Body() dto: ReorderDto) {
    return this.s.reorder(dto.ids);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Post('admin/ai')
  ai(@Body() dto: AiDto) {
    return this.s.describe(dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Put('admin/programs/:id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ShowcaseUpdateDto) {
    return this.s.update(id, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Delete('admin/programs/:id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.s.remove(id);
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([ShowcaseProgram, Course])],
  providers: [ShowcaseService],
  controllers: [ShowcaseController],
  exports: [ShowcaseService],
})
export class ShowcaseModule {}
