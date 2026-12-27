import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeMirrorsConfig } from "./mirrors.js";
import {
  defaultProxySettings,
  normalizeProxySettings,
  normalizeRouteSelection,
  describeRoute,
  activeMirror,
  shortMirrorName,
} from "./proxySettings.js";

const { mirrors } = normalizeMirrorsConfig({
  schema_version: 1,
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
      base_url: "https://ghfast.top/",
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
  ],
});

test("线路设置默认 auto，并兼容旧版 { proxyEnabled, mirrorId }", () => {
  assert.deepEqual(defaultProxySettings(), { selection: "auto" });
  assert.deepEqual(normalizeProxySettings(null, mirrors), { selection: "auto" });
  assert.deepEqual(normalizeProxySettings({}, mirrors), { selection: "auto" });
  assert.deepEqual(normalizeProxySettings({ selection: "ghfast-top" }, mirrors), {
    selection: "ghfast-top",
  });
  assert.deepEqual(normalizeProxySettings({ selection: "direct" }, mirrors), {
    selection: "direct",
  });
  assert.deepEqual(normalizeProxySettings({ selection: "nope" }, mirrors), { selection: "auto" });
  assert.deepEqual(normalizeProxySettings({ selection: "disabled-station" }, mirrors), {
    selection: "auto",
  });
  // 旧版：关闭代理 → 迁到 auto（静默自动选路，全部不可用时回退直连）
  assert.deepEqual(
    normalizeProxySettings({ proxyEnabled: false, mirrorId: "gh-proxy-com" }, mirrors),
    { selection: "auto" }
  );
  // 旧版：开启代理 = 指定的镜像
  assert.deepEqual(
    normalizeProxySettings({ proxyEnabled: true, mirrorId: "ghfast-top" }, mirrors),
    { selection: "ghfast-top" }
  );
  assert.deepEqual(
    normalizeProxySettings({ proxyEnabled: true, mirrorId: "removed" }, mirrors),
    { selection: "auto" }
  );
  assert.equal(normalizeRouteSelection("gh-proxy-com", mirrors), "gh-proxy-com");
  assert.equal(normalizeRouteSelection("gh-proxy-com", []), "auto");
});

test("describeRoute / activeMirror 反映自动、手动与直连线路", () => {
  const autoNoProbe = describeRoute({ selection: "auto" }, mirrors, {});
  assert.equal(autoNoProbe.mode, "proxy");
  assert.equal(autoNoProbe.auto, true);
  assert.equal(autoNoProbe.mirror.id, "gh-proxy-com");
  assert.equal(autoNoProbe.label, "自动 · GH-Proxy (gh-proxy.com)");
  assert.equal(autoNoProbe.shortLabel, "自动 · GH-Proxy");
  assert.equal(activeMirror({ selection: "auto" }, mirrors, {}).id, "gh-proxy-com");

  const probes = {
    "gh-proxy-com": { ok: false, error: "Timeout" },
    "ghfast-top": { ok: true, rtt_ms: 25 },
  };
  const autoFast = describeRoute({ selection: "auto" }, mirrors, probes);
  assert.equal(autoFast.mirror.id, "ghfast-top");
  assert.equal(autoFast.label, "自动 · GHFast (ghfast.top)");
  assert.equal(autoFast.probe.rtt_ms, 25);

  const autoFailed = describeRoute({ selection: "auto" }, mirrors, {
    "gh-proxy-com": { ok: false },
    "ghfast-top": { ok: false },
  });
  assert.equal(autoFailed.mode, "direct");
  assert.equal(autoFailed.auto, true);
  assert.equal(autoFailed.mirror, null);
  assert.equal(autoFailed.label, "自动 · GitHub 直连");

  const manual = describeRoute({ selection: "gh-proxy-com" }, mirrors, probes);
  assert.equal(manual.mode, "proxy");
  assert.equal(manual.auto, false);
  assert.equal(manual.label, "GH-Proxy (gh-proxy.com)");

  const direct = describeRoute({ selection: "direct" }, mirrors, probes);
  assert.equal(direct.mode, "direct");
  assert.equal(direct.auto, false);
  assert.equal(direct.label, "GitHub 直连");

  assert.equal(
    shortMirrorName(mirrors.find((mirror) => mirror.id === "ghfast-top")),
    "GHFast"
  );
});
