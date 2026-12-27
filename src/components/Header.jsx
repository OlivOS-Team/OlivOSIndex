import { useEffect, useState } from "react";
import { currentTheme, toggleTheme } from "../lib/theme.js";
import Icon from "./Icons.jsx";
import logoUrl from "../assets/logo.png";

const NAV_LINKS = [
  { href: "#/", label: "主页", match: "home" },
  { href: "#/download", label: "下载", match: "download" },
  { href: "https://doc.olivos.wiki/", label: "文档", external: true },
  { href: "https://plugins.olivos.run/", label: "插件", external: true },
  { href: "https://forum.olivos.run/", label: "论坛", external: true },
  { href: "https://afdian.com/a/OlivOS", label: "赞助", external: true },
  { href: "https://github.com/OlivOS-Team", label: "GitHub", external: true },
];

export default function Header({ route, routeInfo, probeState, onOpenProxy }) {
  const [theme, setTheme] = useState(() => currentTheme());
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const isDark = theme === "dark";
  const routeName = route ? route.name : "";
  const proxyActive = Boolean(routeInfo && routeInfo.mode === "proxy");
  const routeLabel = routeInfo ? routeInfo.label : "GitHub 直连";
  const probing = probeState === "probing";
  const lineLabel = `下载线路：${routeLabel}${probing ? "（后台测速中…）" : ""}`;

  useEffect(() => {
    const sync = () => setTheme(currentTheme());
    window.addEventListener("app:themechange", sync);
    return () => window.removeEventListener("app:themechange", sync);
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  return (
    <header className={`site-header${scrolled ? " is-scrolled" : ""}`}>
      <div className="container header-inner">
        <a className="brand" href="#/" aria-label="OlivOS 主页">
          <img className="brand-logo" src={logoUrl} alt="OlivOS" width="32" height="32" />
          <span className="brand-text">OlivOS</span>
        </a>
        <div className="header-end">
          <button
            type="button"
            className={`line-toggle${proxyActive ? " is-on" : ""}`}
            onClick={onOpenProxy}
            aria-label={lineLabel}
            aria-pressed={proxyActive}
            title="访问线路与测速"
          >
            <Icon name="route" size={16} />
            <span className="line-toggle-label">线路</span>
            <span className="line-dot" aria-hidden="true" />
          </button>
          <button
            type="button"
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={isDark ? "切换浅色模式" : "切换深色模式"}
            aria-pressed={isDark}
            title={isDark ? "切换浅色模式" : "切换深色模式"}
          >
            <Icon name="sun" size={18} className="icon-sun" />
            <Icon name="moon" size={18} className="icon-moon" />
          </button>
          <button
            type="button"
            className="menu-toggle"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? "关闭导航菜单" : "打开导航菜单"}
            aria-expanded={menuOpen}
            aria-controls="site-nav"
            title={menuOpen ? "关闭导航菜单" : "打开导航菜单"}
          >
            <Icon name={menuOpen ? "close" : "menu"} size={20} />
          </button>
          <nav
            id="site-nav"
            className={`site-nav${menuOpen ? " is-open" : ""}`}
            aria-label="主导航"
            onClick={() => setMenuOpen(false)}
          >
            {NAV_LINKS.map((link) => {
              const active = Boolean(link.match) && routeName === link.match;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  className={active ? "is-active" : undefined}
                  aria-current={active ? "page" : undefined}
                  {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                >
                  {link.label}
                </a>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
}
