"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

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

function Icon({
  name,
  size = 18,
}: {
  name: "arrow" | "back" | "book" | "external" | "play" | "spark";
  size?: number;
}) {
  const paths = {
    arrow: "M5 12h14m-6-6 6 6-6 6",
    back: "M19 12H5m6 6-6-6 6-6",
    book: "M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5zM4 5.5v16M8 7h8",
    external:
      "M14 4h6v6m-11 3L20 4M18 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h6",
    play: "m9 6 10 6-10 6z",
    spark: "m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3z",
  } satisfies Record<string, string>;

  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}

export default function LearnWorkspace({
  initialLanguage,
}: {
  initialLanguage: LanguageId;
}) {
  const router = useRouter();
  const [activeId, setActiveId] = useState(initialLanguage);
  const [drafts, setDrafts] = useState<Record<LanguageId, string>>({
    html: languages[0].starterCode,
    javascript: languages[1].starterCode,
    python: languages[2].starterCode,
    django: languages[3].starterCode,
    express: languages[4].starterCode,
    AI: languages[5].starterCode,
    mongodb: languages[6].starterCode,
    C: languages[7].starterCode,
    Php: languages[8].starterCode,
    Appwrite: languages[9].starterCode,
    TailwindCss: languages[10].starterCode,
  });
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [unlockedLanguages, setUnlockedLanguages] = useState<Set<LanguageId>>(
    new Set(),
  );
  const [accessCode, setAccessCode] = useState("");
  const [codeError, setCodeError] = useState("");
  const [isCheckingCode, setIsCheckingCode] = useState(false);
  const activeLanguage =
    languages.find((language) => language.id === activeId) ?? languages[0];
  const code = drafts[activeId];
  const lineCount = code.split("\n").length;
  const [name, setName] = useState("");

  useEffect(() => {
    const accessToken = localStorage.getItem("accessToken");

    if (!accessToken) {
      router.replace("/login");
      return;
    }

    async function verifyAccessToken() {
      try {
        const response = await fetch("https://codelearn-z8ow.onrender.com/me", {
          headers: { Authorization: `Bearer ${accessToken}` },
        });

        if (!response.ok) {
          localStorage.removeItem("accessToken");
          router.replace("/login");
          setIsError(true);
          setErrorMessage("Failed to authenticate user.");
          return;
        }

        setIsAuthenticated(true);
        const result = await response.json();
        console.log(result);
        console.log(result.user.name);
        setName(result.user.name);
        const firstChar = result.user.name.slice(0, 1);
        const secondChar = result.user.name.split(" ")[1]?.slice(0, 1);
        const secondChar2 = secondChar.toString();
        console.log("secondChar2" + secondChar2);
        // const secondChar = secondChar2.slice(0, 1);
        setName(firstChar + secondChar2);
      } catch {
        localStorage.removeItem("accessToken");
        router.replace("/login");
        setIsError(true);
        setErrorMessage("Failed to authenticate user.");
      } finally {
        setIsLoading(false);
      }
    }

    verifyAccessToken();
  }, [router]);

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      // Show a confirmation dialog when the user tries to leave the page
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, []);

  function updateCode(value: string) {
    setDrafts((current) => ({ ...current, [activeId]: value }));
  }

  function videoSearchUrl(title: string) {
    const query = `${activeLanguage.name} ${title} tutorial`;
    return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
  }

  async function unlockVideoLessons(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCodeError("");
    setIsCheckingCode(true);

    try {
      const response = await fetch("/api/lesson-access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language: activeLanguage.id, code: accessCode }),
      });

      if (!response.ok) {
        setCodeError(
          response.status === 401
            ? "That access code is not valid for this learning path."
            : "Video access could not be verified. Please try again later.",
        );
        return;
      }

      setUnlockedLanguages((current) =>
        new Set(current).add(activeLanguage.id),
      );
      setAccessCode("");
    } catch {
      setCodeError(
        "Video access could not be verified. Check your connection and try again.",
      );
    } finally {
      setIsCheckingCode(false);
    }
  }

  return (
    <main className="studio-page">
      {isLoading ? (
        <div className="studio-loading" role="status" aria-live="polite">
          <span className="studio-loading-spinner" aria-hidden="true" />
          <p>Checking your access...</p>
        </div>
      ) : isError ? (
        <div className="error-message">
          <p>{errorMessage}</p>
        </div>
      ) : isAuthenticated ? (
        <section>
          <header className="studio-topbar">
            <Link
              className="studio-brand"
              href="/"
              aria-label="Codewise dashboard"
            >
              <span className="studio-brand-mark">&lt;/&gt;</span>
              <span>
                codewise<span>.</span>
              </span>
            </Link>
            <div className="studio-topbar-right">
              <span className="studio-workspace-label">LEARNING STUDIO</span>
              <Link className="studio-back-link" href="/">
                <Icon name="back" size={16} />
                <span>Back to dashboard</span>
              </Link>
              <span className="studio-avatar" aria-label="Jamie Davis">
                {name}
              </span>
            </div>
          </header>

          <div className="studio-content">
            <section className="studio-intro">
              <div>
                {/* <h1 className="pb-4">Welcome back {name}</h1> */}
                <p className="studio-kicker">
                  <span /> YOUR NEXT CHAPTER STARTS HERE
                </p>
                <h1>Learn by building.</h1>
                <p className="studio-intro-copy">
                  Pick a language, try it out in the editor, then find a video
                  lesson to keep going.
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

            <section
              className="language-picker"
              aria-labelledby="language-heading"
            >
              <div className="language-picker-heading">
                <div>
                  <span className="studio-step">STEP 01</span>
                  <h2 id="language-heading">Choose what you want to learn</h2>
                </div>
                <span className="language-count">
                  {languages.length} learning paths
                </span>
              </div>
              <div
                className="language-options"
                role="group"
                aria-label="Choose a programming language"
              >
                {languages.map((language) => (
                  <button
                    className={`language-option${activeId === language.id ? " selected" : ""}`}
                    key={language.id}
                    type="button"
                    aria-pressed={activeId === language.id}
                    onClick={() => setActiveId(language.id)}
                  >
                    <span
                      className={`language-mark language-mark-${language.id}`}
                    >
                      {language.mark}
                    </span>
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
              <section
                className="practice-panel"
                aria-labelledby="practice-heading"
              >
                <div className="panel-heading">
                  <div>
                    <span className="studio-step">
                      STEP 02 <i>·</i> PRACTICE
                    </span>
                    <h2 id="practice-heading">Try it yourself</h2>
                  </div>
                  <span className="editor-language">
                    <span
                      className={`language-dot language-dot-${activeLanguage.id}`}
                    />
                    {activeLanguage.label}
                  </span>
                </div>

                <div className="challenge-card">
                  <span className="challenge-number">01</span>
                  <div>
                    <span className="challenge-label">
                      YOUR FIRST MINI CHALLENGE
                    </span>
                    <h3>{activeLanguage.challenge}</h3>
                    <p>
                      {activeLanguage.description} Feel free to change anything
                      in the editor below.
                    </p>
                  </div>
                  <span className="challenge-spark">
                    <Icon name="spark" size={18} />
                  </span>
                </div>

                <div className="editor-card">
                  <div className="editor-toolbar">
                    <div className="editor-file">
                      <span
                        className={`file-dot file-dot-${activeLanguage.id}`}
                      />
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
                  <p>
                    Your code stays in this page. Pick a video on the right when
                    you’re ready for the next step.
                  </p>
                </div>
              </section>

              <section className="video-panel" aria-labelledby="video-heading">
                <div className="panel-heading video-panel-heading">
                  <div>
                    <span className="studio-step">
                      STEP 03 <i>·</i> WATCH & LEARN
                    </span>
                    <h2 id="video-heading">
                      {activeLanguage.name} video lessons
                    </h2>
                  </div>
                  <span className="video-counter">
                    {activeLanguage.lessons.length} lessons
                  </span>
                </div>

                {unlockedLanguages.has(activeLanguage.id) ? (
                  <>
                    <a
                      className={`featured-lesson featured-${activeLanguage.id}`}
                      href={videoSearchUrl(activeLanguage.lessons[0].title)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <span className="featured-visual">
                        <span className="featured-orbit orbit-a" />
                        <span className="featured-orbit orbit-b" />
                        <span
                          className={`featured-code featured-code-${activeLanguage.id}`}
                        >
                          {activeLanguage.mark}
                        </span>
                        <span className="featured-play">
                          <Icon name="play" size={17} />
                        </span>
                        <span className="featured-duration">VIDEO LESSON</span>
                      </span>
                      <span className="featured-copy">
                        <span className="featured-eyebrow">
                          START HERE <Icon name="external" size={12} />
                        </span>
                        <strong>{activeLanguage.lessons[0].title}</strong>
                        <small>Open a video lesson on YouTube</small>
                      </span>
                    </a>

                    <div className="lesson-list-heading">
                      <h3>Keep learning</h3>
                      <span>Topics for {activeLanguage.label}</span>
                    </div>

                    <div className="lesson-list">
                      {activeLanguage.lessons.slice(1).map((lesson, index) => (
                        <a
                          className="lesson-row"
                          href={videoSearchUrl(lesson.title)}
                          key={lesson.title}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <span
                            className={`lesson-thumbnail lesson-thumbnail-${activeLanguage.id}`}
                          >
                            <span>{String(index + 2).padStart(2, "0")}</span>
                            <span className="lesson-play">
                              <Icon name="play" size={12} />
                            </span>
                          </span>
                          <span className="lesson-info">
                            <strong>{lesson.title}</strong>
                            <small>{lesson.detail}</small>
                          </span>
                          <Icon name="external" size={15} />
                        </a>
                      ))}
                    </div>

                    <div className="video-disclaimer">
                      <Icon name="external" size={13} />
                      <span>
                        Video links open matching {activeLanguage.label} lessons
                        on YouTube.
                      </span>
                    </div>
                  </>
                ) : (
                  <form
                    className="video-access-form"
                    onSubmit={unlockVideoLessons}
                  >
                    <label htmlFor="video-access-code">
                      Enter a {activeLanguage.label} access code to unlock these
                      video lessons.
                    </label>
                    <div className="video-access-controls">
                      <input
                        autoComplete="off"
                        id="video-access-code"
                        onChange={(event) => {
                          setAccessCode(event.target.value);
                          setCodeError("");
                        }}
                        placeholder="Enter access code"
                        type="password"
                        value={accessCode}
                      />
                      <div className="video-access-actions">
                        <button
                          className="video-access-unlock"
                          disabled={isCheckingCode || !accessCode.trim()}
                          type="submit"
                        >
                          {isCheckingCode ? "Checking..." : "Unlock videos"}
                        </button>
                        <button
                          className="video-access-get-code"
                          type="button"
                          onClick={() => {
                            console.log(activeLanguage);
                            const phone = "2348012345678"; // Your number with country code, no '+' or spaces
                            const message =
                              `Hello! I would like to make an inquiry for ${activeLanguage.name}`;
                            const url = `https://wa.me/2347046378687?text=${encodeURIComponent(message)}`;
                            window.open(url, "_blank", "noopener,noreferrer");
                          }}
                        >
                          {"Get code"}
                        </button>
                      </div>
                    </div>
                    {codeError ? (
                      <p className="video-access-error" role="alert">
                        {codeError}
                      </p>
                    ) : null}
                  </form>
                )}
              </section>
            </div>
          </div>
        </section>
      ) : null}
    </main>
  );
}
