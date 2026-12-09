"use client";

import { useState } from "react";
import Link from "next/link";

type LanguageId = "html" | "javascript" | "python";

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
      { title: "Make it look good with CSS", detail: "Styles & colors · Beginner" },
      { title: "Layouts that just work", detail: "Flexbox & grid · Beginner" },
      { title: "Add personality with hover states", detail: "Transitions · Practice" },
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
      { title: "JavaScript from the beginning", detail: "Variables & values · Beginner" },
      { title: "Functions that do the work", detail: "Functions · Beginner" },
      { title: "Make your first interactive page", detail: "DOM basics · Beginner" },
      { title: "Events, clicks, and little surprises", detail: "Event listeners · Practice" },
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
      { title: "Python, meet your first program", detail: "Print & variables · Beginner" },
      { title: "Lists, loops, and little patterns", detail: "Lists & loops · Beginner" },
      { title: "Write your own helpful functions", detail: "Functions · Beginner" },
      { title: "Make a mini command-line app", detail: "Practice project · Beginner" },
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
    external: "M14 4h6v6m-11 3L20 4M18 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h6",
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
  const [activeId, setActiveId] = useState(initialLanguage);
  const [drafts, setDrafts] = useState<Record<LanguageId, string>>({
    html: languages[0].starterCode,
    javascript: languages[1].starterCode,
    python: languages[2].starterCode,
  });
  const activeLanguage = languages.find((language) => language.id === activeId) ?? languages[0];
  const code = drafts[activeId];
  const lineCount = code.split("\n").length;

  function updateCode(value: string) {
    setDrafts((current) => ({ ...current, [activeId]: value }));
  }

  function videoSearchUrl(title: string) {
    const query = `${activeLanguage.name} ${title} tutorial`;
    return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
  }

  return (
    <main className="studio-page">
      <header className="studio-topbar">
        <Link className="studio-brand" href="/" aria-label="Codewise dashboard">
          <span className="studio-brand-mark">&lt;/&gt;</span>
          <span>codewise<span>.</span></span>
        </Link>
        <div className="studio-topbar-right">
          <span className="studio-workspace-label">LEARNING STUDIO</span>
          <Link className="studio-back-link" href="/">
            <Icon name="back" size={16} />
            <span>Back to dashboard</span>
          </Link>
          <span className="studio-avatar" aria-label="Jamie Davis">JD</span>
        </div>
      </header>

      <div className="studio-content">
        <section className="studio-intro">
          <div>
            <p className="studio-kicker"><span /> YOUR NEXT CHAPTER STARTS HERE</p>
            <h1>Learn by building.</h1>
            <p className="studio-intro-copy">
              Pick a language, try it out in the editor, then find a video lesson to keep going.
            </p>
          </div>
          <div className="studio-level">
            <span className="level-spark"><Icon name="spark" size={16} /></span>
            <span><strong>Beginner friendly</strong><small>Learn at your own pace</small></span>
          </div>
        </section>

        <section className="language-picker" aria-labelledby="language-heading">
          <div className="language-picker-heading">
            <div>
              <span className="studio-step">STEP 01</span>
              <h2 id="language-heading">Choose what you want to learn</h2>
            </div>
            <span className="language-count">3 learning paths</span>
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
                <span className="studio-step">STEP 02 <i>·</i> PRACTICE</span>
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
              <span className="challenge-spark"><Icon name="spark" size={18} /></span>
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
                <span><span className="editor-ready-dot" /> Ready to edit</span>
                <span>{lineCount} lines</span>
              </div>
            </div>

            <div className="editor-note">
              <span className="note-icon"><Icon name="book" size={16} /></span>
              <p>Your code stays in this page. Pick a video on the right when you’re ready for the next step.</p>
            </div>
          </section>

          <section className="video-panel" aria-labelledby="video-heading">
            <div className="panel-heading video-panel-heading">
              <div>
                <span className="studio-step">STEP 03 <i>·</i> WATCH & LEARN</span>
                <h2 id="video-heading">{activeLanguage.name} video lessons</h2>
              </div>
              <span className="video-counter">{activeLanguage.lessons.length} lessons</span>
            </div>

            <a
              className={`featured-lesson featured-${activeLanguage.id}`}
              href={videoSearchUrl(activeLanguage.lessons[0].title)}
              target="_blank"
              rel="noreferrer"
            >
              <span className="featured-visual">
                <span className="featured-orbit orbit-a" />
                <span className="featured-orbit orbit-b" />
                <span className={`featured-code featured-code-${activeLanguage.id}`}>
                  {activeLanguage.mark}
                </span>
                <span className="featured-play"><Icon name="play" size={17} /></span>
                <span className="featured-duration">VIDEO LESSON</span>
              </span>
              <span className="featured-copy">
                <span className="featured-eyebrow">START HERE <Icon name="external" size={12} /></span>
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
                  <span className={`lesson-thumbnail lesson-thumbnail-${activeLanguage.id}`}>
                    <span>{String(index + 2).padStart(2, "0")}</span>
                    <span className="lesson-play"><Icon name="play" size={12} /></span>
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
              <span>Video links open matching {activeLanguage.label} lessons on YouTube.</span>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
