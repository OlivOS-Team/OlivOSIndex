import { test } from "node:test";
import assert from "node:assert/strict";
import { parsePlatform, preferredArch, osLabel } from "./platform.js";

test("Windows x64 浏览器", () => {
  const platform = parsePlatform({
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  });
  assert.deepEqual(platform, { os: "windows", arch: "x64" });
});

test("Windows arm64 浏览器", () => {
  const platform = parsePlatform({
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; ARM64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  });
  assert.deepEqual(platform, { os: "windows", arch: "arm64" });
});

test("macOS Safari：无法从 UA 判断芯片，arch 保持 unknown", () => {
  const platform = parsePlatform({
    userAgent:
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15",
  });
  assert.equal(platform.os, "macos");
  assert.equal(platform.arch, "unknown");
  assert.equal(preferredArch(platform.os, platform.arch), "arm64");
});

test("iPadOS 伪装成 macOS 时通过触点识别为 iOS", () => {
  const platform = parsePlatform({
    userAgent:
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15",
    maxTouchPoints: 5,
  });
  assert.equal(platform.os, "ios");
});

test("Linux / Android / iPhone", () => {
  assert.deepEqual(
    parsePlatform({
      userAgent: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    }),
    { os: "linux", arch: "x64" }
  );

  const android = parsePlatform({
    userAgent:
      "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
  });
  assert.equal(android.os, "android");

  const iphone = parsePlatform({
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
  });
  assert.equal(iphone.os, "ios");
});

test("优先采用 userAgentData 的架构提示", () => {
  const arm = parsePlatform({
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
    userAgentData: { platform: "Windows", architecture: "arm", bitness: "64" },
  });
  assert.deepEqual(arm, { os: "windows", arch: "arm64" });

  const x64 = parsePlatform({
    userAgent: "",
    userAgentData: { platform: "Windows", architecture: "x86", bitness: "64" },
  });
  assert.deepEqual(x64, { os: "windows", arch: "x64" });
});

test("未知环境与标签文案", () => {
  assert.deepEqual(parsePlatform({}), { os: "unknown", arch: "unknown" });
  assert.equal(osLabel("windows"), "Windows");
  assert.equal(osLabel("weird"), "未知系统");
  assert.equal(preferredArch("windows", "x86"), "x86");
  assert.equal(preferredArch("windows", "unknown"), "x64");
});
