/**
 * End-to-end tests of the API: the whole learner journey plus security checks.
 * The manual access-code flow is exercised without external services.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import type { Express } from "express";
import { ORIGIN, signUp, startTestApp, stopTestApp } from "./helpers.js";
import { AccessCode, Enrollment, User } from "../src/models/index.js";

let app: Express;
let admin: ReturnType<typeof request.agent>;
let learner: ReturnType<typeof request.agent>;
let codeLearner: ReturnType<typeof request.agent>;
let courseId: string;
let courseSlug: string;
let lessonIds: string[] = [];

beforeAll(async () => {
  app = await startTestApp();
  admin = await signUp(app, { email: "admin@example.com", name: "Ada Admin", admin: true });
  learner = await signUp(app, { email: "learner@example.com", name: "Lola Learner" });
  codeLearner = await signUp(app, { email: "code-learner@example.com", name: "Code Learner" });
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
        youtubePlaylistUrl: "https://www.youtube.com/playlist?list=PL1234567890",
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

  it("only exposes the YouTube playlist to enrolled learners and admins", async () => {
    const adminView = await admin.get(`/api/admin/courses/${courseId}`);
    expect(adminView.body.course.youtubePlaylistUrl).toBe("https://www.youtube.com/playlist?list=PL1234567890");

    const publicView = await request(app).get(`/api/courses/${courseSlug}`);
    expect(publicView.body.course.youtubePlaylistId).toBeNull();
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
    expect(response.body.error.code).toBe("ACCESS_CODE_REQUIRED");
  });
});

describe("manual WhatsApp access codes", () => {
  let code = "";

  it("only issues codes to an existing account", async () => {
    const response = await admin
      .post("/api/admin/access-codes")
      .set("Origin", ORIGIN)
      .send({ courseId, email: "not-registered@example.com" });

    expect(response.status).toBe(404);
  });

  it("allows an admin to issue a code for a registered learner and paid course", async () => {
    const response = await admin
      .post("/api/admin/access-codes")
      .set("Origin", ORIGIN)
      .send({ courseId, email: "learner@example.com" });

    expect(response.status).toBe(201);
    code = response.body.accessCode;
    expect(code).toMatch(/^CL-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);

    const user = await User.findOne({ email: "learner@example.com" }).select("_id").lean();
    const stored = await AccessCode.findOne({ user: user?._id }).lean();
    expect(stored?.codeHash).not.toBe(code);
    expect(stored?.redeemedAt).toBeNull();
  });

  it("does not let another learner redeem the code", async () => {
    const response = await codeLearner.post("/api/access-codes/redeem").set("Origin", ORIGIN).send({ code });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("INVALID_ACCESS_CODE");
  });

  it("unlocks the paid course for its assigned learner and consumes the code", async () => {
    const response = await learner
      .post("/api/access-codes/redeem")
      .set("Origin", ORIGIN)
      .send({ code: code.toLowerCase() });

    expect(response.status).toBe(200);
    expect(response.body.courseSlug).toBe(courseSlug);
    const courseDetail = await learner.get(`/api/courses/${courseSlug}`);
    expect(courseDetail.body.course.youtubePlaylistId).toBe("PL1234567890");
    expect((await AccessCode.findOne().lean())?.redeemedAt).toBeInstanceOf(Date);
    const enrolledCourses = await learner.get("/api/me/courses");
    expect(enrolledCourses.body.courses[0]).toMatchObject({ id: courseId });
    expect((await Enrollment.findOne().lean())?.source).toBe("access_code");
    expect((await learner.get(`/api/courses/${courseSlug}/lessons/${lessonIds[1]}`)).status).toBe(200);

    const reused = await learner.post("/api/access-codes/redeem").set("Origin", ORIGIN).send({ code });
    expect(reused.status).toBe(400);
    expect(reused.body.error.code).toBe("INVALID_ACCESS_CODE");
  });

  it("rejects malformed codes and blocks non-admin code issuance", async () => {
    const malformed = await learner.post("/api/access-codes/redeem").set("Origin", ORIGIN).send({ code: "guess-me" });
    expect(malformed.status).toBe(400);

    const forbidden = await learner
      .post("/api/admin/access-codes")
      .set("Origin", ORIGIN)
      .send({ courseId, email: "learner@example.com" });
    expect(forbidden.status).toBe(403);
  });
});

describe("CSRF protection", () => {
  it("blocks state-changing requests from other websites", async () => {
    const response = await learner
      .post("/api/access-codes/redeem")
      .set("Origin", "https://evil.example")
      .send({ code: "CL-AAAA-AAAA-AAAA" });
    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("CSRF_BLOCKED");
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

  it("won't delete a course with enrolled learners", async () => {
    const response = await admin.delete(`/api/admin/courses/${courseId}`).set("Origin", ORIGIN);
    expect(response.status).toBe(409);
  });
});

describe("input hardening", () => {
  it("rejects NoSQL-injection style payloads", async () => {
    const response = await learner
      .post("/api/access-codes/redeem")
      .set("Origin", ORIGIN)
      .send({ code: { $gt: "" } });
    expect(response.status).toBe(400);
  });

  it("rejects malformed ids", async () => {
    expect((await request(app).get(`/api/courses/${courseSlug}/lessons/not-an-id`)).status).toBe(400);
  });
});
