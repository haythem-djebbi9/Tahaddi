import { BadRequestException, Body, Controller, Get, Injectable, Module, Post, Put, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { FileInterceptor } from '@nestjs/platform-express';
import { Column, Entity, PrimaryColumn, Repository, UpdateDateColumn } from 'typeorm';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { Role } from '../common/roles.enum';

/** Small site-wide settings chosen by the admin (key -> JSON value). */
@Entity('site_settings')
export class SiteSetting {
  @PrimaryColumn()
  key: string;

  @Column({ type: 'jsonb', default: {} })
  value: any;

  @UpdateDateColumn()
  updatedAt: Date;
}

export type HowTo = { videoUrl: string; youtubeId: string };
const EMPTY: HowTo = { videoUrl: '', youtubeId: '' };

/** «كيف تستعمل الموقع؟»: a video uploaded by the admin, a YouTube link, or nothing (the site then shows its animated guide). */
@Injectable()
export class SiteService {
  constructor(@InjectRepository(SiteSetting) private repo: Repository<SiteSetting>) {}

  async howTo(): Promise<HowTo> {
    const s = await this.repo.findOne({ where: { key: 'howto' } });
    return { ...EMPTY, ...(s?.value || {}) };
  }

  /** '' -> back to the animated guide; /uploads/x.mp4 -> uploaded video; a YouTube address -> embedded video. */
  async setHowTo(link: string) {
    const v = String(link || '').trim();
    let value: HowTo = EMPTY;
    if (v) {
      const yt = v.match(/^https:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
      if (yt) value = { videoUrl: '', youtubeId: yt[1] };
      else if (/^\/uploads\/[\w.-]+\.(mp4|webm|mov|m4v)$/i.test(v)) value = { videoUrl: v, youtubeId: '' };
      else throw new BadRequestException('ضع رابط فيديو يوتيوب (youtube.com أو youtu.be) أو ارفع ملف فيديو');
    }
    await this.repo.save(this.repo.create({ key: 'howto', value }));
    return value;
  }
}

const storage = diskStorage({
  destination: join(process.cwd(), 'uploads'),
  filename: (_req, file, cb) => cb(null, `howto-${Date.now()}${(extname(file.originalname) || '.mp4').toLowerCase()}`),
});

@Controller('site')
class SiteController {
  constructor(private s: SiteService) {}

  @Get('howto')
  howTo() {
    return this.s.howTo();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Put('admin/howto')
  set(@Body('link') link: string) {
    return this.s.setHowTo(link);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Post('admin/howto/upload')
  @UseInterceptors(FileInterceptor('file', {
    storage, limits: { fileSize: 300 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      const ok = /^video\/(mp4|webm|quicktime|x-m4v)$/.test(file.mimetype);
      cb(ok ? null : new BadRequestException('ارفع فيديو MP4 أو WebM'), ok);
    },
  }))
  upload(@UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('لم يتم رفع أي فيديو');
    return this.s.setHowTo(`/uploads/${file.filename}`);
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([SiteSetting])],
  providers: [SiteService],
  controllers: [SiteController],
})
export class SiteModule {}
