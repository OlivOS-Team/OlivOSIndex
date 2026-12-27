/**
 * Hash 路由：主页（#/）与下载页（#/download）。
 * 参考 OlivOS 插件市场的 hash 路由方式，静态托管无需服务端配置 rewrite。
 */

export function currentHash() {
  if (typeof window === "undefined") return "#/";
  return window.location.hash || "#/";
}

export function parseRouteFromHash(hash) {
  const raw = String(hash || "")
    .replace(/^#\/?/, "")
    .replace(/[?#].*$/, "");
  const path = raw.replace(/\/+$/, "");
  if (path === "" || path === "home") return { name: "home" };
  if (path === "download") return { name: "download" };
  return { name: "notfound", path };
}

export function navigate(hash) {
  if (typeof window === "undefined") return;
  if (window.location.hash === hash) return;
  window.location.hash = hash;
}
