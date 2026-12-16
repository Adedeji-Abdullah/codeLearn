"use client";

/**
 * Overview (home) page - the original dashboard design, now powered by real data
 * from GET /api/me/dashboard.
 *
 * Guests see the same layout with a "Register now" call to action and the
 * latest courses instead of their own progress.
 */
import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { CourseCard } from "@/components/course/course-card";
import { Icon } from "@/components/ui/icon";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { useSession } from "@/lib/auth-client";
import { firstName, formatMinutes, greeting, pluralize } from "@/lib/format";
import { useCourses, useDashboard } from "@/lib/queries";
import type { Dashboard } from "@/lib/types";

const TIPS = [
  "Stuck on a problem? Take a 5-minute break and come back with fresh eyes.",
  "Type the code yourself instead of copy-pasting - your fingers learn too.",
  "Explain what you just learned out loud. If you can teach it, you know it.",
  "Small daily sessions beat one long weekend cram.",
];

/** "2026-12-16" -> "W" (weekday initial in the learner's locale). */
function weekdayInitial(isoDate: string) {
  return new Date(`${isoDate}T12:00:00`).toLocaleDateString("en-GB", { weekday: "narrow" });
}

function HeroCard({ dashboard, isGuest }: { dashboard?: Dashboard; isGuest: boolean }) {
  const next = dashboard?.continueLearning;
  return (
    <section className="hero-card" aria-labelledby="continue-title">
      <div className="hero-copy">
        <span className="hero-kicker">
          <span className="live-dot" /> {next ? "PICK UP WHERE YOU LEFT OFF" : "YOUR NEXT CHAPTER"}
        </span>
        {next ? (
          <>
            <h2 id="continue-title">
              {next.title}
              <br />
              <em>{next.progress.percent}% complete.</em>
            </h2>
            <p>
              {next.progress.completedLessons} of {pluralize(next.progress.totalLessons, "lesson")} done. Keep the momentum going!
            </p>
            <Link className="hero-button" href={`/courses/${next.slug}/lessons/${next.lessonId}`}>
              Continue lesson
              <Icon name="arrow" size={17} />
            </Link>
          </>
        ) : (
          <>
            <h2 id="continue-title">
              Your next big idea
              <br />
              starts with a <em>line of code.</em>
            </h2>
            <p>
              {isGuest
                ? "Register to keep track of your learning with AL codelearn. All the best!"
                : "Pick a course, learn at your own pace and earn a certificate when you finish."}
            </p>
            <Link className="hero-button" href={isGuest ? "/register" : "/courses"}>
              {isGuest ? "Register now" : "Explore courses"}
              <Icon name="arrow" size={17} />
            </Link>
          </>
        )}
      </div>
      <div className="hero-art" aria-hidden="true">
        <div className="code-window">
          <div className="window-bar">
            <span />
            <span />
            <span />
            <small>index.html</small>
          </div>
          <div className="code-lines">
            <span className="line-number">01</span>
            <code>
              <i>&lt;section</i> class=<b>&quot;hero&quot;</b>
              <i>&gt;</i>
            </code>
            <span className="line-number">02</span>
            <code>
              &nbsp;&nbsp;<i>&lt;h1&gt;</i>Dream it.<i>&lt;/h1&gt;</i>
            </code>
            <span className="line-number">03</span>
            <code>
              &nbsp;&nbsp;<i>&lt;p&gt;</i>Build it.<i>&lt;/p&gt;</i>
            </code>
            <span className="line-number">04</span>
            <code>
              <i>&lt;/section&gt;</i>
              <span className="cursor">▍</span>
            </code>
          </div>
        </div>
        <div className="floating-badge">
          <span>✦</span> {dashboard && dashboard.stats.streakDays > 0 ? "You’re on a roll!" : "Let’s get started!"}
        </div>
        <div className="hero-orb orb-one" />
        <div className="hero-orb orb-two" />
      </div>
    </section>
  );
}

function StatsGrid({ dashboard }: { dashboard?: Dashboard }) {
  const stats = dashboard?.stats;
  return (
    <section className="stats-grid" aria-label="Your learning stats">
      <article className="stat-card">
        <span className="stat-icon stat-violet">
          <Icon name="fire" size={18} />
        </span>
        <div className="stat-info">
          <span className="stat-label">Day streak</span>
          <strong>
            {stats?.streakDays ?? 0} <small>days</small>
          </strong>
        </div>
        <span className="stat-change">Keep it going</span>
      </article>
      <article className="stat-card">
        <span className="stat-icon stat-yellow">
          <Icon name="spark" size={18} />
        </span>
        <div className="stat-info">
          <span className="stat-label">Total XP</span>
          <strong>
            {(stats?.xp ?? 0).toLocaleString()} <small>XP</small>
          </strong>
        </div>
        <span className="stat-change">+{(stats?.lessonsThisWeek ?? 0) * 10} this week</span>
      </article>
      <article className="stat-card">
        <span className="stat-icon stat-green">
          <Icon name="check" size={18} />
        </span>
        <div className="stat-info">
          <span className="stat-label">Lessons done</span>
          <strong>
            {stats?.lessonsCompleted ?? 0} <small>lessons</small>
          </strong>
        </div>
        <span className="stat-change">+{stats?.lessonsThisWeek ?? 0} this week</span>
      </article>
    </section>
  );
}

function ActivitySection({ dashboard }: { dashboard: Dashboard }) {
  const max = Math.max(1, ...dashboard.activity.map((day) => day.minutes));
  const todayIndex = dashboard.activity.length - 1;
  return (
    <section className="section-block activity-section" aria-labelledby="activity-title">
      <div className="section-heading">
        <div>
          <h2 id="activity-title">Your activity</h2>
          <p>{dashboard.stats.lessonsThisWeek > 0 ? "You’re building a brilliant habit." : "Complete a lesson to start your chart."}</p>
        </div>
        <span className="select-button">Last 7 days</span>
      </div>
      <div className="activity-card">
        <div className="activity-summary">
          <span className="activity-number">{formatMinutes(dashboard.stats.minutesThisWeek)}</span>
          <span className="activity-caption">
            Time spent learning this week <b>{pluralize(dashboard.stats.lessonsThisWeek, "lesson")}</b>
          </span>
        </div>
        <div className="chart" role="img" aria-label="Minutes learned on each of the last 7 days">
          {dashboard.activity.map((day, index) => (
            <div className="chart-day" key={day.date}>
              <div className="bar-track">
                <div
                  className={`bar${index === todayIndex ? " bar-active" : ""}`}
                  style={{ height: `${Math.max(8, (day.minutes / max) * 100)}%` }}
                  title={`${day.minutes} min`}
                />
              </div>
              <span className={index === todayIndex ? "day-active" : ""}>{weekdayInitial(day.date)}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function RightRail({ dashboard }: { dashboard?: Dashboard }) {
  const goal = dashboard?.dailyGoal;
  const goalPercent = goal ? Math.min(100, Math.round((goal.minutesToday / goal.goalMinutes) * 100)) : 0;
  const remaining = goal ? Math.max(0, goal.goalMinutes - goal.minutesToday) : 0;
  const tip = TIPS[new Date().getDate() % TIPS.length];

  return (
    <aside className="right-rail" aria-label="Learning goals and community">
      {dashboard && goal ? (
        <>
          <section className="goal-card">
            <div className="rail-heading">
              <div>
                <p className="eyebrow">DAILY GOAL</p>
                <h2>{remaining === 0 ? "Goal reached!" : goal.minutesToday > 0 ? "You’re so close!" : "Let’s start today"}</h2>
              </div>
              <span className="target-icon">
                <Icon name="target" size={19} />
              </span>
            </div>
            <div className="goal-count">
              <strong>{goal.minutesToday}</strong>
              <span> / {goal.goalMinutes} min</span>
            </div>
            <div className="goal-progress">
              <span style={{ width: `${goalPercent}%` }} />
            </div>
            <p className="goal-note">
              <span className="goal-note-dot" />{" "}
              {remaining === 0 ? "Amazing work today!" : `Just ${remaining} more minutes to hit your goal`}
            </p>
          </section>

          <section className="streak-card">
            <div className="streak-card-top">
              <span className="streak-flame">
                <Icon name="fire" size={18} />
              </span>
              <span>YOUR STREAK</span>
              <span className="streak-menu">
                <Icon name="more" size={18} />
              </span>
            </div>
            <div className="streak-number">
              {dashboard.stats.streakDays} <span>days</span>
            </div>
            <p>{dashboard.stats.streakDays > 0 ? "You’re on fire! Keep showing up." : "Complete a lesson today to start a streak."}</p>
            <div className="week-dots" aria-label="Days you learned this week">
              {dashboard.activity.map((day) => (
                <div className="week-day" key={day.date}>
                  <span className={day.lessons > 0 ? "week-check" : ""}>{day.lessons > 0 ? <Icon name="check" size={13} /> : ""}</span>
                  <small>{weekdayInitial(day.date)}</small>
                </div>
              ))}
            </div>
          </section>

          <section className="leaderboard-card" id="community">
            <div className="rail-section-heading">
              <div>
                <h2>Leaderboard</h2>
                <p>Top learners by XP</p>
              </div>
            </div>
            <div className="leader-list">
              {dashboard.leaderboard.length === 0 ? <p className="muted-small">No one has completed a lesson yet. Be the first!</p> : null}
              {dashboard.leaderboard.map((leader) => (
                <div className={`leader-row${leader.isYou ? " you-row" : ""}`} key={leader.rank}>
                  <span className="leader-rank">{String(leader.rank).padStart(2, "0")}</span>
                  <span className={`mini-avatar ${leader.isYou ? "leader-you" : leader.rank === 1 ? "leader-one" : "leader-two"}`}>
                    {leader.name.slice(0, 2).toUpperCase()}
                  </span>
                  <span className="leader-name">{leader.isYou ? "You" : leader.name}</span>
                  <strong>{leader.xp.toLocaleString()}</strong>
                </div>
              ))}
            </div>
          </section>
        </>
      ) : null}

      <section className="tip-card" id="schedule">
        <span className="tip-icon">
          <Icon name="spark" size={17} />
        </span>
        <div className="tip-content">
          <span>QUICK TIP</span>
          <p>{tip}</p>
          <Link href="/courses">
            Explore courses <Icon name="arrow" size={14} />
          </Link>
        </div>
      </section>
    </aside>
  );
}

export function DashboardHome() {
  const { data: session, isPending: sessionPending } = useSession();
  const isGuest = !sessionPending && !session;
  const dashboard = useDashboard(Boolean(session));
  // Guests see the newest courses instead of their own.
  const latest = useCourses();

  const name = session?.user.name;

  return (
    <AppShell breadcrumb="Overview">
      <div className="content-grid" id="overview">
        <main className="main-content">
          <section className="welcome-row">
            <div>
              <p className="eyebrow">YOUR LEARNING OVERVIEW</p>
              <h1>
                {greeting()}, {session ? firstName(name) : "Guest"} <span className="wave">✦</span>
              </h1>
              <p className="welcome-subtitle">A little progress each day adds up to big results.</p>
            </div>
            <Link className="date-button" href="/courses">
              <Icon name="compass" size={16} />
              Explore
              <Icon name="chevron" size={14} />
            </Link>
          </section>

          {sessionPending || (session && dashboard.isPending) ? (
            <LoadingState label="Loading your dashboard..." />
          ) : dashboard.isError ? (
            <ErrorState error={dashboard.error} action={<span />} />
          ) : (
            <>
              <HeroCard dashboard={dashboard.data} isGuest={isGuest} />
              <StatsGrid dashboard={dashboard.data} />
              {dashboard.data ? <ActivitySection dashboard={dashboard.data} /> : null}

              <section className="section-block courses-section" id="courses" aria-labelledby="courses-title">
                <div className="section-heading">
                  <div>
                    <h2 id="courses-title">{session ? "Your learning paths" : "Popular courses"}</h2>
                    <p>Every expert was once a beginner.</p>
                  </div>
                  <Link className="text-link" href={session ? "/my-courses" : "/courses"}>
                    {session ? "See all" : "Explore all"} <Icon name="arrow" size={15} />
                  </Link>
                </div>

                {session ? (
                  dashboard.data && dashboard.data.courses.length > 0 ? (
                    <div className="course-grid">
                      {dashboard.data.courses.slice(0, 6).map((course) => (
                        <CourseCard key={course.id} course={course} progress={course.progress} />
                      ))}
                    </div>
                  ) : (
                    <EmptyState
                      title="No courses yet"
                      action={
                        <Link className="primary-button" href="/courses">
                          Browse courses <Icon name="arrow" size={15} />
                        </Link>
                      }
                    >
                      Enroll in a course and it will show up here with your progress.
                    </EmptyState>
                  )
                ) : (
                  <div className="course-grid">
                    {(latest.data ?? []).slice(0, 6).map((course) => (
                      <CourseCard key={course.id} course={course} />
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </main>

        <RightRail dashboard={dashboard.data} />
      </div>
    </AppShell>
  );
}
