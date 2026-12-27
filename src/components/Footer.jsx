import { formatDateTime } from "../lib/releases.js";

const FOOTER_LINKS = [
  { href: "https://doc.olivos.wiki/", label: "使用文档" },
  { href: "https://forum.olivos.run/", label: "社区论坛" },
  { href: "https://plugins.olivos.run/", label: "插件市场" },
  { href: "https://github.com/OlivOS-Team/OlivOS", label: "GitHub 仓库" },
];

export default function Footer({ snapshot, liveState }) {
  let sourceText = "版本数据正在加载…";
  if (liveState.status === "live") {
    sourceText = `已连接 GitHub Releases · 版本数据更新于 ${formatDateTime(snapshot.generated_at)}`;
  } else if (liveState.status === "error") {
    sourceText = `GitHub API 暂不可用，当前使用内置快照（${formatDateTime(snapshot.generated_at)}）`;
  } else if (liveState.status === "loading") {
    sourceText = "正在检查 GitHub 最新版本…";
  } else if (snapshot.generated_at) {
    sourceText = `版本快照更新于 ${formatDateTime(snapshot.generated_at)}`;
  }

  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-info">
          <p className="footer-brand">OlivOS · 青果核心交互栈</p>
          <p className="muted small">{sourceText}</p>
          <p className="muted small">
            OlivOS 以{" "}
            <a
              href="https://spdx.org/licenses/AGPL-3.0-only.html"
              target="_blank"
              rel="noopener noreferrer"
            >
              AGPL-3.0
            </a>{" "}
            协议开源 · Witness Union / 见证联合
          </p>
        </div>
        <nav className="footer-links" aria-label="相关链接">
          {FOOTER_LINKS.map((link) => (
            <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer">
              {link.label}
            </a>
          ))}
        </nav>
      </div>
    </footer>
  );
}
