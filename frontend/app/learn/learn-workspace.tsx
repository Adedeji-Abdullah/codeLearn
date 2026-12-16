"use client";

/**
 * Code Studio: a practice playground. Pick a language, play with starter code in
 * the editor, then jump into a real course for that language.
 *
 * The starter code and topic hints below are static practice material. Real
 * courses, lessons and videos come from the API (managed in the admin area).
 */
import { useEffect, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { LoadingState } from "@/components/ui/states";
import { useSession } from "@/lib/auth-client";
import { formatPrice, initials, pluralize } from "@/lib/format";
import { useCourses } from "@/lib/queries";

type LanguageId =
  | "html"
  | "javascript"
  | "python"
  | "django"
  | "express"
  | "AI"
  | "mongodb"
  | "C"
  | "Php"
  | "Appwrite"
  | "TailwindCss";

/** A suggested topic for this language (shown as a hint, not a real lesson). */
type Lesson = {
  title: string;
  detail: string;
};

type Language = {
  id: LanguageId;
  name: string;
  label: string;
  mark: string;
  fileName: string;
  description: string;
  challenge: string;
  starterCode: string;
  lessons: Lesson[];
};

const languages: Language[] = [
  {
    id: "html",
    name: "HTML & CSS",
    label: "HTML & CSS",
    mark: "</>",
    fileName: "index.html",
    description: "Build and style your first web page.",
    challenge: "Create a welcome card",
    starterCode: `<main class="welcome-card">
  <span class="eyebrow">A LITTLE ABOUT ME</span>
  <h1>Hello, world!</h1>
  <p>I'm learning to build for the web.</p>
  <a href="#about">Get to know me</a>
</main>

<style>
  .welcome-card {
    max-width: 480px;
    padding: 32px;
    border-radius: 20px;
    background: #f1edff;
  }
</style>`,
    lessons: [
      { title: "Your very first web page", detail: "HTML basics · Beginner" },
      {
        title: "Make it look good with CSS",
        detail: "Styles & colors · Beginner",
      },
      { title: "Layouts that just work", detail: "Flexbox & grid · Beginner" },
      {
        title: "Add personality with hover states",
        detail: "Transitions · Practice",
      },
    ],
  },
  {
    id: "javascript",
    name: "JavaScript",
    label: "JavaScript",
    mark: "JS",
    fileName: "script.js",
    description: "Add logic and interaction to your ideas.",
    challenge: "Make a friendly greeting",
    starterCode: `const learner = {
  name: "Jamie",
  goal: "build something great",
};

function greet(person) {
  return \`Hello, \${person.name}!\`;
}

const message = greet(learner);
console.log(message);

// Your next idea starts here`,
    lessons: [
      {
        title: "JavaScript from the beginning",
        detail: "Variables & values · Beginner",
      },
      { title: "Functions that do the work", detail: "Functions · Beginner" },
      {
        title: "Make your first interactive page",
        detail: "DOM basics · Beginner",
      },
      {
        title: "Events, clicks, and little surprises",
        detail: "Event listeners · Practice",
      },
    ],
  },
  {
    id: "python",
    name: "Python",
    label: "Python",
    mark: "Py",
    fileName: "hello.py",
    description: "Write clear, useful code from day one.",
    challenge: "Write a tiny introduction",
    starterCode: `learner = {
    "name": "Jamie",
    "goal": "build something great",
}

def introduce(person):
    name = person["name"]
    return f"Hello, I'm {name}!"

message = introduce(learner)
print(message)

# Your next idea starts here`,
    lessons: [
      {
        title: "Python, meet your first program",
        detail: "Print & variables · Beginner",
      },
      {
        title: "Lists, loops, and little patterns",
        detail: "Lists & loops · Beginner",
      },
      {
        title: "Write your own helpful functions",
        detail: "Functions · Beginner",
      },
      {
        title: "Make a mini command-line app",
        detail: "Practice project · Beginner",
      },
    ],
  },
  {
    id: "django",
    name: "Django",
    label: "Django",
    mark: "DJ",
    fileName: "views.py",
    description: "Build reliable web applications with Python.",
    challenge: "Create your first view",
    starterCode: `from django.http import HttpResponse

def welcome(request):
    return HttpResponse("Welcome to your Django app!")

# Your next view starts here`,
    lessons: [
      {
        title: "Set up your Django project",
        detail: "Projects & apps · Beginner",
      },
      {
        title: "Create views and routes",
        detail: "URLs & views · Beginner",
      },
      {
        title: "Design pages with templates",
        detail: "Templates · Beginner",
      },
      {
        title: "Build a working contact form",
        detail: "Forms · Practice",
      },
    ],
  },
  {
    id: "express",
    name: "Express",
    label: "Express",
    mark: "Ex",
    fileName: "app.js",
    description: "Create fast APIs and web servers with Node.js.",
    challenge: "Build a friendly API",
    starterCode: `const express = require("express");

const app = express();

app.get("/", (request, response) => {
  response.json({ message: "Welcome to Express!" });
});

app.listen(3000);

// Your next route starts here`,
    lessons: [
      {
        title: "Start an Express server",
        detail: "Node.js & Express · Beginner",
      },
      {
        title: "Handle routes and requests",
        detail: "Routing · Beginner",
      },
      {
        title: "Work with JSON responses",
        detail: "REST APIs · Beginner",
      },
      {
        title: "Create a small task API",
        detail: "Practice project · Beginner",
      },
    ],
  },
  {
    id: "AI",
    name: "AI",
    label: "AI",
    mark: "AI",
    fileName: "assistant.py",
    description: "Explore models, prompts, and intelligent features.",
    challenge: "Create a simple assistant",
    starterCode: `def answer(question):
    return f"Here's a helpful response to: {question}"

question = input("Ask a question: ")
print(answer(question))

# Try improving the response logic`,
    lessons: [
      {
        title: "Understand how AI models work",
        detail: "AI concepts · Beginner",
      },
      {
        title: "Write clear and useful prompts",
        detail: "Prompt engineering · Beginner",
      },
      {
        title: "Structure model inputs and outputs",
        detail: "Data & responses · Beginner",
      },
      {
        title: "Build a small AI assistant",
        detail: "Practice project · Beginner",
      },
    ],
  },
  {
    id: "mongodb",
    name: "MongoDB",
    label: "MongoDB",
    mark: "MG",
    fileName: "database.js",
    description: "Store and query flexible document data.",
    challenge: "Create a small learner record",
    starterCode: `const learner = {
  name: "Jamie",
  goal: "Learn MongoDB",
  level: "beginner",
};

console.log("Learner document:", learner);

// Add more fields to the document`,
    lessons: [
      {
        title: "Start with MongoDB documents",
        detail: "Collections & documents · Beginner",
      },
      {
        title: "Create and update records",
        detail: "CRUD operations · Beginner",
      },
      {
        title: "Filter and sort query results",
        detail: "MongoDB queries · Beginner",
      },
      {
        title: "Build a data-backed app",
        detail: "Practice project · Beginner",
      },
    ],
  },
  {
    id: "C",
    name: "C",
    label: "C",
    mark: "C",
    fileName: "hello.c",
    description: "Learn low-level fundamentals and fast programs.",
    challenge: "Print a friendly introduction",
    starterCode: `#include <stdio.h>

int main(void) {
    char name[] = "Jamie";
    printf("Hello, I'm %s!\\n", name);
    return 0;
}`,
    lessons: [
      {
        title: "Write your first C program",
        detail: "Compilers & main · Beginner",
      },
      {
        title: "Variables and data types",
        detail: "Types & memory · Beginner",
      },
      {
        title: "Use loops and conditions",
        detail: "Control flow · Beginner",
      },
      {
        title: "Build a number guessing game",
        detail: "Practice project · Beginner",
      },
    ],
  },
  {
    id: "Php",
    name: "PHP",
    label: "PHP",
    mark: "PHP",
    fileName: "index.php",
    description: "Power dynamic websites and server-side pages.",
    challenge: "Create a PHP greeting",
    starterCode: `<?php
$name = "Jamie";
echo "Hello, I'm " . $name . "!";

// Add the next PHP feature`,
    lessons: [
      {
        title: "Write your first PHP page",
        detail: "Syntax & output · Beginner",
      },
      {
        title: "Work with variables and arrays",
        detail: "Data types · Beginner",
      },
      {
        title: "Handle forms and sessions",
        detail: "Web requests · Beginner",
      },
      {
        title: "Build a feedback page",
        detail: "Practice project · Beginner",
      },
    ],
  },
  {
    id: "Appwrite",
    name: "Appwrite",
    label: "Appwrite",
    mark: "AW",
    fileName: "main.js",
    description: "Add auth, databases, and storage to your app.",
    challenge: "Create a profile document",
    starterCode: `const profile = {
  name: "Jamie",
  role: "learner",
};

console.log("Profile ready:", profile);

// Add Appwrite actions here`,
    lessons: [
      {
        title: "Set up an Appwrite project",
        detail: "Platforms & SDK · Beginner",
      },
      {
        title: "Add account registration",
        detail: "Authentication · Beginner",
      },
      {
        title: "Create and read documents",
        detail: "Databases · Beginner",
      },
      {
        title: "Build a cloud-backed profile",
        detail: "Practice project · Beginner",
      },
    ],
  },
  {
    id: "TailwindCss",
    name: "Tailwind CSS",
    label: "Tailwind CSS",
    mark: "TW",
    fileName: "index.html",
    description: "Design polished interfaces with utility classes.",
    challenge: "Style a profile card",
    starterCode: `<main class="mx-auto mt-16 max-w-sm rounded-2xl bg-white p-8 shadow-lg">
  <h1 class="text-2xl font-bold text-slate-900">Hello, Jamie!</h1>
  <p class="mt-2 text-slate-600">I am learning Tailwind CSS.</p>
</main>

<!-- Add utility classes to customize this card -->`,
    lessons: [
      {
        title: "Set up Tailwind in a project",
        detail: "Setup & utilities · Beginner",
      },
      {
        title: "Control color and typography",
        detail: "Design utilities · Beginner",
      },
      {
        title: "Build layouts with flexbox",
        detail: "Layout utilities · Beginner",
      },
      {
        title: "Create a responsive landing page",
        detail: "Practice project · Beginner",
      },
    ],
  },
];

/** The language name used for courses in the catalog (e.g. "HTML & CSS"). */
function courseLanguageFor(language: Language) {
  return language.name;
}

function CoursesForLanguage({ language }: { language: Language }) {
  const courses = useCourses({ language: courseLanguageFor(language) });

  return (
    <section className="video-panel" aria-labelledby="video-heading">
      <div className="panel-heading video-panel-heading">
        <div>
          <span className="studio-step">
            STEP 03 <i>·</i> WATCH &amp; LEARN
          </span>
          <h2 id="video-heading">{language.name} courses</h2>
        </div>
        <span className="video-counter">{pluralize(courses.data?.length ?? 0, "course")}</span>
      </div>

      {courses.isPending ? (
        <LoadingState label="Finding courses..." />
      ) : courses.data && courses.data.length > 0 ? (
        <>
          <Link className={`featured-lesson featured-${language.id}`} href={`/courses/${courses.data[0]!.slug}`}>
            <span className="featured-visual">
              <span className="featured-orbit orbit-a" />
              <span className="featured-orbit orbit-b" />
              <span className={`featured-code featured-code-${language.id}`}>{language.mark}</span>
              <span className="featured-play">
                <Icon name="play" size={17} />
              </span>
              <span className="featured-duration">{formatPrice(courses.data[0]!.price).toUpperCase()}</span>
            </span>
            <span className="featured-copy">
              <span className="featured-eyebrow">
                START HERE <Icon name="arrow" size={12} />
              </span>
              <strong>{courses.data[0]!.title}</strong>
              <small>{pluralize(courses.data[0]!.lessonCount, "video lesson")}</small>
            </span>
          </Link>

          {courses.data.length > 1 ? (
            <>
              <div className="lesson-list-heading">
                <h3>More {language.label} courses</h3>
              </div>
              <div className="lesson-list">
                {courses.data.slice(1).map((course, index) => (
                  <Link className="lesson-row" href={`/courses/${course.slug}`} key={course.id}>
                    <span className={`lesson-thumbnail lesson-thumbnail-${language.id}`}>
                      <span>{String(index + 2).padStart(2, "0")}</span>
                      <span className="lesson-play">
                        <Icon name="play" size={12} />
                      </span>
                    </span>
                    <span className="lesson-info">
                      <strong>{course.title}</strong>
                      <small>
                        {pluralize(course.lessonCount, "lesson")} · {formatPrice(course.price)}
                      </small>
                    </span>
                    <Icon name="chevron" size={15} />
                  </Link>
                ))}
              </div>
            </>
          ) : null}
        </>
      ) : (
        <>
          <div className="lesson-list-heading">
            <h3>Topics to explore</h3>
            <span>Courses for {language.label} are coming soon</span>
          </div>
          <div className="lesson-list">
            {language.lessons.map((lesson, index) => (
              <div className="lesson-row" key={lesson.title}>
                <span className={`lesson-thumbnail lesson-thumbnail-${language.id}`}>
                  <span>{String(index + 1).padStart(2, "0")}</span>
                </span>
                <span className="lesson-info">
                  <strong>{lesson.title}</strong>
                  <small>{lesson.detail}</small>
                </span>
              </div>
            ))}
          </div>
        </>
      )}

      <div className="video-disclaimer">
        <Icon name="compass" size={13} />
        <span>
          <Link href="/courses">Browse every course</Link> in the catalog.
        </span>
      </div>
    </section>
  );
}

export default function LearnWorkspace({ initialLanguage }: { initialLanguage: LanguageId }) {
  const { data: session } = useSession();
  const [activeId, setActiveId] = useState(initialLanguage);
  // One editable draft per language, starting from its starter code.
  const [drafts, setDrafts] = useState<Record<LanguageId, string>>(
    () => Object.fromEntries(languages.map((language) => [language.id, language.starterCode])) as Record<LanguageId, string>,
  );

  const activeLanguage = languages.find((language) => language.id === activeId) ?? languages[0]!;
  const code = drafts[activeId];
  const lineCount = code.split("\n").length;
  const hasEdits = languages.some((language) => drafts[language.id] !== language.starterCode);

  // Warn before leaving the page if the learner changed any code (it isn't saved anywhere).
  useEffect(() => {
    if (!hasEdits) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasEdits]);

  function updateCode(value: string) {
    setDrafts((current) => ({ ...current, [activeId]: value }));
  }

  return (
    <main className="studio-page">
      <section>
        <header className="studio-topbar">
          <Link className="studio-brand" href="/" aria-label="AL codelearn dashboard">
            <span className="studio-brand-mark">&lt;/&gt;</span>
            <span>
              codelearn<span>.</span>
            </span>
          </Link>
          <div className="studio-topbar-right">
            <span className="studio-workspace-label">LEARNING STUDIO</span>
            <Link className="studio-back-link" href="/">
              <Icon name="back" size={16} />
              <span>Back to dashboard</span>
            </Link>
            <span className="studio-avatar" aria-label={session?.user.name ?? "You"}>
              {initials(session?.user.name)}
            </span>
          </div>
        </header>

        <div className="studio-content">
          <section className="studio-intro">
            <div>
              <p className="studio-kicker">
                <span /> YOUR NEXT CHAPTER STARTS HERE
              </p>
              <h1>Learn by building.</h1>
              <p className="studio-intro-copy">
                Pick a language, try it out in the editor, then jump into a course to keep going.
              </p>
            </div>
            <div className="studio-level">
              <span className="level-spark">
                <Icon name="spark" size={16} />
              </span>
              <span>
                <strong>Beginner friendly</strong>
                <small>Learn at your own pace</small>
              </span>
            </div>
          </section>

          <section className="language-picker" aria-labelledby="language-heading">
            <div className="language-picker-heading">
              <div>
                <span className="studio-step">STEP 01</span>
                <h2 id="language-heading">Choose what you want to learn</h2>
              </div>
              <span className="language-count">{languages.length} learning paths</span>
            </div>
            <div className="language-options" role="group" aria-label="Choose a programming language">
              {languages.map((language) => (
                <button
                  className={`language-option${activeId === language.id ? " selected" : ""}`}
                  key={language.id}
                  type="button"
                  aria-pressed={activeId === language.id}
                  onClick={() => setActiveId(language.id)}
                >
                  <span className={`language-mark language-mark-${language.id}`}>{language.mark}</span>
                  <span className="language-option-copy">
                    <strong>{language.name}</strong>
                    <small>{language.description}</small>
                  </span>
                  <span className="language-radio" />
                </button>
              ))}
            </div>
          </section>

          <div className="studio-grid">
            <section className="practice-panel" aria-labelledby="practice-heading">
              <div className="panel-heading">
                <div>
                  <span className="studio-step">
                    STEP 02 <i>·</i> PRACTICE
                  </span>
                  <h2 id="practice-heading">Try it yourself</h2>
                </div>
                <span className="editor-language">
                  <span className={`language-dot language-dot-${activeLanguage.id}`} />
                  {activeLanguage.label}
                </span>
              </div>

              <div className="challenge-card">
                <span className="challenge-number">01</span>
                <div>
                  <span className="challenge-label">YOUR FIRST MINI CHALLENGE</span>
                  <h3>{activeLanguage.challenge}</h3>
                  <p>{activeLanguage.description} Feel free to change anything in the editor below.</p>
                </div>
                <span className="challenge-spark">
                  <Icon name="spark" size={18} />
                </span>
              </div>

              <div className="editor-card">
                <div className="editor-toolbar">
                  <div className="editor-file">
                    <span className={`file-dot file-dot-${activeLanguage.id}`} />
                    {activeLanguage.fileName}
                  </div>
                  <span className="editor-mode">EDITABLE</span>
                </div>
                <div className="editor-body">
                  <div className="line-numbers" aria-hidden="true">
                    {Array.from({ length: lineCount }, (_, index) => (
                      <span key={index}>{index + 1}</span>
                    ))}
                  </div>
                  <textarea
                    aria-label={`Code editor for ${activeLanguage.name}`}
                    autoCapitalize="off"
                    autoComplete="off"
                    autoCorrect="off"
                    className="code-textarea"
                    spellCheck={false}
                    value={code}
                    onChange={(event) => updateCode(event.target.value)}
                  />
                </div>
                <div className="editor-footer">
                  <span>
                    <span className="editor-ready-dot" /> Ready to edit
                  </span>
                  <span>{lineCount} lines</span>
                </div>
              </div>

              <div className="editor-note">
                <span className="note-icon">
                  <Icon name="book" size={16} />
                </span>
                <p>Your code stays in this page. Pick a course on the right when you’re ready for the next step.</p>
              </div>
            </section>

            <CoursesForLanguage language={activeLanguage} />
          </div>
        </div>
      </section>
    </main>
  );
}
