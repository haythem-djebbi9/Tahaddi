import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { Role } from '../common/roles.enum';
import { isRegion } from '../common/regions';

const num = (v: any) => Number(v || 0);
type Bucket = 'day' | 'week' | 'month';

/**
 * BI dashboard data: KPIs for a period (vs the previous period of the same length), time series bucketed by
 * day / week / month, and test results — optionally for one region.
 */
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
@Controller('admin/bi')
export class BiController {
  constructor(private db: DataSource) {}

  @Get()
  async bi(@Query('days') daysQ?: string, @Query('region') regionQ?: string) {
    const days = [7, 30, 90, 365].includes(Number(daysQ)) ? Number(daysQ) : 30;
    const region = isRegion(regionQ) ? regionQ : null;
    const bucket: Bucket = days <= 31 ? 'day' : days <= 120 ? 'week' : 'month';
    const now = new Date();
    const from = new Date(now.getTime() - days * 86400000);
    const prevFrom = new Date(from.getTime() - days * 86400000);

    // every metric: SQL with $1 = start, $2 = end, $3 = region (or null = all)
    const M: Record<string, { sql: string; sum?: boolean }> = {
      signups: { sql: `SELECT {T} FROM users u WHERE u."createdAt" >= $1 AND u."createdAt" < $2 AND ($3::text IS NULL OR u.region = $3)` },
      orders: { sql: `SELECT {T} FROM orders o WHERE o."createdAt" >= $1 AND o."createdAt" < $2 AND o.status <> 'CANCELLED' AND ($3::text IS NULL OR o.governorate = $3)` },
      revenue: { sql: `SELECT {T} FROM orders o WHERE o."createdAt" >= $1 AND o."createdAt" < $2 AND o.status <> 'CANCELLED' AND ($3::text IS NULL OR o.governorate = $3)`, sum: true },
      consultations: { sql: `SELECT {T} FROM consultations c WHERE c."createdAt" >= $1 AND c."createdAt" < $2 AND ($3::text IS NULL OR c.region = $3)` },
      lessons: { sql: `SELECT {T} FROM progress p JOIN users u ON u.id::text = p."studentId"::text WHERE p.completed = true AND p."completedAt" >= $1 AND p."completedAt" < $2 AND ($3::text IS NULL OR u.region = $3)` },
      games: { sql: `SELECT {T} FROM game_attempts g JOIN users u ON u.id::text = g."studentId"::text WHERE g."playedAt" >= $1 AND g."playedAt" < $2 AND ($3::text IS NULL OR u.region = $3)` },
      tests: { sql: `SELECT {T} FROM assessment_attempts a JOIN users u ON u.id::text = a."studentId"::text WHERE a."submittedAt" >= $1 AND a."submittedAt" < $2 AND ($3::text IS NULL OR u.region = $3)` },
      salonVisitors: { sql: `SELECT {T} FROM salon_registrations s WHERE s."createdAt" >= $1 AND s."createdAt" < $2 AND ($3::text IS NULL OR s.region = $3)` },
    };
    const dateCol: Record<string, string> = {
      signups: 'u."createdAt"', orders: 'o."createdAt"', revenue: 'o."createdAt"', consultations: 'c."createdAt"', lessons: 'p."completedAt"',
      games: 'g."playedAt"', tests: 'a."submittedAt"', salonVisitors: 's."createdAt"',
    };
    const agg = (k: string) => (M[k].sum ? 'COALESCE(SUM(o.total), 0)' : k === 'salonVisitors' ? 'COALESCE(SUM(s."kidsCount" + 1), 0)' : 'COUNT(*)');

    const kpis: Record<string, { value: number; prev: number }> = {};
    const series: Record<string, { t: string; v: number }[]> = {};
    const keys = Object.keys(M);
    await Promise.all(keys.map(async (k) => {
      const total = M[k].sql.replace('{T}', `${agg(k)} v`);
      const [cur] = await this.db.query(total, [from, now, region]);
      const [prev] = await this.db.query(total, [prevFrom, from, region]);
      kpis[k] = { value: Math.round(num(cur.v) * 1000) / 1000, prev: Math.round(num(prev.v) * 1000) / 1000 };
      const rows = await this.db.query(
        M[k].sql.replace('{T}', `date_trunc('${bucket}', ${dateCol[k]}) b, ${agg(k)} v`) + ' GROUP BY 1 ORDER BY 1', [from, now, region]);
      series[k] = this.fill(rows, from, now, bucket);
    }));

    const [avgTest] = await this.db.query(`SELECT AVG(a.grade20) v FROM assessment_attempts a JOIN users u ON u.id::text = a."studentId"::text
      WHERE a."submittedAt" >= $1 AND a."submittedAt" < $2 AND a.grade20 IS NOT NULL AND ($3::text IS NULL OR u.region = $3)`, [from, now, region]);
    const [avgTestPrev] = await this.db.query(`SELECT AVG(a.grade20) v FROM assessment_attempts a JOIN users u ON u.id::text = a."studentId"::text
      WHERE a."submittedAt" >= $1 AND a."submittedAt" < $2 AND a.grade20 IS NOT NULL AND ($3::text IS NULL OR u.region = $3)`, [prevFrom, from, region]);
    kpis.avgTest = { value: Math.round(num(avgTest.v) * 10) / 10, prev: Math.round(num(avgTestPrev.v) * 10) / 10 };

    const levels = await this.db.query(`SELECT a.level, COUNT(*) n FROM assessment_attempts a JOIN users u ON u.id::text = a."studentId"::text
      WHERE a.level <> '' AND ($1::text IS NULL OR u.region = $1) GROUP BY a.level`, [region]);
    const bySubject = await this.db.query(`SELECT COALESCE(NULLIF(t.subject, ''), t.title) subject, COUNT(*) n, AVG(a.grade20) avg
      FROM assessment_attempts a JOIN assessments t ON t.id::text = a."assessmentId"::text JOIN users u ON u.id::text = a."studentId"::text
      WHERE a.grade20 IS NOT NULL AND ($1::text IS NULL OR u.region = $1) GROUP BY 1 ORDER BY 2 DESC LIMIT 8`, [region]);
    const funnel = await this.db.query(`SELECT
      (SELECT COUNT(*) FROM users u WHERE u.role = 'STUDENT' AND ($1::text IS NULL OR u.region = $1)) students,
      (SELECT COUNT(DISTINCT e."studentId") FROM enrollments e JOIN users u ON u.id::text = e."studentId"::text WHERE ($1::text IS NULL OR u.region = $1)) enrolled,
      (SELECT COUNT(DISTINCT p."studentId") FROM progress p JOIN users u ON u.id::text = p."studentId"::text WHERE p.completed = true AND ($1::text IS NULL OR u.region = $1)) learning,
      (SELECT COUNT(DISTINCT a."studentId") FROM assessment_attempts a JOIN users u ON u.id::text = a."studentId"::text WHERE ($1::text IS NULL OR u.region = $1)) tested`, [region]);

    return {
      range: { days, from, to: now, bucket, region },
      kpis, series,
      tests: { levels: Object.fromEntries(levels.map((l: any) => [l.level, num(l.n)])), bySubject: bySubject.map((r: any) => ({ subject: r.subject, n: num(r.n), avg: Math.round(num(r.avg) * 10) / 10 })) },
      funnel: Object.fromEntries(Object.entries(funnel[0]).map(([k, v]) => [k, num(v)])),
    };
  }

  /** Zero-filled buckets from `from` to `to`, so every chart has the same x axis. */
  private fill(rows: any[], from: Date, to: Date, bucket: Bucket) {
    const key = (d: Date) => d.toISOString().slice(0, 10);
    const start = new Date(from);
    start.setUTCHours(0, 0, 0, 0);
    if (bucket === 'week') start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7)); // Monday, like date_trunc
    if (bucket === 'month') start.setUTCDate(1);
    const out: { t: string; v: number }[] = [];
    for (const d = new Date(start); d <= to; ) {
      const hit = rows.find((r) => key(new Date(r.b)) === key(d));
      out.push({ t: key(d), v: Math.round(num(hit?.v) * 1000) / 1000 });
      if (bucket === 'day') d.setUTCDate(d.getUTCDate() + 1);
      else if (bucket === 'week') d.setUTCDate(d.getUTCDate() + 7);
      else d.setUTCMonth(d.getUTCMonth() + 1);
    }
    return out;
  }
}
