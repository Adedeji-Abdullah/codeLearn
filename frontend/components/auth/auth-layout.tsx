/**
 * The split-screen layout of the original login/register pages: the form on the
 * left, the purple "Learn today. Build tomorrow." preview on the right.
 * Used by login, register, forgot password and reset password.
 */
import Link from "next/link";
import type { ReactNode } from "react";

export function AuthLayout({
  kicker,
  title,
  subtitle,
  children,
}: {
  kicker: string;
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <main className="register-page">
      <section className="register-form-side" aria-label={title}>
        <Link className="register-brand" href="/" aria-label="AL codelearn home">
          <span className="register-brand-mark">&lt;/&gt;</span>
          <span>
            AL codelearn<span>.</span>
          </span>
        </Link>

        <div className="register-form-wrap">
          <div className="register-heading">
            <span className="register-kicker">{kicker}</span>
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </div>
          {children}
        </div>
      </section>

      <aside className="register-preview" aria-label="Learning platform preview">
        <div className="register-preview-glow register-glow-one" />
        <div className="register-preview-glow register-glow-two" />

        <div className="register-preview-copy">
          <span className="register-preview-kicker">
            <span /> BUILT FOR YOUR NEXT STEP
          </span>
          <h2>
            Learn today.
            <br />
            <em>Build tomorrow.</em>
          </h2>
          <p>Turn curiosity into practical skills with focused lessons and hands-on projects.</p>
        </div>

        <div className="register-visual" aria-hidden="true">
          <div className="register-window">
            <div className="register-window-bar">
              <div>
                <span />
                <span />
                <span />
              </div>
              <small>lesson.ts</small>
              <span className="register-window-menu">•••</span>
            </div>
            <div className="register-code">
              <span>
                <b>01</b>
                <i>const</i> learner = {"{"}
              </span>
              <span>
                <b>02</b>&nbsp;&nbsp;name: <strong>&quot;You&quot;</strong>,
              </span>
              <span>
                <b>03</b>&nbsp;&nbsp;goal: <strong>&quot;Keep growing&quot;</strong>
              </span>
              <span>
                <b>04</b>
                {"}"};
              </span>
              <span>
                <b>05</b>
              </span>
              <span>
                <b>06</b>
                <i>learn</i>(learner);<em>▍</em>
              </span>
            </div>
          </div>

          <div className="register-progress-card">
            <div className="register-progress-head">
              <span className="register-progress-icon">JS</span>
              <div>
                <small>THIS WEEK</small>
                <strong>Lesson progress</strong>
              </div>
              <span className="register-progress-percent">68%</span>
            </div>
            <div className="register-progress-track">
              <span />
            </div>
          </div>

          <div className="register-streak-card">
            <span className="register-streak-flame">✦</span>
            <div>
              <strong>12 day</strong>
              <small>learning streak</small>
            </div>
          </div>
        </div>

        <div className="register-preview-quote">
          <span>“</span>
          <p>The best way to learn is to build something you care about.</p>
        </div>
      </aside>
    </main>
  );
}
