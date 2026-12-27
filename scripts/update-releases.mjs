#!/usr/bin/env node
/**
 * 更新 src/data/releases.json（OlivOS / OlivOS 托盘 最新发行版快照）。
 *
 * 优先直连 GitHub API；若直连失败（网络不可达、未认证配额 403、限流等），
 * 依次尝试 config/mirrors.json 中的各个代理站（前缀改写 api.github.com）。
 *
 * 可选环境变量：
 *   GH_TOKEN / GITHUB_TOKEN  提升 GitHub API 配额（5000 次/小时）
 *
 * 用法：npm run update-releases
 */

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  OLIVOS_REPO,
  COMPANION_REPO,
  deriveSnapshot,
  validateSnapshot,
} from "../src/lib/releases.js";
import { rewriteMirrorUrl } from "../src/lib/mirrors.js";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const MIRRORS_PATH = `${ROOT}config/mirrors.json`;
const SNAPSHOT_PATH = `${ROOT}src/data/releases.json`;
const TIMEOUT_MS = 12000;

const token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN || "";

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

function apiRoutes() {
  const config = readJson(MIRRORS_PATH);
  const mirrors = Array.isArray(config.mirrors) ? config.mirrors : [];
  const routes = [{ id: "direct", name: "GitHub 直连", rewrite: (url) => url }];
  for (const mirror of mirrors
    .filter((item) => item && item.enabled !== false && item.type !== "direct")
    .sort((a, b) => (a.priority ?? 100) - (b.priority ?? 100))) {
    routes.push({
      id: mirror.id,
      name: mirror.name || mirror.id,
      rewrite: (url) => rewriteMirrorUrl(url, mirror),
    });
  }
  return routes;
}

async function fetchJson(url) {
  const headers = { Accept: "application/vnd.github+json", "User-Agent": "olivos-index-update-script" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) {
    const error = new Error(`HTTP ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return response.json();
}

async function tryRoute(route) {
  // per_page 需足够大：托盘最近一次预发布（v0.9.3-beta.1）排在 21 个正式版之后
  const urls = {
    olivos: route.rewrite(`https://api.github.com/repos/${OLIVOS_REPO}/releases?per_page=30`),
    companion: route.rewrite(`https://api.github.com/repos/${COMPANION_REPO}/releases?per_page=30`),
  };
  const [olivosReleases, companionReleases] = await Promise.all([
    fetchJson(urls.olivos),
    fetchJson(urls.companion),
  ]);
  if (!Array.isArray(olivosReleases) || !Array.isArray(companionReleases)) {
    throw new Error("返回了无法识别的 JSON");
  }
  return { olivosReleases, companionReleases };
}

function summarizeForLog(snapshot) {
  const lines = [];
  for (const [productId, product] of Object.entries(snapshot.products)) {
    for (const [channel, release] of Object.entries(product.channels)) {
      lines.push(
        `  ${productId.padEnd(10)} ${channel.padEnd(7)} ${release.tag.padEnd(14)} ${release.published_at.slice(0, 10)}  资产 ${release.assets.length} 个`
      );
    }
  }
  return lines.join("\n");
}

async function main() {
  const routes = apiRoutes();
  let result = null;
  let usedRoute = null;
  const failures = [];
  for (const route of routes) {
    try {
      process.stdout.write(`尝试线路：${route.name} ... `);
      const data = await tryRoute(route);
      result = data;
      usedRoute = route;
      console.log("成功");
      break;
    } catch (error) {
      const detail = error.status ? `HTTP ${error.status}` : error.message || String(error);
      console.log(`失败（${detail}）`);
      failures.push(`${route.name}: ${detail}`);
    }
  }

  if (!result) {
    console.error("\n所有线路均无法获取 GitHub Releases：");
    for (const line of failures) console.error(`  - ${line}`);
    if (existsSync(SNAPSHOT_PATH)) {
      console.error(`\n保留现有快照：${SNAPSHOT_PATH}`);
    }
    process.exitCode = 1;
    return;
  }

  const snapshot = validateSnapshot(
    deriveSnapshot({
      olivosReleases: result.olivosReleases,
      companionReleases: result.companionReleases,
    })
  );
  if (!snapshot || !snapshot.products.olivos || !snapshot.products.companion) {
    console.error("解析结果不完整，未写入快照");
    process.exitCode = 1;
    return;
  }

  writeFileSync(SNAPSHOT_PATH, `${JSON.stringify(snapshot, null, 2)}\n`, "utf8");
  console.log(`\n已写入快照（经 ${usedRoute.name}）→ ${SNAPSHOT_PATH}`);
  console.log(`generated_at: ${snapshot.generated_at}`);
  console.log(summarizeForLog(snapshot));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
