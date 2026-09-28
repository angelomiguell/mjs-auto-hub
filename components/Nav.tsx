"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Moon, Sun } from "@phosphor-icons/react/ssr";

const LINKS = [
  { href: "/cars", label: "Our stock" },
  { href: "/finance", label: "Finance" },
  { href: "/why", label: "Why MJ’s" },
  { href: "/contact", label: "Contact" },
];

// Light/dark: dark is the default; the choice is remembered in this browser only.
function subscribeTheme(onChange: () => void) {
  const obs = new MutationObserver(onChange);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => obs.disconnect();
}
const isLight = () => document.documentElement.dataset.theme === "light";
function toggleTheme() {
  const light = !isLight();
  if (light) document.documentElement.dataset.theme = "light";
  else delete document.documentElement.dataset.theme;
  try { localStorage.setItem("mj-theme", light ? "light" : "dark"); } catch {}
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", light ? "#f5f3f0" : "#0c0c0c");
}

export default function Nav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const light = useSyncExternalStore(subscribeTheme, isLight, () => false);
  const themeLabel = light ? "Switch to dark mode" : "Switch to light mode";

  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="nav" data-open={open}>
      <div className="wrap nav-bar">
        <Link className="brand" href="/" aria-label="MJ's Auto Hub home"><b>MJ’S</b><span>AUTO HUB</span></Link>
        <nav aria-label="Main">
          <ul className="nav-links" id="navLinks">
            {LINKS.map(l => (
              <li key={l.href}>
                <Link href={l.href} aria-current={pathname === l.href || (l.href === "/cars" && pathname.startsWith("/car/")) ? "page" : undefined} onClick={() => setOpen(false)}>{l.label}</Link>
              </li>
            ))}
            <li className="menu-theme">
              <button type="button" onClick={toggleTheme}>
                {light ? <Moon weight="bold" aria-hidden /> : <Sun weight="bold" aria-hidden />}
                <span>{light ? "Dark mode" : "Light mode"}</span>
              </button>
            </li>
          </ul>
        </nav>
        <div className="nav-actions">
          <button type="button" className="icon-btn theme-toggle" onClick={toggleTheme} aria-label={themeLabel} title={themeLabel}>
            <Moon className="theme-moon" weight="fill" aria-hidden />
            <Sun className="theme-sun" weight="fill" aria-hidden />
          </button>
          <Link className="btn nav-book small" href="/contact#book">Book a test drive</Link>
          <button type="button" className="menu-btn" aria-controls="navLinks" aria-expanded={open} aria-label="Menu" onClick={() => setOpen(o => !o)}>
            <span className="menu-bars" aria-hidden />
            <span className="menu-label">Menu</span>
          </button>
        </div>
      </div>
    </header>
  );
}
