type IconName =
  | "grid"
  | "book"
  | "compass"
  | "trophy"
  | "calendar"
  | "settings"
  | "search"
  | "bell"
  | "chevron"
  | "arrow"
  | "clock"
  | "play"
  | "check"
  | "spark"
  | "code"
  | "more"
  | "fire"
  | "target"
  | "plus";

const iconPaths: Record<IconName, string> = {
  grid: "M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z",
  book: "M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5zM4 5.5v16M8 7h8M8 11h7",
  compass:
    "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM15.5 8.5l-2.2 4.8-4.8 2.2 2.2-4.8z",
  trophy:
    "M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a4 4 0 0 0 4 4M17 6h3v2a4 4 0 0 1-4 4",
  calendar:
    "M7 2v4M17 2v4M3 9h18M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2zM8 13h3M8 17h3",
  settings:
    "M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.6 2.8-.2-.1a1.7 1.7 0 0 0-1.8.2l-.2.1h-3.2l-.1-.2a1.7 1.7 0 0 0-1.6-1l-.2.1-2.8-1.6.1-.2a1.7 1.7 0 0 0-.2-1.8l-.1-.2v-3.2l.2-.1a1.7 1.7 0 0 0 1-1.6l-.1-.2 1.6-2.8.2.1a1.7 1.7 0 0 0 1.8-.2l.2-.1h3.2l.1.2a1.7 1.7 0 0 0 1.6 1l.2-.1 2.8 1.6-.1.2a1.7 1.7 0 0 0 .2 1.8l.1.2v3.2z",
  search: "m20 20-4.5-4.5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0z",
  bell: "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4",
  chevron: "m9 18 6-6-6-6",
  arrow: "M5 12h14m-6-6 6 6-6 6",
  clock: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2",
  play: "m9 6 10 6-10 6z",
  check: "m5 12 4 4L19 6",
  spark: "m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3zM19 14l1.2 2.8L23 18l-2.8 1.2L19 22l-1.2-2.8L15 18l2.8-1.2z",
  code: "m8 8-4 4 4 4m8-8 4 4-4 4m-3-11-2 14",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  fire: "M12 22a7 7 0 0 0 7-7c0-3-2-5-4-7 0 3-2 4-2 4 0-4-2-8-5-10 1 5-4 7-4 13a8 8 0 0 0 8 7z",
  target:
    "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  plus: "M12 5v14m-7-7h14",
};

function Icon({
  name,
  size = 18,
  className,
}: {
  name: IconName;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={iconPaths[name]} />
    </svg>
  );
}

const courses = [
  {
    title: "HTML & CSS Foundations",
    category: "WEB DEVELOPMENT",
    progress: 68,
    lessons: "12 of 18 lessons",
    accent: "mint",
    symbol: "</>",
  },
  {
    title: "JavaScript Essentials",
    category: "PROGRAMMING",
    progress: 34,
    lessons: "8 of 24 lessons",
    accent: "peach",
    symbol: "JS",
  },
  {
    title: "UI Design Basics",
    category: "DESIGN",
    progress: 12,
    lessons: "2 of 16 lessons",
    accent: "lilac",
    symbol: "✳",
  },
];

const activity = [
  { day: "M", height: 42, active: false },
  { day: "T", height: 66, active: false },
  { day: "W", height: 52, active: false },
  { day: "T", height: 88, active: true },
  { day: "F", height: 60, active: false },
  { day: "S", height: 34, active: false },
  { day: "S", height: 18, active: false },
];

const navigation: { name: string; icon: IconName; href: string; active?: boolean }[] = [
  { name: "Overview", icon: "grid", href: "#overview", active: true },
  { name: "My learning", icon: "book", href: "/learn" },
  { name: "Explore", icon: "compass", href: "#explore" },
  { name: "Leaderboard", icon: "trophy", href: "#community" },
  { name: "Schedule", icon: "calendar", href: "#schedule" },
];

export default function Home() {
  return (
    <div className="app-shell" id="overview">
      <aside className="sidebar">
        <a className="brand" href="#overview" aria-label="AL codelearn home">
          <span className="brand-mark">
            <Icon name="code" size={20} />
          </span>
          <span>AL codelearn<span className="brand-period">.</span></span>
        </a>

        <div className="nav-label">MENU</div>
        <nav className="primary-nav" aria-label="Main navigation">
          {navigation.map((item) => (
            <a
              className={`nav-link${item.active ? " active" : ""}`}
              href={item.href}
              key={item.name}
            >
              <Icon name={item.icon} size={19} />
              <span>{item.name}</span>
              {item.name === "Leaderboard" && <span className="nav-new">2</span>}
            </a>
          ))}
        </nav>

        <div className="nav-label track-label">YOUR TRACKS</div>
        <nav className="track-nav" aria-label="Your learning tracks">
          <a href="#courses" className="track-link">
            <span className="track-dot dot-blue" />
            <span>Frontend developer</span>
          </a>
          <a href="#courses" className="track-link">
            <span className="track-dot dot-pink" />
            <span>UI / UX designer</span>
          </a>
          <a href="#explore" className="add-track">
            <Icon name="plus" size={16} />
            Add a learning path
          </a>
        </nav>

        <div className="sidebar-bottom">
          <a href="#settings" className="nav-link settings-link">
            <Icon name="settings" size={19} />
            <span>Settings</span>
          </a>
          <div className="sidebar-profile">
            <div className="avatar avatar-small">JD</div>
            <div className="profile-copy">
              <strong>Guest</strong>
              <span>Free plan</span>
            </div>
            <Icon name="more" size={18} className="profile-more" />
          </div>
        </div>
      </aside>

      <div className="dashboard">
        <header className="topbar">
          <div className="breadcrumb">
            <span>Pages</span>
            <Icon name="chevron" size={14} />
            <strong>Overview</strong>
          </div>
          <div className="topbar-actions">
            <label className="search-box">
              <Icon name="search" size={17} />
              <input aria-label="Search courses" placeholder="Search anything..." />
              <kbd>⌘ K</kbd>
            </label>
            <button className="icon-button notification-button" aria-label="Notifications" type="button">
              <Icon name="bell" size={19} />
              <span className="notification-dot" />
            </button>
            <div className="avatar avatar-header" aria-label="Jamie Davis">JD</div>
          </div>
        </header>

        <div className="content-grid">
          <main className="main-content">
            <section className="welcome-row">
              <div>
                <p className="eyebrow">YOUR LEARNING OVERVIEW</p>
                <h1>Good Day, Guest <span className="wave">✦</span></h1>
                <p className="welcome-subtitle">A little progress each day adds up to big results.</p>
              </div>
              <button className="date-button" type="button">
                <Icon name="calendar" size={16} />
                This week
                <Icon name="chevron" size={14} />
              </button>
            </section>

            <section className="hero-card" aria-labelledby="continue-title">
              <div className="hero-copy">
                <span className="hero-kicker"><span className="live-dot" /> PICK UP WHERE YOU LEFT OFF</span>
                <h2 id="continue-title">Your next big idea<br />starts with a <em>line of code.</em></h2>
                <p>Register for you to be able to keep track of your learnig with AL codelearn.  All the best <span className="avatar avatar-header">🧧</span></p>
                <a className="hero-button" href="/register">
                  Register now
                  <Icon name="arrow" size={17} />
                </a>
              </div>
              <div className="hero-art" aria-hidden="true">
                <div className="code-window">
                  <div className="window-bar">
                    <span /><span /><span />
                    <small>index.html</small>
                  </div>
                  <div className="code-lines">
                    <span className="line-number">01</span><code><i>&lt;section</i> class=<b>&quot;hero&quot;</b><i>&gt;</i></code>
                    <span className="line-number">02</span><code>&nbsp;&nbsp;<i>&lt;h1&gt;</i>Dream it.<i>&lt;/h1&gt;</i></code>
                    <span className="line-number">03</span><code>&nbsp;&nbsp;<i>&lt;p&gt;</i>Build it.<i>&lt;/p&gt;</i></code>
                    <span className="line-number">04</span><code><i>&lt;/section&gt;</i><span className="cursor">▍</span></code>
                  </div>
                </div>
                <div className="floating-badge"><span>✦</span> You’re on a roll!</div>
                <div className="hero-orb orb-one" />
                <div className="hero-orb orb-two" />
              </div>
              <div className="hero-index">01 <span>/ 03</span></div>
            </section>

            <section className="stats-grid" aria-label="Your learning stats">
              <article className="stat-card">
                <span className="stat-icon stat-violet"><Icon name="fire" size={18} /></span>
                <div className="stat-info">
                  <span className="stat-label">Day streak</span>
                  <strong>12 <small>days</small></strong>
                </div>
                <span className="stat-change">+3 this week</span>
              </article>
              <article className="stat-card">
                <span className="stat-icon stat-yellow"><Icon name="spark" size={18} /></span>
                <div className="stat-info">
                  <span className="stat-label">Total XP</span>
                  <strong>2,480 <small>XP</small></strong>
                </div>
                <span className="stat-change">+320 this week</span>
              </article>
              <article className="stat-card">
                <span className="stat-icon stat-green"><Icon name="check" size={18} /></span>
                <div className="stat-info">
                  <span className="stat-label">Lessons done</span>
                  <strong>24 <small>lessons</small></strong>
                </div>
                <span className="stat-change">+6 this week</span>
              </article>
            </section>

            <section className="section-block activity-section" aria-labelledby="activity-title">
              <div className="section-heading">
                <div>
                  <h2 id="activity-title">Your activity</h2>
                  <p>You’re building a brilliant habit.</p>
                </div>
                <button className="select-button" type="button">This week <Icon name="chevron" size={14} /></button>
              </div>
              <div className="activity-card">
                <div className="activity-summary">
                  <span className="activity-number">6.5 <small>hrs</small></span>
                  <span className="activity-caption">Time spent learning <b>↑ 18%</b></span>
                </div>
                <div className="chart" role="img" aria-label="Learning activity from Monday through Sunday, highest on Thursday">
                  {activity.map((item, index) => (
                    <div className="chart-day" key={`${item.day}-${index}`}>
                      <div className="bar-track">
                        <div
                          className={`bar${item.active ? " bar-active" : ""}`}
                          style={{ height: `${item.height}%` }}
                        />
                      </div>
                      <span className={item.active ? "day-active" : ""}>{item.day}</span>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section className="section-block courses-section" id="courses" aria-labelledby="courses-title">
              <div className="section-heading">
                <div>
                  <h2 id="courses-title">Your learning paths</h2>
                  <p>Every expert was once a beginner.</p>
                </div>
                <a className="text-link" href="#explore">Explore all <Icon name="arrow" size={15} /></a>
              </div>
              <div className="course-grid">
                {courses.map((course) => (
                  <article className={`course-card ${course.accent}`} key={course.title}>
                    <div className="course-card-top">
                      <span className="course-symbol">{course.symbol}</span>
                      <button className="course-more" type="button" aria-label={`More options for ${course.title}`}>
                        <Icon name="more" size={19} />
                      </button>
                    </div>
                    <span className="course-category">{course.category}</span>
                    <h3><a href="/learn">{course.title}</a></h3>
                    <div className="course-progress-copy">
                      <span>{course.lessons}</span>
                      <strong>{course.progress}%</strong>
                    </div>
                    <div className="progress-track">
                      <span style={{ width: `${course.progress}%` }} />
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </main>

          <aside className="right-rail" aria-label="Learning goals and community">
            <section className="goal-card">
              <div className="rail-heading">
                <div>
                  <p className="eyebrow">DAILY GOAL</p>
                  <h2>You’re so close!</h2>
                </div>
                <span className="target-icon"><Icon name="target" size={19} /></span>
              </div>
              <div className="goal-count"><strong>35</strong><span> / 45 min</span></div>
              <div className="goal-progress"><span /></div>
              <p className="goal-note"><span className="goal-note-dot" /> Just 10 more minutes to hit your goal</p>
            </section>

            <section className="streak-card">
              <div className="streak-card-top">
                <span className="streak-flame"><Icon name="fire" size={18} /></span>
                <span>YOUR STREAK</span>
                <span className="streak-menu"><Icon name="more" size={18} /></span>
              </div>
              <div className="streak-number">12 <span>days</span></div>
              <p>You’re on fire! Keep showing up.</p>
              <div className="week-dots" aria-label="Five day streak this week">
                {["M", "T", "W", "T", "F", "S", "S"].map((day, index) => (
                  <div className="week-day" key={`${day}-${index}`}>
                    <span className={index < 4 ? "week-check" : ""}>
                      {index < 4 ? <Icon name="check" size={13} /> : ""}
                    </span>
                    <small>{day}</small>
                  </div>
                ))}
              </div>
            </section>

            <section className="leaderboard-card" id="community">
              <div className="rail-section-heading">
                <div>
                  <h2>Leaderboard</h2>
                  <p>You’re climbing the ranks</p>
                </div>
                <a href="#community" aria-label="View leaderboard"><Icon name="arrow" size={16} /></a>
              </div>
              <div className="leader-list">
                <div className="leader-row">
                  <span className="leader-rank">01</span>
                  <span className="mini-avatar leader-one">AM</span>
                  <span className="leader-name">Alex Morgan</span>
                  <strong>3,240</strong>
                </div>
                <div className="leader-row">
                  <span className="leader-rank">02</span>
                  <span className="mini-avatar leader-two">SK</span>
                  <span className="leader-name">Sam Kim</span>
                  <strong>2,890</strong>
                </div>
                <div className="leader-row you-row">
                  <span className="leader-rank">03</span>
                  <span className="mini-avatar leader-you">JD</span>
                  <span className="leader-name">You</span>
                  <strong>2,480</strong>
                </div>
              </div>
              <a className="leaderboard-link" href="#community">View leaderboard <Icon name="arrow" size={15} /></a>
            </section>

            <section className="tip-card" id="schedule">
              <span className="tip-icon"><Icon name="spark" size={17} /></span>
              <div className="tip-content">
                <span>QUICK TIP</span>
                <p>Stuck on a problem? Take a 5-minute break and come back with fresh eyes.</p>
                <a href="#explore">More study tips <Icon name="arrow" size={14} /></a>
              </div>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}
