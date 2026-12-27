import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  PRODUCTS,
  versionFromTag,
  summarizeRelease,
  deriveProductSnapshot,
  deriveSnapshot,
  validateSnapshot,
  getRelease,
  resolveReleaseTargets,
  pickPrimaryTarget,
  groupTargets,
  formatBytes,
  formatDate,
  compareVersions,
  isPrereleaseOlderThanStable,
  fetchLatestReleases,
} from "./releases.js";

const snapshot = JSON.parse(
  readFileSync(fileURLToPath(new URL("../data/releases.json", import.meta.url)), "utf8")
);

function olivosRelease(channel) {
  return getRelease(snapshot, "olivos", channel);
}

function companionRelease() {
  return getRelease(snapshot, "companion", "stable");
}

test("versionFromTag 去掉前缀 v", () => {
  assert.equal(versionFromTag("v1.1.0"), "1.1.0");
  assert.equal(versionFromTag("V1.1.0"), "1.1.0");
  assert.equal(versionFromTag("1.0.9-beta.1"), "1.0.9-beta.1");
  assert.equal(versionFromTag(""), "");
});

test("内置快照结构合法且包含两个产品的发行版", () => {
  const validated = validateSnapshot(snapshot);
  assert.ok(validated);
  const stable = getRelease(validated, "olivos", "stable");
  const beta = getRelease(validated, "olivos", "beta");
  const companion = getRelease(validated, "companion", "stable");
  assert.ok(stable, "olivos stable");
  assert.ok(beta, "olivos beta");
  assert.ok(companion, "companion stable");
  assert.equal(stable.prerelease, false);
  assert.equal(beta.prerelease, true);
  assert.ok(stable.assets.length > 0);
  assert.ok(companion.checksums && Object.keys(companion.checksums).length > 0);
  assert.equal(validateSnapshot({ schema_version: 1 }), null);
  assert.equal(validateSnapshot({ schema_version: 2, products: {} }), null);
  assert.equal(validateSnapshot(null), null);

  const companionBeta = getRelease(validated, "companion", "beta");
  assert.ok(companionBeta, "companion beta 通道应存在于快照中");
  assert.equal(companionBeta.prerelease, true);
});

test("compareVersions 与预发布新旧判断", () => {
  assert.equal(compareVersions("v1.1.0", "1.0.19"), 1);
  assert.equal(compareVersions("1.0.0", "1.0.0"), 0);
  assert.equal(compareVersions("1.0.9-beta.1", "1.0.0"), 1, "同版本号段下预发布高于上一个正式版");
  assert.equal(compareVersions("1.0.0-beta.1", "1.0.0"), -1, "预发布低于同版本正式版");
  assert.equal(compareVersions("1.0.0-beta.2", "1.0.0-beta.10"), -1);
  assert.equal(compareVersions("v0.9.3-beta.1", "v1.1.0"), -1);
  assert.equal(compareVersions("bad", "1.0.0"), 0);
  assert.equal(isPrereleaseOlderThanStable("v0.9.3-beta.1", "v1.1.0"), true);
  assert.equal(isPrereleaseOlderThanStable("v1.0.9-beta.1", "1.0.0"), false);
});

test("summarizeRelease 分离资产与 .sha256 校验文件", () => {
  const summary = summarizeRelease({
    tag_name: "v2.0.0",
    name: "OlivOS Companion v2.0.0",
    published_at: "2026-01-02T03:04:05Z",
    html_url: "https://github.com/OlivOS-Team/OlivOS-Companion/releases/tag/v2.0.0",
    prerelease: false,
    assets: [
      { name: "app.exe", size: 10, browser_download_url: "https://github.com/x/app.exe" },
      { name: "app.exe.sha256", size: 1, browser_download_url: "https://github.com/x/app.exe.sha256" },
    ],
  });
  assert.equal(summary.tag, "v2.0.0");
  assert.equal(summary.version, "2.0.0");
  assert.equal(summary.assets.length, 1);
  assert.equal(summary.assets[0].name, "app.exe");
  assert.deepEqual(summary.checksums, { "app.exe": "https://github.com/x/app.exe.sha256" });
  assert.equal(summarizeRelease(null), null);
  assert.equal(summarizeRelease({}), null);
});

test("deriveProductSnapshot 选出最新正式版与测试版", () => {
  const releases = [
    { tag_name: "1.2.0-beta.1", prerelease: true, draft: false, published_at: "2026-01-03T00:00:00Z", assets: [] },
    { tag_name: "1.1.0", prerelease: false, draft: false, published_at: "2026-01-02T00:00:00Z", assets: [] },
    { tag_name: "1.0.0", prerelease: false, draft: false, published_at: "2026-01-01T00:00:00Z", assets: [] },
    { tag_name: "1.3.0", prerelease: false, draft: true, published_at: "2026-01-04T00:00:00Z", assets: [] },
  ];
  const derived = deriveProductSnapshot("olivos", releases);
  assert.equal(derived.channels.stable.tag, "1.1.0");
  assert.equal(derived.channels.beta.tag, "1.2.0-beta.1");

  const snapshot = deriveSnapshot({
    olivosReleases: releases,
    companionReleases: [{ tag_name: "v1.1.0", prerelease: false, draft: false, assets: [] }],
    generatedAt: "2026-01-05T00:00:00.000Z",
  });
  assert.equal(snapshot.generated_at, "2026-01-05T00:00:00.000Z");
  assert.equal(snapshot.products.companion.channels.stable.tag, "v1.1.0");
  assert.ok(validateSnapshot(snapshot));
});

test("OlivOS 正式版可解析出桌面平台资产，测试版额外提供 CLI", () => {
  const stable = resolveReleaseTargets("olivos", olivosRelease("stable"));
  const stableIds = stable.map((target) => target.id);
  assert.ok(stableIds.includes("win-x64-gui"));
  assert.ok(stableIds.includes("win-arm64-gui"));
  assert.ok(stableIds.includes("linux-x64"));
  assert.ok(stableIds.includes("linux-arm64"));
  assert.ok(stableIds.includes("macos-x64"));
  assert.ok(stableIds.includes("macos-arm64"));
  assert.ok(!stableIds.some((id) => id.includes("cli")), "测试快照的正式版没有 CLI 资产");

  const beta = resolveReleaseTargets("olivos", olivosRelease("beta"));
  const betaIds = beta.map((target) => target.id);
  assert.ok(betaIds.includes("win-x64-cli"));
  assert.ok(betaIds.includes("win-arm64-cli"));

  const win = stable.find((target) => target.id === "win-x64-gui");
  assert.equal(win.asset.name, "OlivOS-Win.zip");
  assert.ok(win.asset.url.startsWith("https://github.com/OlivOS-Team/OlivOS/releases/download/"));
});

test("OlivOS 托盘的资产名带版本号，并附带 sha256 校验地址", () => {
  const release = companionRelease();
  const resolved = resolveReleaseTargets("companion", release);
  const product = PRODUCTS.companion;
  assert.equal(resolved.length, product.targets.length, "当前快照应解析出全部 15 个托盘目标");

  const setup = resolved.find((target) => target.id === "win-setup-x64");
  assert.equal(setup.asset.name, `olivos-companion-${release.version}-windows-setup-x64.exe`);
  assert.ok(setup.asset.sha256Url.endsWith(".exe.sha256"));

  const remote = resolved.find((target) => target.id === "remote-android-universal");
  assert.match(remote.asset.name, /^olivos-companion-remote-.*-android-universal\.apk$/);
});

test("OlivOS 托盘同样提供测试版下载（资产名使用带预发布后缀的版本号）", () => {
  const beta = getRelease(snapshot, "companion", "beta");
  assert.ok(beta, "snapshot 应包含托盘测试版");
  assert.equal(beta.prerelease, true);

  const betaTargets = resolveReleaseTargets("companion", beta);
  assert.equal(betaTargets.length, PRODUCTS.companion.targets.length, "测试版应解析出全部托盘目标");
  const setup = betaTargets.find((target) => target.id === "win-setup-x64");
  assert.equal(setup.asset.name, `olivos-companion-${beta.version}-windows-setup-x64.exe`);
  assert.ok(setup.asset.sha256Url.endsWith(".exe.sha256"));
  assert.ok(setup.asset.url.includes("/releases/download/"));
  assert.equal(
    pickPrimaryTarget("companion", betaTargets, { os: "windows", arch: "x64" }).target.id,
    "win-setup-x64"
  );
});

test("pickPrimaryTarget 按平台推荐默认资产", () => {
  const companion = resolveReleaseTargets("companion", companionRelease());
  const olivosStable = resolveReleaseTargets("olivos", olivosRelease("stable"));

  assert.equal(
    pickPrimaryTarget("companion", companion, { os: "windows", arch: "x64" }).target.id,
    "win-setup-x64"
  );
  assert.equal(
    pickPrimaryTarget("companion", companion, { os: "macos", arch: "unknown" }).target.id,
    "macos"
  );
  assert.equal(
    pickPrimaryTarget("companion", companion, { os: "android", arch: "arm64" }).target.id,
    "android-universal"
  );
  assert.equal(pickPrimaryTarget("companion", companion, { os: "ios", arch: "unknown" }).target.id, "ios");
  const unknownCompanion = pickPrimaryTarget("companion", companion, { os: "unknown", arch: "unknown" });
  assert.equal(unknownCompanion.target.id, "win-setup-x64");
  assert.equal(unknownCompanion.isFallback, true);

  assert.equal(
    pickPrimaryTarget("olivos", olivosStable, { os: "windows", arch: "x64" }).target.id,
    "win-x64-gui"
  );
  assert.equal(
    pickPrimaryTarget("olivos", olivosStable, { os: "windows", arch: "arm64" }).target.id,
    "win-arm64-gui"
  );
  assert.equal(
    pickPrimaryTarget("olivos", olivosStable, { os: "macos", arch: "unknown" }).target.id,
    "macos-arm64"
  );
  assert.equal(
    pickPrimaryTarget("olivos", olivosStable, { os: "linux", arch: "x64" }).target.id,
    "linux-x64"
  );
  const androidOlivos = pickPrimaryTarget("olivos", olivosStable, { os: "android", arch: "arm64" });
  assert.equal(androidOlivos.target.id, "win-x64-gui");
  assert.equal(androidOlivos.isFallback, true);
});

test("groupTargets 按 Windows → macOS → Linux → Android → Android 远程版 → iOS 分组", () => {
  const companion = resolveReleaseTargets("companion", companionRelease());
  const groups = groupTargets(companion);
  assert.deepEqual(
    groups.map((group) => group.id),
    ["windows", "macos", "linux", "android", "android-remote", "ios"]
  );
  assert.equal(groups.find((group) => group.id === "windows").targets.length, 2);
  assert.equal(groups.find((group) => group.id === "android").targets.length, 4);
  assert.equal(groups.find((group) => group.id === "android-remote").targets.length, 4);
});

test("格式化辅助函数", () => {
  assert.equal(formatBytes(0), "");
  assert.equal(formatBytes(1024), "1.0 KB");
  assert.equal(formatBytes(46 * 1024 * 1024), "46.0 MB");
  assert.equal(formatDate("2026-12-27T15:37:23Z").length, 10);
  assert.equal(formatDate(""), "");
});

test("fetchLatestReleases 自动模式按线路顺序回退到可用线路", async () => {
  const mirrors = [
    {
      id: "direct",
      name: "GitHub 直连",
      type: "direct",
      applies_to: ["github.com", "raw.githubusercontent.com"],
      priority: 100,
      enabled: true,
    },
    {
      id: "gh-proxy-com",
      name: "GH-Proxy (gh-proxy.com)",
      type: "prefix",
      base_url: "https://gh-proxy.com/",
      applies_to: ["github.com", "raw.githubusercontent.com"],
      priority: 10,
      enabled: true,
    },
    {
      id: "ghfast-top",
      name: "GHFast (ghfast.top)",
      type: "prefix",
      base_url: "https://ghfast.top/",
      applies_to: ["github.com", "raw.githubusercontent.com"],
      priority: 20,
      enabled: true,
    },
  ];
  const release = [
    {
      tag_name: "v1.0.0",
      name: "v1.0.0",
      published_at: "2026-01-02T00:00:00Z",
      html_url: "https://github.com/OlivOS-Team/OlivOS/releases/tag/v1.0.0",
      prerelease: false,
      draft: false,
      assets: [],
    },
  ];
  const calls = [];
  const fetchImpl = async (url) => {
    calls.push(url);
    if (url.startsWith("https://gh-proxy.com/")) {
      return { ok: false, status: 502, json: async () => ({}) };
    }
    return { ok: true, status: 200, json: async () => release };
  };
  const live = await fetchLatestReleases({
    mirrors,
    probes: {
      "gh-proxy-com": { ok: true, rtt_ms: 20 },
      "ghfast-top": { ok: true, rtt_ms: 30 },
    },
    selection: "auto",
    fetchImpl,
  });
  assert.equal(getRelease(live, "olivos", "stable").tag, "v1.0.0");
  const hosts = calls.map((url) => new URL(url).host);
  assert.ok(hosts.includes("gh-proxy.com"));
  assert.ok(hosts.includes("ghfast.top"));
  assert.ok(!hosts.includes("api.github.com"));
});
