/**
 * 运行时 SEO 辅助：
 * - 构建时未配置 SITE_URL 时，把相对 canonical / og:url / og:image 按当前访问地址补全为绝对地址；
 * - 路由切换时同步 og:title / twitter:title 与 robots（404 页面 noindex）。
 */

function isAbsoluteHttpUrl(value) {
  return /^https?:\/\//i.test(String(value || ""));
}

function setMetaContent(selector, value) {
  const element = document.querySelector(selector);
  if (element) element.setAttribute("content", value);
}

/** 页面启动时调用一次：把相对 URL 的 canonical / 社交卡片链接补全为绝对地址。 */
export function initSeo() {
  if (typeof document === "undefined") return;
  try {
    const base = new URL("./", window.location.href).href;
    const canonical = document.getElementById("canonicalLink");
    if (canonical && !isAbsoluteHttpUrl(canonical.getAttribute("href"))) {
      canonical.setAttribute("href", base);
    }
    const ogUrl = document.querySelector('meta[property="og:url"]');
    if (ogUrl && !isAbsoluteHttpUrl(ogUrl.getAttribute("content"))) {
      ogUrl.setAttribute("content", base);
    }
    for (const selector of ['meta[property="og:image"]', 'meta[name="twitter:image"]']) {
      const element = document.querySelector(selector);
      if (!element) continue;
      const current = element.getAttribute("content") || "";
      if (current && !isAbsoluteHttpUrl(current)) {
        try {
          element.setAttribute("content", new URL(current, window.location.href).href);
        } catch (_error) {
          // 保留原值
        }
      }
    }
  } catch (_error) {
    // 忽略非浏览器环境异常
  }
}

/** 路由切换时更新标题相关元信息与 robots（404 页面 noindex）。 */
export function applyRouteSeo(title, { noindex = false } = {}) {
  if (typeof document === "undefined") return;
  try {
    if (title) {
      setMetaContent('meta[property="og:title"]', title);
      setMetaContent('meta[name="twitter:title"]', title);
    }
    const robots = document.getElementById("robotsMeta");
    if (robots) {
      robots.setAttribute(
        "content",
        noindex ? "noindex,nofollow" : "index,follow,max-image-preview:large"
      );
    }
  } catch (_error) {
    // 忽略
  }
}
