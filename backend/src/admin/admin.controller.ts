import { Controller, Get, UseGuards } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { Role, Program } from '../common/roles.enum';
import { User } from '../users/user.entity';
import { Course } from '../courses/course.entity';
import { Lesson } from '../courses/lesson.entity';
import { Enrollment } from '../courses/enrollment.entity';
import { Product } from '../products/product.entity';
import { PackageRequest } from '../packages/package-request.entity';
import { LearningPackage } from '../packages/learning-package.entity';
import { Order } from '../orders/order.entity';
import { PartnerProfile } from '../partners/partner.entities';
import { Consultation, ParentReview } from '../community/community.entities';
import { AssessmentAttempt, TestRequest } from '../assessments/assessment.entities';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
@Controller('admin')
export class AdminController {
  constructor(
    @InjectRepository(User) private users: Repository<User>,
    @InjectRepository(Course) private courses: Repository<Course>,
    @InjectRepository(Lesson) private lessons: Repository<Lesson>,
    @InjectRepository(Enrollment) private enrollments: Repository<Enrollment>,
    @InjectRepository(Product) private products: Repository<Product>,
    @InjectRepository(PackageRequest) private requests: Repository<PackageRequest>,
    @InjectRepository(LearningPackage) private packs: Repository<LearningPackage>,
    @InjectRepository(Order) private orders: Repository<Order>,
    @InjectRepository(PartnerProfile) private partners: Repository<PartnerProfile>,
    @InjectRepository(ParentReview) private reviews: Repository<ParentReview>,
    @InjectRepository(Consultation) private consults: Repository<Consultation>,
    @InjectRepository(AssessmentAttempt) private attempts: Repository<AssessmentAttempt>,
    @InjectRepository(TestRequest) private testRequests: Repository<TestRequest>,
  ) {}

  @Get('overview')
  async overview() {
    const [courses, published, lessons, students, teachers, parents, products, enrollments, packages, pendingRequests, newOrders, pendingPartners, pendingReviews, newConsultations, partnersTotal, testsToGrade, testRequests] =
      await Promise.all([
        this.courses.count(),
        this.courses.count({ where: { published: true } }),
        this.lessons.count(),
        this.users.count({ where: { role: Role.STUDENT } }),
        this.users.count({ where: { role: Role.TEACHER } }),
        this.users.count({ where: { role: Role.PARENT } }),
        this.products.count(),
        this.enrollments.count(),
        this.packs.count(),
        this.requests.count({ where: { status: 'PENDING' } }),
        this.orders.count({ where: { status: 'NEW' } }),
        this.partners.count({ where: { status: 'PENDING' } }),
        this.reviews.count({ where: { status: 'PENDING' } }),
        this.consults.count({ where: { status: 'NEW' } }),
        this.partners.count({ where: { status: 'APPROVED' } }),
        this.attempts.count({ where: { status: In(['SUBMITTED', 'GRADED']) } }),
        this.testRequests.count({ where: { status: 'PENDING' } }),
      ]);

    const byProgram: Record<string, number> = {};
    for (const p of Object.values(Program)) {
      byProgram[p] = await this.courses.count({ where: { program: p as Program } });
    }

    return {
      courses, published, drafts: courses - published, lessons,
      students, teachers, parents, products, enrollments, byProgram, packages, pendingRequests, newOrders, pendingPartners, pendingReviews, newConsultations, partners: partnersTotal, testsToGrade, testRequests, testsBadge: testsToGrade + testRequests,
    };
  }
}
