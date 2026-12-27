/**
 * OlivOS 与 OlivOS 托盘（OlivOS Companion）的发行版数据模型。
 *
 * 版本信息以 GitHub Releases 为准（实时查询失败时回退到构建时写入的
 * src/data/releases.json 快照）。每个产品维护一张「下载目标」表，用来把
 * release 资产名映射到用户可理解的平台/架构标签。
 */

import { resolveRoute, routeSelectionFromContext, routeSelectionOrder } from "./mirrors.js";

export const OLIVOS_REPO = "OlivOS-Team/OlivOS";
export const COMPANION_REPO = "OlivOS-Team/OlivOS-Companion";

const GROUP_ORDER = ["windows", "macos", "linux", "android", "android-remote", "ios"];

const GROUP_LABELS = {
  windows: "Windows",
  macos: "macOS",
  linux: "Linux",
  android: "Android 完整版",
  "android-remote": "Android 远程版",
  ios: "iOS",
};

/** 把 release tag（如 v1.1.0 / 1.0.9-beta.1）规范成资产名里使用的版本号。 */
export function versionFromTag(tag) {
  const text = String(tag || "").trim();
  return text.startsWith("v") || text.startsWith("V") ? text.slice(1) : text;
}

export function parseVersion(text) {
  const match = /^v?(\d+)\.(\d+)\.(\d+)(?:-(.+))?$/.exec(String(text || "").trim());
  if (!match) return null;
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    prerelease: match[4] || "",
  };
}

function comparePrerelease(a, b) {
  if (!a && !b) return 0;
  if (!a) return 1; // 正式版高于预发布版
  if (!b) return -1;
  const as = a.split(".").map((part) => (/^\d+$/.test(part) ? Number(part) : part));
  const bs = b.split(".").map((part) => (/^\d+$/.test(part) ? Number(part) : part));
  const length = Math.max(as.length, bs.length);
  for (let index = 0; index < length; index += 1) {
    const x = as[index];
    const y = bs[index];
    if (x === undefined) return -1;
    if (y === undefined) return 1;
    if (x === y) continue;
    if (typeof x === "number" && typeof y === "number") return x < y ? -1 : 1;
    return String(x) < String(y) ? -1 : 1;
  }
  return 0;
}

/** 语义化版本比较：a < b 返回 -1，相等 0，a > b 返回 1。无法解析时返回 0。 */
export function compareVersions(a, b) {
  const va = parseVersion(a);
  const vb = parseVersion(b);
  if (!va || !vb) return 0;
  if (va.major !== vb.major) return va.major < vb.major ? -1 : 1;
  if (va.minor !== vb.minor) return va.minor < vb.minor ? -1 : 1;
  if (va.patch !== vb.patch) return va.patch < vb.patch ? -1 : 1;
  return comparePrerelease(va.prerelease, vb.prerelease);
}

/** 测试版是否早于正式版（某些项目的最近一次 prerelease 可能比正式版旧）。 */
export function isPrereleaseOlderThanStable(prereleaseTag, stableTag) {
  return compareVersions(prereleaseTag, stableTag) < 0;
}

export const PRODUCTS = {
  olivos: {
    id: "olivos",
    repo: OLIVOS_REPO,
    name: "OlivOS",
    badge: "青果核心交互栈",
    tagline: "跨平台聊天机器人框架本体",
    description: "支持源码运行（Python 3.10+）与发布成品（CLI）运行，内置 WebUI 管理界面。",
    releaseUrl: `https://github.com/${OLIVOS_REPO}/releases`,
    channels: ["stable", "beta"],
    defaultChannel: "stable",
    fallbackTargetId: "win-x64-gui",
    targets: [
      {
        id: "win-x64-gui",
        os: "windows",
        group: "windows",
        arch: "x64",
        variant: "gui",
        label: "Windows x64",
        detail: "图形界面版",
        recommended: true,
        names: (v) => ["OlivOS-Win.zip", `OlivOS-Win-${v}.zip`],
      },
      {
        id: "win-x64-cli",
        os: "windows",
        group: "windows",
        arch: "x64",
        variant: "cli",
        label: "Windows x64 CLI",
        detail: "命令行版",
        names: (v) => ["OlivOS-Win-CLI.zip", `OlivOS-Win-CLI-${v}.zip`],
      },
      {
        id: "win-arm64-gui",
        os: "windows",
        group: "windows",
        arch: "arm64",
        variant: "gui",
        label: "Windows arm64",
        detail: "图形界面版",
        names: (v) => ["OlivOS-Win-arm64.zip", `OlivOS-Win-arm64-${v}.zip`],
      },
      {
        id: "win-arm64-cli",
        os: "windows",
        group: "windows",
        arch: "arm64",
        variant: "cli",
        label: "Windows arm64 CLI",
        detail: "命令行版",
        names: (v) => ["OlivOS-Win-CLI-arm64.zip", `OlivOS-Win-CLI-arm64-${v}.zip`],
      },
      {
        id: "linux-x64",
        os: "linux",
        group: "linux",
        arch: "x64",
        variant: "default",
        label: "Linux x64",
        detail: "",
        recommended: true,
        names: (v) => ["OlivOS-Linux.zip", `OlivOS-Linux-${v}.zip`],
      },
      {
        id: "linux-arm64",
        os: "linux",
        group: "linux",
        arch: "arm64",
        variant: "default",
        label: "Linux arm64",
        detail: "",
        names: (v) => ["OlivOS-Linux-arm64.zip", `OlivOS-Linux-arm64-${v}.zip`],
      },
      {
        id: "macos-x64",
        os: "macos",
        group: "macos",
        arch: "x64",
        variant: "default",
        label: "macOS x64",
        detail: "Intel 芯片",
        names: (v) => ["OlivOS-MacOS.zip", `OlivOS-MacOS-${v}.zip`],
      },
      {
        id: "macos-arm64",
        os: "macos",
        group: "macos",
        arch: "arm64",
        variant: "default",
        label: "macOS arm64",
        detail: "Apple Silicon",
        recommended: true,
        names: (v) => ["OlivOS-MacOS-arm64.zip", `OlivOS-MacOS-arm64-${v}.zip`],
      },
    ],
  },
  companion: {
    id: "companion",
    repo: COMPANION_REPO,
    name: "OlivOS 托盘",
    badge: "OlivOS Companion",
    tagline: "多实例 WebUI 客户端与本地实例管理器",
    description: "不用敲命令，即可连接已有 OlivOS 或在电脑 / 手机上创建并运行本地实例。",
    releaseUrl: `https://github.com/${COMPANION_REPO}/releases`,
    channels: ["stable", "beta"],
    defaultChannel: "stable",
    fallbackTargetId: "win-setup-x64",
    targets: [
      {
        id: "win-setup-x64",
        os: "windows",
        group: "windows",
        arch: "x64",
        variant: "setup",
        label: "Windows 安装版",
        detail: "x64 · 推荐",
        recommended: true,
        names: (v) => [`olivos-companion-${v}-windows-setup-x64.exe`],
      },
      {
        id: "win-portable-x64",
        os: "windows",
        group: "windows",
        arch: "x64",
        variant: "portable",
        label: "Windows 便携版",
        detail: "x64 · 解压即用",
        names: (v) => [`olivos-companion-${v}-windows-portable-x64.zip`],
      },
      {
        id: "macos",
        os: "macos",
        group: "macos",
        arch: "any",
        variant: "default",
        label: "macOS",
        detail: "解压后运行 .app",
        recommended: true,
        names: (v) => [`olivos-companion-${v}-macos.zip`],
      },
      {
        id: "linux-appimage",
        os: "linux",
        group: "linux",
        arch: "x64",
        variant: "default",
        label: "Linux AppImage",
        detail: "开发预览",
        recommended: true,
        names: (v) => [`olivos-companion-${v}-x86_64.AppImage`],
      },
      {
        id: "linux-deb",
        os: "linux",
        group: "linux",
        arch: "x64",
        variant: "default",
        label: "Linux .deb",
        detail: "Debian 13",
        names: (v) => [`olivos-companion_${v}_amd64.deb`],
      },
      {
        id: "linux-targz",
        os: "linux",
        group: "linux",
        arch: "x64",
        variant: "default",
        label: "Linux tar.gz",
        detail: "",
        names: (v) => [`olivos-companion-${v}-linux-x64.tar.gz`],
      },
      {
        id: "android-universal",
        os: "android",
        group: "android",
        arch: "universal",
        variant: "full",
        label: "Android 通用",
        detail: "完整版 · 不确定架构选这个",
        recommended: true,
        names: (v) => [`olivos-companion-${v}-android-universal.apk`],
      },
      {
        id: "android-arm64",
        os: "android",
        group: "android",
        arch: "arm64",
        variant: "full",
        label: "Android arm64-v8a",
        detail: "完整版",
        names: (v) => [`olivos-companion-${v}-android-arm64-v8a.apk`],
      },
      {
        id: "android-armv7",
        os: "android",
        group: "android",
        arch: "armv7",
        variant: "full",
        label: "Android armeabi-v7a",
        detail: "完整版",
        names: (v) => [`olivos-companion-${v}-android-armeabi-v7a.apk`],
      },
      {
        id: "android-x86_64",
        os: "android",
        group: "android",
        arch: "x86_64",
        variant: "full",
        label: "Android x86_64",
        detail: "完整版",
        names: (v) => [`olivos-companion-${v}-android-x86_64.apk`],
      },
      {
        id: "remote-android-universal",
        os: "android",
        group: "android-remote",
        arch: "universal",
        variant: "remote",
        label: "Android 通用",
        detail: "远程版 · 仅连接远端 WebUI",
        recommended: true,
        names: (v) => [`olivos-companion-remote-${v}-android-universal.apk`],
      },
      {
        id: "remote-android-arm64",
        os: "android",
        group: "android-remote",
        arch: "arm64",
        variant: "remote",
        label: "Android arm64-v8a",
        detail: "远程版",
        names: (v) => [`olivos-companion-remote-${v}-android-arm64-v8a.apk`],
      },
      {
        id: "remote-android-armv7",
        os: "android",
        group: "android-remote",
        arch: "armv7",
        variant: "remote",
        label: "Android armeabi-v7a",
        detail: "远程版",
        names: (v) => [`olivos-companion-remote-${v}-android-armeabi-v7a.apk`],
      },
      {
        id: "remote-android-x86_64",
        os: "android",
        group: "android-remote",
        arch: "x86_64",
        variant: "remote",
        label: "Android x86_64",
        detail: "远程版",
        names: (v) => [`olivos-companion-remote-${v}-android-x86_64.apk`],
      },
      {
        id: "ios",
        os: "ios",
        group: "ios",
        arch: "any",
        variant: "remote",
        label: "iOS",
        detail: "未签名 · 仅远程连接",
        recommended: true,
        names: (v) => [`olivos-companion-${v}-ios.zip`],
      },
    ],
  },
};

/** 把 GitHub Releases API 的单个 release 对象精简成快照格式。 */
export function summarizeRelease(raw) {
  if (!raw || typeof raw.tag_name !== "string") return null;
  const assets = [];
  const checksums = {};
  for (const asset of Array.isArray(raw.assets) ? raw.assets : []) {
    if (!asset || typeof asset.name !== "string" || typeof asset.browser_download_url !== "string") {
      continue;
    }
    if (asset.name.endsWith(".sha256")) {
      checksums[asset.name.slice(0, -".sha256".length)] = asset.browser_download_url;
      continue;
    }
    assets.push({
      name: asset.name,
      size: Number.isFinite(asset.size) ? asset.size : 0,
      url: asset.browser_download_url,
    });
  }
  return {
    tag: raw.tag_name,
    name: typeof raw.name === "string" && raw.name ? raw.name : raw.tag_name,
    version: versionFromTag(raw.tag_name),
    published_at: typeof raw.published_at === "string" ? raw.published_at : "",
    html_url: typeof raw.html_url === "string" ? raw.html_url : "",
    prerelease: Boolean(raw.prerelease),
    assets,
    checksums,
  };
}

/**
 * 从 GitHub Releases 列表（按 API 默认的创建时间倒序）派生某产品的快照：
 * stable 取最新的非预发布版本，beta 取最新的预发布版本。
 */
export function deriveProductSnapshot(productId, rawReleases) {
  const product = PRODUCTS[productId];
  const list = (Array.isArray(rawReleases) ? rawReleases : [])
    .filter((item) => item && !item.draft && typeof item.tag_name === "string")
    .map(summarizeRelease)
    .filter(Boolean);
  const channels = {};
  const stable = list.find((item) => !item.prerelease);
  if (stable) channels.stable = stable;
  if (product.channels.includes("beta")) {
    const beta = list.find((item) => item.prerelease);
    if (beta) channels.beta = beta;
  }
  return { repo: product.repo, channels };
}

export function deriveSnapshot({ olivosReleases, companionReleases, generatedAt }) {
  return {
    schema_version: 1,
    generated_at: generatedAt || new Date().toISOString(),
    products: {
      olivos: deriveProductSnapshot("olivos", olivosReleases),
      companion: deriveProductSnapshot("companion", companionReleases),
    },
  };
}

/** 校验快照结构（内置兜底数据与运行时刷新结果都要过这一关）。 */
export function validateSnapshot(raw) {
  if (!raw || typeof raw !== "object" || raw.schema_version !== 1) return null;
  const products = raw.products;
  if (!products || typeof products !== "object") return null;
  const out = {
    schema_version: 1,
    generated_at: typeof raw.generated_at === "string" ? raw.generated_at : "",
    products: {},
  };
  for (const productId of Object.keys(PRODUCTS)) {
    const source = products[productId];
    if (!source || typeof source !== "object" || !source.channels) continue;
    const channels = {};
    for (const channel of PRODUCTS[productId].channels) {
      const release = source.channels[channel];
      if (!release || typeof release.tag !== "string") continue;
      channels[channel] = {
        tag: release.tag,
        name: typeof release.name === "string" ? release.name : release.tag,
        version: typeof release.version === "string" ? release.version : versionFromTag(release.tag),
        published_at: typeof release.published_at === "string" ? release.published_at : "",
        html_url: typeof release.html_url === "string" ? release.html_url : "",
        prerelease: Boolean(release.prerelease),
        assets: (Array.isArray(release.assets) ? release.assets : []).filter(
          (asset) =>
            asset &&
            typeof asset.name === "string" &&
            typeof asset.url === "string" &&
            asset.url.startsWith("https://")
        ),
        checksums: release.checksums && typeof release.checksums === "object" ? release.checksums : {},
      };
    }
    if (Object.keys(channels).length) {
      out.products[productId] = { repo: source.repo || PRODUCTS[productId].repo, channels };
    }
  }
  return out;
}

export function getRelease(snapshot, productId, channel) {
  const product = snapshot && snapshot.products ? snapshot.products[productId] : null;
  if (!product || !product.channels) return null;
  return product.channels[channel] || null;
}

/**
 * 把某个 release 的资产解析为产品所有可用下载目标。
 * 返回数组元素形如 { ...target, asset: { name, size, url, sha256Url } }，
 * 未找到对应资产的 target 会被过滤掉（例如稳定版没有 CLI 包）。
 */
export function resolveReleaseTargets(productId, release) {
  const product = PRODUCTS[productId];
  if (!product || !release || !Array.isArray(release.assets)) return [];
  const assetByName = new Map(release.assets.map((asset) => [asset.name, asset]));
  const version = release.version || versionFromTag(release.tag);
  const resolved = [];
  for (const target of product.targets) {
    const candidates = target.names(version);
    let asset = null;
    for (const name of candidates) {
      if (assetByName.has(name)) {
        asset = assetByName.get(name);
        break;
      }
    }
    if (!asset) continue;
    resolved.push({
      ...target,
      asset: {
        name: asset.name,
        size: asset.size,
        url: asset.url,
        sha256Url: (release.checksums && release.checksums[asset.name]) || "",
      },
    });
  }
  return resolved;
}

/**
 * 根据当前平台选出默认推荐的下载目标。
 * @returns {{ target: object|null, isFallback: boolean }}
 */
export function pickPrimaryTarget(productId, resolvedTargets, platform = {}) {
  const product = PRODUCTS[productId];
  if (!product || !resolvedTargets.length) return { target: null, isFallback: true };
  const os = platform.os || "unknown";
  const arch = platform.arch || "unknown";
  const byId = (id) => resolvedTargets.find((target) => target.id === id) || null;
  const firstOf = (predicate) => resolvedTargets.find(predicate) || null;

  if (productId === "companion") {
    const preferred = {
      windows: "win-setup-x64",
      macos: "macos",
      linux: "linux-appimage",
      android: "android-universal",
      ios: "ios",
    }[os];
    if (preferred) {
      const found = byId(preferred);
      if (found) return { target: found, isFallback: false };
      const sameOs = firstOf((target) => target.os === os);
      if (sameOs) return { target: sameOs, isFallback: true };
    }
    const fallback = byId(product.fallbackTargetId) || resolvedTargets[0];
    return { target: fallback, isFallback: true };
  }

  // OliviaOS：按 平台 + 架构 精确匹配 GUI/默认变体
  if (os === "windows" || os === "macos" || os === "linux") {
    let wantedArch = arch;
    if (wantedArch !== "x64" && wantedArch !== "arm64") {
      wantedArch = os === "macos" ? "arm64" : "x64";
    }
    const exact = firstOf(
      (target) => target.os === os && target.arch === wantedArch && target.variant !== "cli"
    );
    if (exact) return { target: exact, isFallback: false };
    const sameOs = firstOf((target) => target.os === os && target.variant !== "cli");
    if (sameOs) return { target: sameOs, isFallback: true };
  }
  const fallback = byId(product.fallbackTargetId) || resolvedTargets[0];
  return { target: fallback, isFallback: true };
}

/** 把可用目标按展示分组整理，供「其他平台」列表渲染。 */
export function groupTargets(resolvedTargets) {
  const groups = new Map();
  for (const target of resolvedTargets) {
    if (!groups.has(target.group)) groups.set(target.group, []);
    groups.get(target.group).push(target);
  }
  return GROUP_ORDER.filter((group) => groups.has(group)).map((group) => ({
    id: group,
    label: GROUP_LABELS[group] || group,
    targets: groups.get(group),
  }));
}

/**
 * 查询两个项目的最新发行版。所有请求都受代理站开关控制
 * （api.github.com 也会被前缀式代理站改写），任一个失败即整体抛错，
 * 由调用方回退到内置快照。
 */
export async function fetchLatestReleases(context = {}) {
  const {
    mirrors = [],
    probes = {},
    selection,
    proxyEnabled,
    mirrorId,
    fetchImpl = fetch,
    timeoutMs = 8000,
  } = context;
  const baseSelection = routeSelectionFromContext({ selection, proxyEnabled, mirrorId });
  // 与插件市场一致：自动模式下按测速结果依次尝试健康线路，最后回退直连
  const selections = routeSelectionOrder(mirrors, baseSelection, probes);
  const headers = { Accept: "application/vnd.github+json" };
  const load = async (url) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetchImpl(url, { headers, signal: controller.signal });
      if (!response.ok) {
        const error = new Error(`GitHub API HTTP ${response.status}`);
        error.status = response.status;
        throw error;
      }
      return await response.json();
    } finally {
      clearTimeout(timer);
    }
  };
  let lastError = null;
  for (const routeSelection of selections) {
    const route = (path) =>
      resolveRoute(`https://api.github.com${path}`, { mirrors, selection: routeSelection }).url;
    try {
      // 托盘需要取到排在多个正式版之后的最近一次预发布，因此同样拉取 30 条
      const [olivosReleases, companionReleases] = await Promise.all([
        load(route(`/repos/${OLIVOS_REPO}/releases?per_page=30`)),
        load(route(`/repos/${COMPANION_REPO}/releases?per_page=30`)),
      ]);
      if (!Array.isArray(olivosReleases) || !Array.isArray(companionReleases)) {
        throw new Error("GitHub API 返回了无法识别的数据");
      }
      const snapshot = deriveSnapshot({
        olivosReleases,
        companionReleases,
        generatedAt: new Date().toISOString(),
      });
      const validated = validateSnapshot(snapshot);
      if (!validated || !getRelease(validated, "olivos", "stable")) {
        throw new Error("未能从 GitHub Releases 解析出发行版");
      }
      return validated;
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError || new Error("无法连接 GitHub API");
}

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const digits = unit === 0 ? 0 : value >= 100 ? 0 : 1;
  return `${value.toFixed(digits)} ${units[unit]}`;
}

export function formatDate(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function formatDateTime(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${formatDate(iso)} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
