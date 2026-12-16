/**
 * End-to-end tests of the API: the whole learner journey plus security checks.
 * Paystack is mocked so no real money (or network) is involved.
 */
import { createHmac } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import request from "supertest";
import type { Express } from "express";
import { ORIGIN, signUp, startTestApp, stopTestApp } from "./helpers.js";
import { Payment, User } from "../src/models/index.js";

// Replace the real Paystack calls with fakes we control.
vi.mock("../src/lib/paystack.js", async (importOriginal) => {
  const original = await importOriginal<typeof import("../src/lib/paystack.js")>();
  return {
    ...original,
    initializeTransaction: vi.fn(async (input: { reference: string }) => ({
      authorization_url: `https://checkout.paystack.com/${input.reference}`,
      access_code: "fake",
      reference: input.reference,
    })),
    verifyTransaction: vi.fn(),
  };
});
const paystack = await import("../src/lib/paystack.js");

let app: Express;
let admin: ReturnType<typeof request.agent>;
let learner: ReturnType<typeof request.agent>;
let courseId: string;
let courseSlug: string;
let lessonIds: string[] = [];

beforeAll(async () => {
  app = await startTestApp();
  admin = await signUp(app, { email: "admin@example.com", name: "Ada Admin", admin: true });
  learner = await signUp(app, { email: "learner@example.com", name: "Lola Learner" });
});

afterAll(async () => {
  await stopTestApp();
});

describe("auth", () => {
  it("never lets a user choose their own role at sign-up", async () => {
    await request(app)
      .post("/api/auth/sign-up/email")
      .set("Origin", ORIGIN)
      .send({ email: "sneaky@example.com", password: "correct-horse-battery", name: "Sneaky", role: "admin" });
    const user = await User.findOne({ email: "sneaky@example.com" }).lean();
    expect(user?.role ?? "user").toBe("user");
  });

  it("stores hashed passwords, never plain text", async () => {
    const db = User.db.collection("account");
    const account = await db.findOne({ providerId: "credential" });
    expect(account?.password).toBeTruthy();
    expect(account?.password).not.toBe("correct-horse-battery");
  });

  it("blocks admin routes for normal learners and anonymous users", async () => {
    expect((await request(app).get("/api/admin/courses")).status).toBe(401);
    expect((await learner.get("/api/admin/courses")).status).toBe(403);
  });
});

describe("admin builds a course", () => {
  it("creates a course with sanitized rich text", async () => {
    const response = await admin
      .post("/api/admin/courses")
      .set("Origin", ORIGIN)
      .send({
        title: "JavaScript Essentials",
        language: "JavaScript",
        description: "<p>Learn JS</p><script>alert('xss')</script>",
        priceNaira: 5000,
        isPublished: true,
      });
    expect(response.status).toBe(201);
    courseId = response.body.course.id;
    courseSlug = response.body.course.slug;
    expect(courseSlug).toBe("javascript-essentials");
    expect(response.body.course.price).toBe(500_000); // ₦5,000 = 500,000 kobo
  });

  it("adds a module and lessons, extracting YouTube ids", async () => {
    const moduleRes = await admin.post(`/api/admin/courses/${courseId}/modules`).set("Origin", ORIGIN).send({ title: "Basics" });
    expect(moduleRes.status).toBe(201);
    const moduleId = moduleRes.body.module.id;

    for (const [index, title] of ["Variables", "Functions"].entries()) {
      const lessonRes = await admin
        .post(`/api/admin/modules/${moduleId}/lessons`)
        .set("Origin", ORIGIN)
        .send({
          title,
          content: `<p>${title}</p><img src=x onerror=alert(1)>`,
          youtubeUrl: "https://youtu.be/dQw4w9WgXcQ",
          durationMinutes: 10,
          isFreePreview: index === 0,
        });
      expect(lessonRes.status).toBe(201);
      expect(lessonRes.body.lesson.youtubeVideoId).toBe("dQw4w9WgXcQ");
      expect(lessonRes.body.lesson.content).not.toContain("onerror");
      lessonIds.push(lessonRes.body.lesson.id);
    }
  });

  it("rejects non-YouTube video links", async () => {
    const course = await admin.get(`/api/admin/courses/${courseId}`);
    const moduleId = course.body.course.modules[0].id;
    const response = await admin
      .post(`/api/admin/modules/${moduleId}/lessons`)
      .set("Origin", ORIGIN)
      .send({ title: "Bad", youtubeUrl: "https://evil.com/video" });
    expect(response.status).toBe(400);
  });
});

describe("catalog and access control", () => {
  it("lists the course publicly with stats", async () => {
    const response = await request(app).get("/api/courses?language=javascript");
    expect(response.status).toBe(200);
    expect(response.body.courses).toHaveLength(1);
    expect(response.body.courses[0]).toMatchObject({ lessonCount: 2, moduleCount: 1, totalMinutes: 20 });
  });

  it("shows free preview lessons to anyone, but locks paid lessons", async () => {
    const preview = await request(app).get(`/api/courses/${courseSlug}/lessons/${lessonIds[0]}`);
    expect(preview.status).toBe(200);
    expect(preview.body.access).toBe("preview");

    const locked = await learner.get(`/api/courses/${courseSlug}/lessons/${lessonIds[1]}`);
    expect(locked.status).toBe(403);
    expect(locked.body.error.code).toBe("NOT_ENROLLED");
  });

  it("refuses free enrollment into a paid course", async () => {
    const response = await learner.post(`/api/courses/${courseId}/enroll`).set("Origin", ORIGIN);
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("PAYMENT_REQUIRED");
  });
});

describe("CSRF protection", () => {
  it("blocks state-changing requests from other websites", async () => {
    const response = await learner
      .post("/api/payments/checkout")
      .set("Origin", "https://evil.example")
      .send({ courseId });
    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("CSRF_BLOCKED");
  });
});

describe("payments with Paystack", () => {
  let reference: string;

  it("starts checkout using the price from the database", async () => {
    const response = await learner.post("/api/payments/checkout").set("Origin", ORIGIN).send({ courseId, amount: 1 });
    // `amount` is not part of the schema... but checkout ignores the body except courseId.
    expect(response.status).toBe(201);
    reference = response.body.reference;
    expect(response.body.authorizationUrl).toContain(reference);
    expect(vi.mocked(paystack.initializeTransaction)).toHaveBeenCalledWith(expect.objectContaining({ amount: 500_000 }));
  });

  it("does NOT enroll when the paid amount is wrong", async () => {
    vi.mocked(paystack.verifyTransaction).mockResolvedValueOnce({
      id: 1, status: "success", reference, amount: 100, currency: "NGN", paid_at: new Date().toISOString(),
      channel: "card", customer: { email: "learner@example.com" }, metadata: {},
    });
    const response = await learner.get(`/api/payments/verify/${reference}`);
    expect(response.body.status).toBe("failed");
    const locked = await learner.get(`/api/courses/${courseSlug}/lessons/${lessonIds[1]}`);
    expect(locked.status).toBe(403);
  });

  it("enrolls after a verified, correct payment (and is idempotent)", async () => {
    const checkout = await learner.post("/api/payments/checkout").set("Origin", ORIGIN).send({ courseId });
    reference = checkout.body.reference;
    vi.mocked(paystack.verifyTransaction).mockResolvedValue({
      id: 2, status: "success", reference, amount: 500_000, currency: "NGN", paid_at: new Date().toISOString(),
      channel: "card", customer: { email: "learner@example.com" }, metadata: {},
    });

    const first = await learner.get(`/api/payments/verify/${reference}`);
    const second = await learner.get(`/api/payments/verify/${reference}`);
    expect(first.body).toMatchObject({ status: "success", courseSlug });
    expect(second.body.status).toBe("success");

    const unlocked = await learner.get(`/api/courses/${courseSlug}/lessons/${lessonIds[1]}`);
    expect(unlocked.status).toBe(200);
    expect(unlocked.body.access).toBe("enrolled");
  });

  it("hides other people's payments", async () => {
    const response = await admin.get(`/api/payments/verify/${reference}`);
    expect(response.status).toBe(404);
  });

  it("rejects webhooks with a bad signature and accepts signed ones", async () => {
    const body = JSON.stringify({ event: "charge.success", data: { reference } });
    const bad = await request(app)
      .post("/api/payments/webhook")
      .set("Content-Type", "application/json")
      .set("x-paystack-signature", "nope")
      .send(body);
    expect(bad.status).toBe(401);

    const signature = createHmac("sha512", process.env.PAYSTACK_SECRET_KEY!).update(body).digest("hex");
    const good = await request(app)
      .post("/api/payments/webhook")
      .set("Content-Type", "application/json")
      .set("x-paystack-signature", signature)
      .send(body);
    expect(good.status).toBe(200);
    expect((await Payment.findOne({ reference }).lean())?.status).toBe("success");
  });
});

describe("progress and certificates", () => {
  it("tracks progress and issues a certificate at 100%", async () => {
    const first = await learner.post(`/api/lessons/${lessonIds[0]}/complete`).set("Origin", ORIGIN);
    expect(first.body.progress).toMatchObject({ completedLessons: 1, totalLessons: 2, percent: 50 });
    expect(first.body.certificateCode).toBeNull();

    const second = await learner.post(`/api/lessons/${lessonIds[1]}/complete`).set("Origin", ORIGIN);
    expect(second.body.progress.percent).toBe(100);
    expect(second.body.certificateCode).toMatch(/^CL-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/);

    const verify = await request(app).get(`/api/certificates/${second.body.certificateCode}`);
    expect(verify.body.certificate).toMatchObject({ recipientName: "Lola Learner", courseTitle: "JavaScript Essentials" });
  });

  it("shows everything on the dashboard", async () => {
    const response = await learner.get("/api/me/dashboard?tzOffset=-60");
    expect(response.status).toBe(200);
    expect(response.body.stats).toMatchObject({ lessonsCompleted: 2, coursesCompleted: 1, certificates: 1, streakDays: 1 });
    expect(response.body.courses[0].progress.percent).toBe(100);
    expect(response.body.activity).toHaveLength(7);
  });

  it("refuses to track progress for courses you don't own", async () => {
    const response = await admin.post(`/api/lessons/${lessonIds[0]}/complete`).set("Origin", ORIGIN);
    expect(response.status).toBe(403);
  });

  it("won't delete a course people paid for", async () => {
    const response = await admin.delete(`/api/admin/courses/${courseId}`).set("Origin", ORIGIN);
    expect(response.status).toBe(409);
  });
});

describe("input hardening", () => {
  it("rejects NoSQL-injection style payloads", async () => {
    const response = await learner.post("/api/payments/checkout").set("Origin", ORIGIN).send({ courseId: { $gt: "" } });
    expect(response.status).toBe(400);
  });

  it("rejects malformed ids", async () => {
    expect((await request(app).get(`/api/courses/${courseSlug}/lessons/not-an-id`)).status).toBe(400);
  });
});
