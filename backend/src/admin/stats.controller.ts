import { Controller, Get, UseGuards } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { PROGRAM_LABELS, Program, Role, TRACK_LABELS, TRACK_OF, Track } from '../common/roles.enum';
import { REGIONS } from '../common/regions';

const num = (v: any) => Number(v || 0);

/** One call with every number the admin statistics page needs. */
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
@Controller('admin/stats')
export class StatsController {
  constructor(private db: DataSource) {}

  private q(sql: string, params: any[] = []) {
    return this.db.query(sql, params);
  }

  @Get()
  async all() {
    const [roles, months, regionUsers, regionPartners, regionOrders, regionConsults, regionSalon] = await Promise.all([
      this.q(`SELECT role, COUNT(*) n FROM users GROUP BY role`),
      this.q(`SELECT to_char(date_trunc('month', "createdAt"), 'YYYY-MM') m, COUNT(*) n FROM users
              WHERE "createdAt" > now() - interval '6 months' GROUP BY 1 ORDER BY 1`),
      this.q(`SELECT region, role, COUNT(*) n FROM users WHERE region IS NOT NULL AND region <> '' GROUP BY region, role`),
      this.q(`SELECT region, COUNT(*) n FROM partner_profiles WHERE status = 'APPROVED' GROUP BY region`),
      this.q(`SELECT governorate region, COUNT(*) n, COALESCE(SUM(total), 0) s FROM orders WHERE status <> 'CANCELLED' GROUP BY governorate`),
      this.q(`SELECT region, COUNT(*) n FROM consultations GROUP BY region`),
      this.q(`SELECT region, COUNT(*) n, COALESCE(SUM("kidsCount"), 0) kids FROM salon_registrations GROUP BY region`),
    ]);
    const pick = (rows: any[], r: string, key = 'n') => num(rows.find((x) => x.region === r)?.[key]);
    const regions = REGIONS.map((r) => ({
      region: r,
      parents: num(regionUsers.find((x: any) => x.region === r && x.role === 'PARENT')?.n),
      students: num(regionUsers.find((x: any) => x.region === r && x.role === 'STUDENT')?.n),
      partners: pick(regionPartners, r),
      orders: pick(regionOrders, r),
      revenue: pick(regionOrders, r, 's'),
      consultations: pick(regionConsults, r),
      salonVisitors: pick(regionSalon, r),
    }));

    const [ordStatus, ordItems, delivered] = await Promise.all([
      this.q(`SELECT status, COUNT(*) n FROM orders GROUP BY status`),
      this.q(`SELECT items FROM orders WHERE status <> 'CANCELLED'`),
      this.q(`SELECT COALESCE(SUM(total), 0) s, COALESCE(SUM(discount), 0) d FROM orders WHERE status = 'DELIVERED'`),
    ]);
    const products = new Map<string, { title: string; qty: number; revenue: number }>();
    for (const o of ordItems) for (const it of o.items || []) {
      const p = products.get(it.productId) || { title: it.title, qty: 0, revenue: 0 };
      p.qty += num(it.qty); p.revenue += num(it.lineTotal);
      products.set(it.productId, p);
    }

    const [progCourses, progEnroll, lessonsDone, games, gameAvg] = await Promise.all([
      this.q(`SELECT program, COUNT(*) n FROM courses GROUP BY program`),
      this.q(`SELECT c.program, COUNT(*) n FROM enrollments e JOIN courses c ON c.id::text = e."courseId"::text GROUP BY c.program`),
      this.q(`SELECT COUNT(*) n FROM progress WHERE completed = true`),
      this.q(`SELECT COUNT(*) n FROM game_attempts`),
      this.q(`SELECT COALESCE(AVG(CASE WHEN "maxScore" > 0 THEN score * 100.0 / "maxScore" END), 0) a FROM game_attempts`),
    ]);
    const programs = (Object.values(Program) as Program[]).map((p) => ({
      program: p, label: PROGRAM_LABELS[p], track: TRACK_OF[p],
      courses: num(progCourses.find((x: any) => x.program === p)?.n),
      enrollments: num(progEnroll.find((x: any) => x.program === p)?.n),
    }));
    const tracks = (Object.values(Track) as Track[]).map((t) => ({
      track: t, label: TRACK_LABELS[t],
      courses: programs.filter((p) => p.track === t).reduce((a, p) => a + p.courses, 0),
      enrollments: programs.filter((p) => p.track === t).reduce((a, p) => a + p.enrollments, 0),
    }));

    const [revDist, revPending, consCat, consStatus, consAge, consHigh, partStatus, topPartners] = await Promise.all([
      this.q(`SELECT rating, COUNT(*) n FROM parent_reviews WHERE status = 'APPROVED' GROUP BY rating`),
      this.q(`SELECT COUNT(*) n FROM parent_reviews WHERE status = 'PENDING'`),
      this.q(`SELECT category, COUNT(*) n FROM consultations GROUP BY category`),
      this.q(`SELECT status, COUNT(*) n FROM consultations GROUP BY status`),
      this.q(`SELECT CASE WHEN "childAge" <= 5 THEN '3-5' WHEN "childAge" <= 8 THEN '6-8' WHEN "childAge" <= 12 THEN '9-12' ELSE '13+' END band, COUNT(*) n
              FROM consultations GROUP BY 1`),
      this.q(`SELECT COUNT(*) n FROM consultations WHERE ai->>'urgency' = 'HIGH' AND status IN ('NEW', 'SCHEDULED')`),
      this.q(`SELECT status, COUNT(*) n FROM partner_profiles GROUP BY status`),
      this.q(`SELECT p.organization, p.region, COUNT(DISTINCT m."studentId") students, COUNT(DISTINCT g.id) groups
              FROM partner_profiles p LEFT JOIN partner_groups g ON g."partnerId" = p."userId"::text LEFT JOIN group_members m ON m."groupId"::text = g.id::text
              WHERE p.status = 'APPROVED' GROUP BY p.id ORDER BY students DESC LIMIT 5`),
    ]);
    const ratingCount = revDist.reduce((a: number, r: any) => a + num(r.n), 0);
    const ratingSum = revDist.reduce((a: number, r: any) => a + num(r.n) * num(r.rating), 0);
    const toMap = (rows: any[], key: string) => Object.fromEntries(rows.map((r) => [r[key], num(r.n)]));

    return {
      users: { byRole: toMap(roles, 'role'), byMonth: months.map((m: any) => ({ month: m.m, n: num(m.n) })) },
      regions,
      orders: {
        byStatus: toMap(ordStatus, 'status'), revenueDelivered: num(delivered[0].s), discountsGiven: num(delivered[0].d),
        topProducts: [...products.values()].sort((a, b) => b.qty - a.qty).slice(0, 6),
      },
      learning: { tracks, programs, lessonsCompleted: num(lessonsDone[0].n), gamesPlayed: num(games[0].n), avgGameScore: Math.round(num(gameAvg[0].a)) },
      reviews: {
        approved: ratingCount, pending: num(revPending[0].n), average: ratingCount ? Math.round((ratingSum / ratingCount) * 10) / 10 : 0,
        distribution: [5, 4, 3, 2, 1].map((r) => ({ rating: r, n: num(revDist.find((x: any) => num(x.rating) === r)?.n) })),
      },
      consultations: { byCategory: toMap(consCat, 'category'), byStatus: toMap(consStatus, 'status'), byAge: toMap(consAge, 'band'), urgentOpen: num(consHigh[0].n) },
      partners: { byStatus: toMap(partStatus, 'status'), top: topPartners.map((p: any) => ({ ...p, students: num(p.students), groups: num(p.groups) })) },
    };
  }
}
