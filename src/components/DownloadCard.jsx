import { useMemo, useState } from "react";
import Icon from "./Icons.jsx";
import {
  PRODUCTS,
  getRelease,
  resolveReleaseTargets,
  pickPrimaryTarget,
  groupTargets,
  formatBytes,
  formatDate,
} from "../lib/releases.js";
import { resolveRoute } from "../lib/mirrors.js";

const CHANNEL_LABELS = { stable: "正式版", beta: "测试版" };
const CHANNEL_HINTS = {
  stable: "推荐大多数用户使用",
  beta: "预发布版本，可能不稳定",
};

function routeHref(url, proxyContext) {
  return resolveRoute(url, proxyContext).url;
}

function primaryFallbackHint(productId, platform, primary) {
  if (productId === "olivos" && (platform.os === "android" || platform.os === "ios")) {
    return "OlivOS 本体运行于 Windows / macOS / Linux；当前设备请使用「OlivOS 托盘」的 Android / iOS 版本，或从「其他平台」下载桌面版。";
  }
  return `未能识别当前设备平台，已默认提供 ${primary.label} 下载；可在「其他平台」中手动选择适合你的版本。`;
}

/**
 * 单个产品的下载卡（OlivOS 托盘 / OlivOS 本体）：
 * 当前平台推荐的大按钮 + 版本通道切换 + 始终展开的全部平台/架构资产列表（横向分栏）。
 * 所有链接都经 proxyContext 解析：关闭代理时直连 GitHub，开启时改写为代理站地址。
 */
export default function DownloadCard({ productId, snapshot, platform, proxyContext }) {
  const product = PRODUCTS[productId];
  const [channel, setChannel] = useState(product.defaultChannel);

  const release = getRelease(snapshot, productId, channel);
  const resolved = useMemo(
    () => resolveReleaseTargets(productId, release),
    [productId, release]
  );
  const { target: primary, isFallback } = useMemo(
    () => pickPrimaryTarget(productId, resolved, platform),
    [productId, resolved, platform]
  );
  const groups = useMemo(() => groupTargets(resolved), [resolved]);

  if (!release) return null;

  const primaryHref = primary ? routeHref(primary.asset.url, proxyContext) : "";
  const checksumHref =
    primary && primary.asset.sha256Url ? routeHref(primary.asset.sha256Url, proxyContext) : "";

  return (
    <article className="download-card" data-product={productId}>
      <header className="download-card-head">
        <div className="download-card-heading">
          <h3 className="download-card-title">{product.name}</h3>
          <p className="download-card-tagline">{product.badge}</p>
        </div>
        <span
          className={`badge ${channel === "beta" ? "badge-community" : "badge-official"}`}
          title={`tag: ${release.tag}`}
        >
          v{release.version}
        </span>
      </header>

      <p className="download-card-desc">{product.description}</p>

      {product.channels.length > 1 ? (
        <div className="channel-tabs" role="group" aria-label={`${product.name} 版本通道`}>
          {product.channels.map((item) => (
            <button
              key={item}
              type="button"
              className={`channel-tab${channel === item ? " is-active" : ""}`}
              aria-pressed={channel === item}
              onClick={() => setChannel(item)}
            >
              {CHANNEL_LABELS[item] || item}
            </button>
          ))}
          <span className="channel-hint">{CHANNEL_HINTS[channel] || ""}</span>
        </div>
      ) : null}

      {primary ? (
        <a
          className="btn btn-primary btn-download"
          href={primaryHref}
          target="_blank"
          rel="noopener noreferrer"
          title={primaryHref}
        >
          <Icon name="download" size={22} />
          <span className="btn-download-text">
            <span className="btn-download-label">{primary.label} 下载</span>
            <span className="btn-download-sub">
              v{release.version} · {formatBytes(primary.asset.size)}
              {primary.detail ? ` · ${primary.detail}` : ""}
            </span>
          </span>
        </a>
      ) : (
        <p className="download-empty">
          该版本暂无可用的下载资产，请前往
          <a href={release.html_url} target="_blank" rel="noopener noreferrer">
            发布页
          </a>
          查看。
        </p>
      )}

      {isFallback && primary ? (
        <p className="download-hint">{primaryFallbackHint(productId, platform, primary)}</p>
      ) : null}

      <div className="download-card-meta">
        <span>发布于 {formatDate(release.published_at)}</span>
        <span className="meta-dot" aria-hidden="true">
          ·
        </span>
        <a href={release.html_url} target="_blank" rel="noopener noreferrer">
          更新日志
        </a>
        <span className="meta-dot" aria-hidden="true">
          ·
        </span>
        <a
          href={product.releaseUrl}
          target="_blank"
          rel="noopener noreferrer"
          title={`${product.name} 在 GitHub Releases 上的全部版本`}
        >
          浏览更多版本
        </a>
        {checksumHref ? (
          <>
            <span className="meta-dot" aria-hidden="true">
              ·
            </span>
            <a
              href={checksumHref}
              target="_blank"
              rel="noopener noreferrer"
              title={`下载 ${primary.asset.name}.sha256`}
            >
              SHA-256
            </a>
          </>
        ) : null}
      </div>

      {groups.length ? (
        <div className="download-groups">
          {groups.map((group) => (
            <div key={group.id} className="download-group">
              <h4 className="download-group-title">{group.label}</h4>
              <div className="asset-grid">
                {group.targets.map((target) => {
                  const href = routeHref(target.asset.url, proxyContext);
                  return (
                    <a
                      key={target.id}
                      className="asset-link"
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={target.asset.name}
                    >
                      <span className="asset-name">{target.label}</span>
                      <span className="asset-detail">{target.detail || "\u00a0"}</span>
                      <span className="asset-size">{formatBytes(target.asset.size)}</span>
                    </a>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </article>
  );
}
