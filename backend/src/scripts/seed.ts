/**
 * Fills an empty database with starter courses - one per programming language
 * that the original app had - so you have something to click around in.
 *
 *   npm run seed
 *
 * Requirements: at least one admin user (sign up, then `npm run make-admin -- you@example.com`).
 * Safe to re-run: courses whose slug already exists are skipped.
 * Lessons are created WITHOUT videos - add YouTube links from the admin screens.
 */
import { env } from "../config/env.js";
import { connectDatabase, disconnectDatabase } from "../config/db.js";
import { Course, CourseModule, Lesson, User } from "../models/index.js";
import { slugify } from "../lib/slug.js";

interface SeedCourse {
  title: string;
  language: string;
  summary: string;
  priceNaira: number;
  lessons: string[];
}

const seedCourses: SeedCourse[] = [
  { title: "HTML & CSS Foundations", language: "HTML & CSS", summary: "Build and style your first web page.", priceNaira: 0,
    lessons: ["Your very first web page", "Make it look good with CSS", "Layouts that just work", "Add personality with hover states"] },
  { title: "JavaScript Essentials", language: "JavaScript", summary: "Add logic and interaction to your ideas.", priceNaira: 5000,
    lessons: ["JavaScript from the beginning", "Functions that do the work", "Make your first interactive page", "Events, clicks, and little surprises"] },
  { title: "Python for Beginners", language: "Python", summary: "Write clear, useful code from day one.", priceNaira: 5000,
    lessons: ["Python, meet your first program", "Lists, loops, and little patterns", "Write your own helpful functions", "Make a mini command-line app"] },
  { title: "Django Web Apps", language: "Django", summary: "Build reliable web applications with Python.", priceNaira: 7500,
    lessons: ["Set up your Django project", "Create views and routes", "Design pages with templates", "Build a working contact form"] },
  { title: "Express APIs", language: "Express", summary: "Create fast APIs and web servers with Node.js.", priceNaira: 7500,
    lessons: ["Start an Express server", "Handle routes and requests", "Work with JSON responses", "Create a small task API"] },
  { title: "AI Fundamentals", language: "AI", summary: "Explore models, prompts, and intelligent features.", priceNaira: 10000,
    lessons: ["Understand how AI models work", "Write clear and useful prompts", "Structure model inputs and outputs", "Build a small AI assistant"] },
  { title: "MongoDB Basics", language: "MongoDB", summary: "Store and query flexible document data.", priceNaira: 5000,
    lessons: ["Start with MongoDB documents", "Create and update records", "Filter and sort query results", "Build a data-backed app"] },
  { title: "C Programming", language: "C", summary: "Learn low-level fundamentals and fast programs.", priceNaira: 5000,
    lessons: ["Write your first C program", "Variables and data types", "Use loops and conditions", "Build a number guessing game"] },
  { title: "PHP for the Web", language: "PHP", summary: "Power dynamic websites and server-side pages.", priceNaira: 5000,
    lessons: ["Write your first PHP page", "Work with variables and arrays", "Handle forms and sessions", "Build a feedback page"] },
  { title: "Appwrite Backend", language: "Appwrite", summary: "Add auth, databases, and storage to your app.", priceNaira: 5000,
    lessons: ["Set up an Appwrite project", "Add account registration", "Create and read documents", "Build a cloud-backed profile"] },
  { title: "Tailwind CSS in Practice", language: "Tailwind CSS", summary: "Design polished interfaces with utility classes.", priceNaira: 5000,
    lessons: ["Set up Tailwind in a project", "Control color and typography", "Build layouts with flexbox", "Create a responsive landing page"] },
];

async function run() {
  await connectDatabase(env.MONGO_URL);

  const admin = await User.findOne({ role: "admin" }).select("_id").lean();
  if (!admin) {
    console.error("No admin user found. Sign up, run `npm run make-admin -- <email>`, then seed again.");
    await disconnectDatabase();
    process.exit(1);
  }

  for (const seed of seedCourses) {
    const slug = slugify(seed.title);
    if (await Course.exists({ slug })) {
      console.log(`↷ skipping ${seed.title} (already exists)`);
      continue;
    }

    const course = await Course.create({
      title: seed.title,
      slug,
      language: seed.language,
      summary: seed.summary,
      description: `<p>${seed.summary}</p>`,
      level: "beginner",
      price: seed.priceNaira * 100,
      isPublished: true,
      createdBy: admin._id,
    });
    const module = await CourseModule.create({ course: course._id, title: "Getting started", position: 0 });
    await Lesson.insertMany(
      seed.lessons.map((title, position) => ({
        course: course._id,
        module: module._id,
        title,
        content: `<p>Notes for <strong>${title}</strong> go here. Edit them in the admin area.</p>`,
        durationMinutes: 15,
        position,
        isFreePreview: position === 0,
      })),
    );
    console.log(`✓ created ${seed.title}`);
  }

  await disconnectDatabase();
}

run().catch(async (error) => {
  console.error(error);
  await disconnectDatabase();
  process.exit(1);
});
