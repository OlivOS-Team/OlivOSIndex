import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  normalizeMirrorsConfig,
  rewriteMirrorUrl,
  listProxyStations,
  findMirror,
  resolveRoute,
  mirrorAppliesTo,
  isHttpsUrlText,
  probeMirrorsDoc,
  sortMirrorsByRtt,
  resolveAutoMirror,
  routeSelectionOrder,
  RTT_PRIORITY_BAND_MS,
} from "./mirrors.js";

const config = {
  schema_version: 1,
  updated_at: "2026-12-22T00:00:00Z",
  mirrors: [
    {
      id: "direct",
      name: "GitHub 直连",
      type: "direct",
      applies_to: ["github.com", "raw.githubusercontent.com"],
      priority: 100,
    },
    {
      id: "gh-proxy-com",
      name: "GH-Proxy (gh-proxy.com)",
      type: "prefix",
      base_url: "https://gh-proxy.com/",
      applies_to: ["github.com", "raw.githubusercontent.com"],
      priority: 10,
    },
    {
      id: "ghfast-top",
      name: "GHFast (ghfast.top)",
      type: "prefix",
      base_url: "https://ghfast.top",
      applies_to: ["github.com", "raw.githubusercontent.com"],
      priority: 20,
    },
    {
      id: "disabled-station",
      name: "Disabled",
      type: "prefix",
      base_url: "https://disabled.example/",
      applies_to: ["github.com"],
      priority: 1,
      enabled: false,
    },
    {
      id: "template-station",
      name: "Template",
      type: "template",
      template: "https://mirror.example/fetch?u={url_encoded}",
      applies_to: ["github.com"],
      priority: 90,
    },
    { id: "Bad Id", name: "bad", type: "prefix", base_url: "https://bad.example/", applies_to: ["github.com"] },
    { id: "http-station", name: "http", type: "prefix", base_url: "http://insecure.example/", applies_to: ["github.com"] },
  ],
};

const RELEASE_URL =
  "https://github.com/OlivOS-Team/OlivOS-Companion/releases/download/v1.1.0/olivos-companion-1.1.0-windows-setup-x64.exe";

test("normalizeMirrorsConfig 仅保留合法条目", () => {
  const normalized = normalizeMirrorsConfig(config);
  assert.ok(normalized);
  assert.equal(normalized.schema_version, 1);
  const ids = normalized.mirrors.map((mirror) => mirror.id);
  assert.ok(ids.includes("gh-proxy-com"));
  assert.ok(ids.includes("template-station"));
  assert.ok(!ids.includes("Bad Id"), "非法 id 应被丢弃");
  assert.ok(!ids.includes("http-station"), "非 https base_url 应被丢弃");
  assert.equal(normalizeMirrorsConfig({ schema_version: 2, mirrors: [] }), null);
  assert.equal(normalizeMirrorsConfig(null), null);
  assert.equal(normalizeMirrorsConfig({ schema_version: 1, mirrors: "nope" }), null);
});

test("listProxyStations 排除直连与停用项，并按 priority 排序", () => {
  const { mirrors } = normalizeMirrorsConfig(config);
  const stations = listProxyStations(mirrors);
  assert.deepEqual(
    stations.map((station) => station.id),
    ["gh-proxy-com", "ghfast-top", "template-station"]
  );
  assert.ok(stations.every((station) => station.type !== "direct"));
  assert.equal(findMirror(mirrors, "ghfast-top").name, "GHFast (ghfast.top)");
  assert.equal(findMirror(mirrors, "missing"), null);
});

test("rewriteMirrorUrl: 前缀式代理站直接拼接原始地址", () => {
  const { mirrors } = normalizeMirrorsConfig(config);
  const mirror = findMirror(mirrors, "gh-proxy-com");
  assert.equal(rewriteMirrorUrl(RELEASE_URL, mirror), `https://gh-proxy.com/${RELEASE_URL}`);

  // base_url 不带结尾斜杠时自动补上
  const fast = findMirror(mirrors, "ghfast-top");
  assert.equal(rewriteMirrorUrl(RELEASE_URL, fast), `https://ghfast.top/${RELEASE_URL}`);
});

test("rewriteMirrorUrl: 模板式代理站替换占位符", () => {
  const { mirrors } = normalizeMirrorsConfig(config);
  const mirror = findMirror(mirrors, "template-station");
  assert.equal(
    rewriteMirrorUrl(RELEASE_URL, mirror),
    `https://mirror.example/fetch?u=${encodeURIComponent(RELEASE_URL)}`
  );
});

test("rewriteMirrorUrl: 直连条目与非 github 地址保持不变", () => {
  const { mirrors } = normalizeMirrorsConfig(config);
  const direct = findMirror(mirrors, "direct");
  assert.equal(rewriteMirrorUrl(RELEASE_URL, direct), RELEASE_URL);
  const mirror = findMirror(mirrors, "gh-proxy-com");
  const other = "https://example.com/file.zip";
  assert.equal(rewriteMirrorUrl(other, mirror), other, "不在 applies_to 里的域名不应被改写");
  assert.equal(rewriteMirrorUrl("http://github.com/a.zip", mirror), "http://github.com/a.zip");
  assert.equal(isHttpsUrlText("http://github.com"), false);
  assert.equal(isHttpsUrlText(RELEASE_URL), true);
});

test("mirrorAppliesTo 对 api.github.com 放行前缀式代理站", () => {
  const { mirrors } = normalizeMirrorsConfig(config);
  const prefix = findMirror(mirrors, "gh-proxy-com");
  assert.equal(mirrorAppliesTo(prefix, "https://api.github.com/repos/OlivOS-Team/OlivOS"), true);
  assert.equal(mirrorAppliesTo(prefix, RELEASE_URL), true);
  const template = findMirror(mirrors, "template-station");
  assert.equal(
    mirrorAppliesTo(template, "https://api.github.com/repos/OlivOS-Team/OlivOS"),
    false,
    "模板式代理站只按 applies_to 精确匹配"
  );
});

test("resolveRoute: 开关关闭时始终直连", () => {
  const { mirrors } = normalizeMirrorsConfig(config);
  const route = resolveRoute(RELEASE_URL, {
    proxyEnabled: false,
    mirrorId: "gh-proxy-com",
    mirrors,
  });
  assert.equal(route.url, RELEASE_URL);
  assert.equal(route.via, "direct");
  assert.equal(route.mirror, null);
});

test("resolveRoute: 开关开启时使用所选代理站，非法选择回退直连", () => {
  const { mirrors } = normalizeMirrorsConfig(config);

  const proxy = resolveRoute(RELEASE_URL, { proxyEnabled: true, mirrorId: "gh-proxy-com", mirrors });
  assert.equal(proxy.url, `https://gh-proxy.com/${RELEASE_URL}`);
  assert.equal(proxy.via, "proxy");
  assert.equal(proxy.mirror.id, "gh-proxy-com");

  const apiRoute = resolveRoute("https://api.github.com/repos/OlivOS-Team/OlivOS/releases", {
    proxyEnabled: true,
    mirrorId: "ghfast-top",
    mirrors,
  });
  assert.equal(apiRoute.url, "https://ghfast.top/https://api.github.com/repos/OlivOS-Team/OlivOS/releases");

  const missing = resolveRoute(RELEASE_URL, { proxyEnabled: true, mirrorId: "nope", mirrors });
  assert.equal(missing.url, RELEASE_URL);
  assert.equal(missing.via, "direct");

  const direct = resolveRoute(RELEASE_URL, { proxyEnabled: true, mirrorId: "direct", mirrors });
  assert.equal(direct.url, RELEASE_URL);
  assert.equal(direct.via, "direct");

  const disabled = resolveRoute(RELEASE_URL, {
    proxyEnabled: true,
    mirrorId: "disabled-station",
    mirrors,
  });
  assert.equal(disabled.url, RELEASE_URL);
  assert.equal(disabled.via, "direct");
});

const probeBody = new TextEncoder().encode("olivos-index-probe");
const probeSha = createHash("sha256").update(probeBody).digest("hex");
const probeConfig = {
  schema_version: 1,
  updated_at: "2026-12-22T00:00:00Z",
  probe: {
    github_raw_target:
      "https://raw.githubusercontent.com/OlivOS-Team/OlivOSPluginHub/main/config/probe.txt",
    expected_sha256: probeSha,
    max_bytes: 1024,
    timeout_ms: 1000,
  },
  mirrors: [
    ...config.mirrors,
    {
      id: "broken-station",
      name: "Broken",
      type: "prefix",
      base_url: "https://broken.example/",
      applies_to: ["github.com", "raw.githubusercontent.com"],
      priority: 30,
    },
  ],
};

test("normalizeMirrorsConfig 保留合法 probe 配置，缺失或非法时为 null", () => {
  const ok = normalizeMirrorsConfig(probeConfig);
  assert.ok(ok.probe);
  assert.equal(ok.probe.expected_sha256, probeSha);
  assert.equal(ok.probe.timeout_ms, 1000);
  assert.equal(normalizeMirrorsConfig(config).probe, null);
  const bad = normalizeMirrorsConfig({
    ...probeConfig,
    probe: { ...probeConfig.probe, expected_sha256: "not-a-sha" },
  });
  assert.equal(bad.probe, null);
});

test("probeMirrorsDoc 经代理站测速并校验 SHA-256（静默后台行为）", async () => {
  const doc = normalizeMirrorsConfig(probeConfig);
  const urls = [];
  const fetchImpl = async (url) => {
    urls.push(url);
    if (url.startsWith("https://ghfast.top/")) {
      const tampered = new TextEncoder().encode("tampered").buffer;
      return { ok: true, status: 200, body: null, arrayBuffer: async () => tampered };
    }
    if (url.startsWith("https://broken.example/")) {
      return { ok: false, status: 502, body: null };
    }
    return { ok: true, status: 200, body: null, arrayBuffer: async () => probeBody.slice().buffer };
  };
  const results = await probeMirrorsDoc(doc, { fetchImpl });
  assert.ok(!("direct" in results), "直连不参与测速");
  assert.ok(!("disabled-station" in results), "停用线路不参与测速");
  assert.ok(!("template-station" in results), "不适用于 probe 主机的线路不参与测速");
  assert.ok(urls.every((url) => url.includes("raw.githubusercontent.com")));
  assert.ok(urls.some((url) => url.startsWith("https://gh-proxy.com/https://raw.githubusercontent.com/")));
  const good = results["gh-proxy-com"];
  assert.equal(good.ok, true);
  assert.ok(good.rtt_ms >= 0);
  assert.ok(good.speed_bps > 0);
  assert.equal(good.bytes, probeBody.byteLength);
  const tampered = results["ghfast-top"];
  assert.equal(tampered.ok, false);
  assert.equal(tampered.error, "SHA-256 mismatch");
  const broken = results["broken-station"];
  assert.equal(broken.ok, false);
  assert.match(broken.error, /^HTTP 502/);
});

test("sortMirrorsByRtt 带宽内按 priority，超出带宽严格按 RTT", () => {
  const { mirrors } = normalizeMirrorsConfig(config);
  const stations = listProxyStations(mirrors);
  const band = {
    "gh-proxy-com": { ok: true, rtt_ms: 40 },
    "ghfast-top": { ok: true, rtt_ms: 25 },
    "template-station": { ok: true, rtt_ms: 40 + RTT_PRIORITY_BAND_MS + 10 },
  };
  assert.deepEqual(
    sortMirrorsByRtt(stations, band).map((mirror) => mirror.id),
    ["gh-proxy-com", "ghfast-top", "template-station"]
  );
  const fast = {
    "gh-proxy-com": { ok: true, rtt_ms: 260 },
    "ghfast-top": { ok: true, rtt_ms: 30 },
    "template-station": { ok: true, rtt_ms: 150 },
  };
  assert.deepEqual(
    sortMirrorsByRtt(stations, fast).map((mirror) => mirror.id),
    ["ghfast-top", "template-station", "gh-proxy-com"]
  );
});

test("resolveAutoMirror 自动选路：未测速按 priority、健康线路按 RTT、全部失败回退 null", () => {
  const { mirrors } = normalizeMirrorsConfig(config);
  assert.equal(resolveAutoMirror(mirrors, {}).id, "gh-proxy-com");
  assert.equal(
    resolveAutoMirror(mirrors, {
      "gh-proxy-com": { ok: true, rtt_ms: 40 },
      "ghfast-top": { ok: true, rtt_ms: 25 },
      "template-station": { ok: true, rtt_ms: 30 },
    }).id,
    "gh-proxy-com"
  );
  assert.equal(
    resolveAutoMirror(mirrors, {
      "gh-proxy-com": { ok: true, rtt_ms: 180 },
      "ghfast-top": { ok: true, rtt_ms: 30 },
      "template-station": { ok: false, error: "HTTP 502" },
    }).id,
    "ghfast-top"
  );
  assert.equal(
    resolveAutoMirror(mirrors, {
      "gh-proxy-com": { ok: false, error: "Timeout" },
      "ghfast-top": { ok: false, error: "HTTP 502" },
      "template-station": { ok: false, error: "CORS / Network error" },
    }),
    null
  );
});

test("resolveRoute 支持自动 / 直连 / 手动选择", () => {
  const { mirrors } = normalizeMirrorsConfig(config);
  const probes = { "gh-proxy-com": { ok: false }, "ghfast-top": { ok: true, rtt_ms: 30 } };
  const auto = resolveRoute(RELEASE_URL, { mirrors, probes });
  assert.equal(auto.url, `https://ghfast.top/${RELEASE_URL}`);
  assert.equal(auto.via, "proxy");
  assert.equal(auto.mirror.id, "ghfast-top");
  assert.equal(auto.strategy, "auto");
  assert.equal(auto.rttMs, 30);

  const noneHealthy = resolveRoute(RELEASE_URL, {
    mirrors,
    probes: { "gh-proxy-com": { ok: false }, "ghfast-top": { ok: false } },
  });
  assert.equal(noneHealthy.url, RELEASE_URL);
  assert.equal(noneHealthy.via, "direct");

  const manual = resolveRoute(RELEASE_URL, { mirrors, selection: "gh-proxy-com" });
  assert.equal(manual.url, `https://gh-proxy.com/${RELEASE_URL}`);
  assert.equal(manual.strategy, "manual");

  const direct = resolveRoute(RELEASE_URL, { mirrors, selection: "direct" });
  assert.equal(direct.url, RELEASE_URL);
  assert.equal(direct.via, "direct");
  assert.equal(direct.strategy, "direct");

  const apiAuto = resolveRoute("https://api.github.com/repos/OlivOS-Team/OlivOS/releases", {
    mirrors,
    selection: "auto",
    probes: { "ghfast-top": { ok: true, rtt_ms: 30 } },
  });
  assert.equal(
    apiAuto.url,
    "https://ghfast.top/https://api.github.com/repos/OlivOS-Team/OlivOS/releases"
  );
});

test("routeSelectionOrder：自动按健康度排序并最后回退直连", () => {
  const { mirrors } = normalizeMirrorsConfig(config);
  assert.deepEqual(routeSelectionOrder(mirrors, "direct", {}), ["direct"]);
  assert.deepEqual(routeSelectionOrder(mirrors, "ghfast-top", {}), ["ghfast-top", "direct"]);
  assert.deepEqual(routeSelectionOrder(mirrors, "nope", {}), ["direct"]);
  assert.deepEqual(routeSelectionOrder(mirrors, "auto", {}), [
    "gh-proxy-com",
    "ghfast-top",
    "template-station",
    "direct",
  ]);
  assert.deepEqual(
    routeSelectionOrder(mirrors, "auto", {
      "gh-proxy-com": { ok: false },
      "ghfast-top": { ok: true, rtt_ms: 20 },
      "template-station": { ok: true, rtt_ms: 120 },
    }),
    ["ghfast-top", "template-station", "direct"]
  );
});
