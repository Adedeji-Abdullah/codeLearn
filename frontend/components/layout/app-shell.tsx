"use client";

/**
 * The page frame from the original dashboard design: left sidebar + top bar.
 * Every signed-in style page renders inside it:
 *
 *   <AppShell breadcrumb="My learning">
 *     <div className="page-content">...</div>
 *   </AppShell>
 */
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { authClient, useSession } from "@/lib/auth-client";
import { initials } from "@/lib/format";
import { useMyCourses } from "@/lib/queries";
import { Icon, type IconName } from "@/components/ui/icon";

interface NavItem {
  name: string;
  icon: IconName;
  href: string;
  /** Show only to signed-in users / admins. */
  requires?: "user" | "admin";
}

const navigation: NavItem[] = [
  { name: "Overview", icon: "grid", href: "/" },
  { name: "My learning", icon: "book", href: "/my-courses", requires: "user" },
  { name: "Explore", icon: "compass", href: "/courses" },
  { name: "Code studio", icon: "code", href: "/learn", requires: "user" },
  { name: "Certificates", icon: "award", href: "/certificates", requires: "user" },
  { name: "Admin", icon: "shield", href: "/admin", requires: "admin" },
];

/** Dot colours for the "Your tracks" list, cycling through the design's palette. */
const trackDots = ["dot-blue", "dot-pink", "dot-green", "dot-yellow"];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  const user = session?.user;
  const isAdmin = user?.role === "admin";
  const [menuOpen, setMenuOpen] = useState(false);

  // "Your tracks" = the languages of the courses you're enrolled in.
  const myCourses = useMyCourses();
  const tracks = Array.from(new Set((user ? (myCourses.data ?? []) : []).map((course) => course.language))).slice(0, 4);

  async function handleSignOut() {
    await authClient.signOut();
    queryClient.clear(); // forget the previous user's cached data
    router.push("/login");
  }

  const visibleNav = navigation.filter(
    (item) => !item.requires || (item.requires === "user" && user) || (item.requires === "admin" && isAdmin),
  );

  return (
    <aside className="sidebar">
      <Link className="brand" href="/" aria-label="AL codelearn home">
        <span className="brand-mark">
          <Icon name="code" size={20} />
        </span>
        <span>
          AL codelearn<span className="brand-period">.</span>
        </span>
      </Link>

      <div className="nav-label">MENU</div>
      <nav className="primary-nav" aria-label="Main navigation">
        {visibleNav.map((item) => (
          <Link
            className={`nav-link${isActive(pathname, item.href) ? " active" : ""}`}
            href={item.href}
            key={item.name}
            aria-current={isActive(pathname, item.href) ? "page" : undefined}
          >
            <Icon name={item.icon} size={19} />
            <span>{item.name}</span>
          </Link>
        ))}
      </nav>

      <div className="nav-label track-label">YOUR TRACKS</div>
      <nav className="track-nav" aria-label="Your learning tracks">
        {tracks.map((language, index) => (
          <Link href={`/courses?language=${encodeURIComponent(language)}`} className="track-link" key={language}>
            <span className={`track-dot ${trackDots[index % trackDots.length]}`} />
            <span>{language}</span>
          </Link>
        ))}
        <Link href="/courses" className="add-track">
          <Icon name="plus" size={16} />
          Add a learning path
        </Link>
      </nav>

      <div className="sidebar-bottom">
        {user ? (
          <Link href="/settings" className={`nav-link settings-link${isActive(pathname, "/settings") ? " active" : ""}`}>
            <Icon name="settings" size={19} />
            <span>Settings</span>
          </Link>
        ) : null}
        <div className="sidebar-profile">
          <div className="avatar avatar-small">{user ? initials(user.name) : "G"}</div>
          <div className="profile-copy">
            <strong>{user?.name ?? "Guest"}</strong>
            <span>{user ? (isAdmin ? "Admin" : "Learner") : "Not signed in"}</span>
          </div>
          {user ? (
            <div className="profile-menu-wrap">
              <button
                type="button"
                className="profile-menu-button"
                aria-label="Account menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((open) => !open)}
              >
                <Icon name="more" size={18} className="profile-more" />
              </button>
              {menuOpen ? (
                <div className="profile-menu" role="menu">
                  <Link href="/settings" role="menuitem" onClick={() => setMenuOpen(false)}>
                    <Icon name="settings" size={15} /> Settings
                  </Link>
                  <button type="button" role="menuitem" onClick={handleSignOut}>
                    <Icon name="logout" size={15} /> Sign out
                  </button>
                </div>
              ) : null}
            </div>
          ) : (
            <Link href="/login" className="text-link">
              Sign in
            </Link>
          )}
        </div>
      </div>
    </aside>
  );
}

function Topbar({ breadcrumb }: { breadcrumb: string }) {
  const router = useRouter();
  const { data: session } = useSession();
  const [search, setSearch] = useState("");

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = search.trim();
    router.push(query ? `/courses?search=${encodeURIComponent(query)}` : "/courses");
  }

  return (
    <header className="topbar">
      <div className="breadcrumb">
        <span>Pages</span>
        <Icon name="chevron" size={14} />
        <strong>{breadcrumb}</strong>
      </div>
      <div className="topbar-actions">
        <form className="search-box" role="search" onSubmit={handleSearch}>
          <Icon name="search" size={17} />
          <input
            aria-label="Search courses"
            placeholder="Search courses..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <kbd>↵</kbd>
        </form>
        <Link href={session ? "/my-courses" : "/courses"} className="icon-button notification-button" aria-label="My learning">
          <Icon name="bell" size={19} />
        </Link>
        <Link href={session ? "/settings" : "/login"} className="avatar avatar-header" aria-label={session?.user.name ?? "Sign in"}>
          {session ? initials(session.user.name) : "G"}
        </Link>
      </div>
    </header>
  );
}

export function AppShell({ breadcrumb, children }: { breadcrumb: string; children: ReactNode }) {
  return (
    <div className="app-shell">
      <Sidebar />
      <div className="dashboard">
        <Topbar breadcrumb={breadcrumb} />
        {children}
      </div>
    </div>
  );
}
