# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, MongoDB (Mongoose), Socket.IO, Auth.js v5, Razorpay, Cloudinary, Framer Motion, Radix UI, Zustand, Upstash Redis, pnpm (Turborepo monorepo)

## Users

**Primary: Learners** — People seeking to acquire new skills through structured online courses. They browse, purchase, and consume course content (video, quizzes, assignments), track progress, earn certificates, and engage with instructors via pay-per-message chat.

**Secondary: Instructors** — Subject-matter experts who create and sell courses. They build curriculum (sections, lessons, quizzes), set pricing, manage coupons, monitor student analytics, and earn revenue through course sales and message credits.

**Tertiary: Platform Admins** — Operators who oversee the marketplace. They manage users, track platform-wide revenue and engagement, manage coupons system-wide, and handle maintenance.

## Product Purpose

Brainnest is a next-generation Learning Management System (LMS) that combines traditional course delivery with a novel **pay-per-message consultation model**. Instructors monetize direct access: students buy message credits to chat with instructors in real time (Socket.IO), creating a revenue stream beyond course sales. The platform handles the full lifecycle — course creation, purchase, consumption, certification, and instructor-student dialogue — with real-time analytics for all roles.

Success means: high course completion rates, active instructor-student engagement via chat, and sustainable revenue from both course sales and message credits.

## Positioning

Unlike standard LMS platforms (Teachable, Kajabi, Udemy), Brainnest's **meaningfully different mechanism** is the pay-per-message credit system that turns instructor access into a metered, purchasable resource. This creates a direct incentive for instructors to be responsive and for students to value each interaction. The real-time Socket.IO layer makes it feel like live tutoring, not async forum support.

## Operating Context

**Workflows:**
- Student: Sign up → Browse courses → Purchase (Razorpay) → Consume content (video, PDF, quizzes) → Track progress → Chat with instructor (buy credits → send message) → Earn certificate
- Instructor: Create profile → Build course (sections, lessons, quizzes) → Set pricing/coupons → Publish → Monitor student progress & chat analytics → Withdraw earnings
- Admin: Dashboard overview → User management → Revenue tracking → Coupon management → System analytics

**Environments:** Web-first (responsive), deployed on Vercel. MongoDB Atlas for data. Razorpay for payments (India/international). Cloudinary for media. Upstash Redis for caching/rate-limiting. Socket.IO server runs alongside Next.js (custom server or Worker app).

**Roles & Permissions:** Auth.js v5 with role-based access (student, instructor, admin). JWT sessions (30-day). Protected routes per role.

**Terminology:** Course, Section, Lesson, Quiz, Certificate, Message Credit, Wallet, Doubt Thread, Coupon, Revenue Share.

## Capabilities and Constraints

**Confirmed functionality:**
- Course CRUD with rich content editor (Tiptap), video uploads (Cloudinary), interactive quizzes
- Student progress tracking with real-time updates
- Auto-generated PDF certificates (pdfkit)
- Pay-per-message chat: students buy credits → real-time Socket.IO chat with instructors
- Razorpay integration: one-time course purchases, coupon codes, subscription-ready
- Role-based dashboards (student, instructor, admin) with analytics (Recharts, ApexCharts)
- Multi-provider OAuth (Google, GitHub) + credentials via Auth.js v5
- Wallet system for tracking instructor earnings and student credit purchases
- Doubt threads for async Q&A attached to lessons
- Review/rating system for courses
- Search and category filtering

**Technical constraints:**
- Next.js 15 with App Router and Server Components; Turbopack for dev
- MongoDB with Mongoose; no SQL
- pnpm workspaces (Turborepo): apps/web, apps/Chat (Socket.IO), apps/Worker (background jobs)
- Server-only modules for sensitive operations
- Rate limiting via Upstash Redis

**Undecided / Open:**
- Mobile app (React Native) — planned Q1 2025
- Video conferencing (Zoom integration) — planned Q1 2025
- Multi-language support — planned Q2 2025
- Blockchain-verified certificates — planned Q2 2025

## Brand Commitments

**Name:** Brainnest (established, do not change)
**Voice:** Professional, encouraging, innovation-forward. "Revolutionizing Online Education with AI-Powered Learning"
**Visual identity:** Established in codebase (Tailwind config, component library using Radix + class-variance-authority). Primary palette appears to be blue/indigo with green accents for success states. Framer Motion for transitions.
**Assets:** Logo files in public/assets, instructor photos, course thumbnails, category icons.
**Personality:** Modern, trustworthy, ambitious (enterprise-grade security, scalable architecture).

## Evidence on Hand

- **Real content:** 50+ courses created, 10+ active users, $50+ revenue (per README)
- **Live demo:** https://brainnest-lms-fzqv.vercel.app/
- **Screenshots/UI preview:** Referenced in README badges (Responsive UI, UX Score 98%, Mobile Optimized)
- **Architecture diagram:** `apps/web/Architecture diagram/New Architecture.svg`
- **Instructor photos:** `apps/web/public/assets/instructors/` and `src/assets/instructors/`
- **Course thumbnails:** `apps/web/public/assets/courses/` and `src/assets/courses/`
- **Category icons:** `apps/web/public/assets/categories/` and `src/assets/categories/`
- **Banner images:** `apps/web/public/assets/banner/` and `src/assets/banner/`
- **Career card images:** `apps/web/public/assets/careers/` and `src/assets/careers/`
- **Section images:** `apps/web/public/assets/section/` and `src/assets/section/`
- **No fabricated testimonials, case studies, or press** — future work must not invent these.

## Product Principles

1. **Real-time first** — Synchronous communication (chat, live status) is a core differentiator, not an add-on.
2. **Instructor economics** — Every feature should strengthen the instructor's ability to earn (course sales + message credits + revenue sharing).
3. **Trust through transparency** — Real-time analytics, audit logging, and visible progress build confidence for all roles.
4. **Progress over perfection** — Ship working learning experiences; certificates and completion tracking motivate continuation.
5. **Platform as marketplace** — Admin tooling serves the ecosystem (coupons, revenue tracking, user management), not just content hosting.

## Accessibility & Inclusion

- Target: WCAG 2.1 AA for all user-facing surfaces
- Responsive design (mobile-first) — already implemented per README
- Semantic HTML, Radix UI primitives (accessible by default)
- Color contrast and focus states via Tailwind + tw-animate-css
- No product-specific accessibility requirements beyond standard established.