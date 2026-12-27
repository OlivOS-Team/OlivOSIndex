import Icon from "./Icons.jsx";
import HeroScreenshots from "./HeroScreenshots.jsx";
import {
  getRelease,
  resolveReleaseTargets,
  pickPrimaryTarget,
  formatBytes,
} from "../lib/releases.js";
import { resolveRoute } from "../lib/mirrors.js";

/**
 * 首屏 Hero —— 排版参考 maa.plus：居中的大标题、一句副标题、
 * 两张 16:9 截图对角叠放的展示区，以及两个醒目的下载按钮
 * （根据当前浏览器 UA 自动匹配对应平台的资产）。完整版本/平台选择在「下载」页。
 */

const HERO_PRODUCTS = [
  { id: "companion", label: "下载 OlivOS 托盘" },
  { id: "olivos", label: "下载 OlivOS" },
];

function resolveHeroDownload(productId, snapshot, platform, proxyContext) {
  const release = getRelease(snapshot, productId, "stable");
  if (!release) return null;
  const resolved = resolveReleaseTargets(productId, release);
  const { target, isFallback } = pickPrimaryTarget(productId, resolved, platform);
  if (!target) return null;
  return {
    release,
    target,
    isFallback,
    href: resolveRoute(target.asset.url, proxyContext).url,
  };
}

export default function Hero({ snapshot, platform, proxyContext }) {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <p className="hero-eyebrow">
        <span>WITNESS UNION</span>
        <span className="hero-eyebrow-dot" aria-hidden="true">
          ·
        </span>
        <span>见证联合</span>
      </p>
      <h1 id="hero-title" className="hero-title">
        OlivOS
      </h1>
      <p className="hero-subtitle">青果核心交互栈，不止是跨平台聊天机器人框架</p>

      <HeroScreenshots />

      <div className="hero-dl" role="group" aria-label="下载 OlivOS">
        {HERO_PRODUCTS.map((product) => {
          const info = resolveHeroDownload(product.id, snapshot, platform, proxyContext);
          if (!info) return null;
          const { release, target, isFallback, href } = info;
          return (
            <a
              key={product.id}
              className="hero-dl-btn"
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              title={isFallback ? `未识别当前系统，已默认提供 ${target.label}` : href}
            >
              <span className="hero-dl-icon" aria-hidden="true">
                <Icon name="download" size={22} />
              </span>
              <span className="hero-dl-text">
                <strong>{product.label}</strong>
                <small>
                  {target.label} · v{release.version} · {formatBytes(target.asset.size)}
                </small>
              </span>
            </a>
          );
        })}
      </div>
      <div className="hero-dl-more">
        <a className="section-button" href="#/download">
          <span>更多版本</span>
          <span aria-hidden="true">→</span>
        </a>
      </div>
    </section>
  );
}
