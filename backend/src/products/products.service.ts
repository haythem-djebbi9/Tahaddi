import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from './product.entity';
import { SeoService } from '../seo/seo.service';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product) private repo: Repository<Product>,
    private seo: SeoService,
  ) {}

  private slugify(s: string) {
    return s
      .toLowerCase().trim()
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'product-' + Date.now();
  }

  private async uniqueSlug(base: string, excludeId?: string): Promise<string> {
    const root = this.slugify(base);
    let slug = root; let n = 1;
    // eslint-disable-next-line no-constant-condition
    while (true) {
      const existing = await this.repo.findOne({ where: { slug } });
      if (!existing || existing.id === excludeId) return slug;
      n += 1; slug = `${root}-${n}`.slice(0, 60);
    }
  }

  async rescoreSeo(p: Product) {
    const report = this.seo.analyze({
      title: p.title,
      slug: p.slug,
      description: p.description,
      metaTitle: p.metaTitle,
      metaDescription: p.metaDescription,
      keywords: p.keywords,
      content: `${p.title}. ${p.description}. ${p.ageRange}`,
    });
    p.seoScore = report.seo.score;
    p.geoScore = report.geo.score;
    p.seoReport = report;
    return this.repo.save(p);
  }

  listPublic(category?: string) {
    const where: any = { published: true };
    if (category) where.category = category;
    return this.repo.find({ where, order: { createdAt: 'DESC' } });
  }

  listAll() {
    return this.repo.find({ order: { createdAt: 'DESC' } });
  }

  async findOne(id: string) {
    const p = await this.repo.findOne({ where: { id } });
    if (!p) throw new NotFoundException('المنتج غير موجود');
    return p;
  }

  async create(dto: Partial<Product>) {
    const p = this.repo.create({
      ...dto,
      slug: await this.uniqueSlug(dto.slug || dto.title || ''),
      keywords: dto.keywords || [],
    });
    const saved = await this.repo.save(p);
    return this.rescoreSeo(saved);
  }

  async update(id: string, dto: Partial<Product>) {
    const p = await this.findOne(id);
    Object.assign(p, dto);
    if (dto.slug) p.slug = await this.uniqueSlug(dto.slug, id);
    const saved = await this.repo.save(p);
    return this.rescoreSeo(saved);
  }

  async remove(id: string) {
    const p = await this.findOne(id);
    await this.repo.remove(p);
    return { ok: true };
  }

  count() {
    return this.repo.count();
  }
}
