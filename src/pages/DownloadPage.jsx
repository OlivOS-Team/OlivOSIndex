import DownloadCard from "../components/DownloadCard.jsx";
import { osLabel } from "../lib/platform.js";

/**
 * 下载页（#/download）：完整版本选择。
 * 两张下载卡（OlivOS 托盘 / OlivOS）各占一行：通道切换、全部平台与架构
 * （始终展开、横向分栏）、SHA-256 等。
 */

function platformSummary(platform) {
  const os = osLabel(platform?.os || "unknown");
  const arch = platform?.arch && platform.arch !== "unknown" ? ` ${platform.arch}` : "";
  return `${os}${arch}`;
}

export default function DownloadPage({ snapshot, platform, proxyContext }) {
  return (
    <div className="download-page">
      <section className="page-head" aria-labelledby="download-title">
        <div>
          <h1 id="download-title">下载</h1>
          <p>
            当前系统识别为 {platformSummary(platform)}。下方可切换版本通道，并查看全部平台与架构的下载。
          </p>
        </div>
      </section>

      <div className="download-grid">
        <DownloadCard
          productId="companion"
          snapshot={snapshot}
          platform={platform}
          proxyContext={proxyContext}
        />
        <DownloadCard
          productId="olivos"
          snapshot={snapshot}
          platform={platform}
          proxyContext={proxyContext}
        />
      </div>
    </div>
  );
}
