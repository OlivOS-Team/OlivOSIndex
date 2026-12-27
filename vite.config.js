import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// 与 OlivOS 插件市场 / OlivOS 托盘共用同一份 GitHub 代理站定义，
// 构建时注入前端，避免在组件里散落硬编码的镜像地址。
const readConfig = (relativePath) =>
  JSON.parse(readFileSync(fileURLToPath(new URL(relativePath, import.meta.url)), "utf8"));
const mirrorsConfig = readConfig("./config/mirrors.json");

export default defineConfig({
  plugins: [react()],
  base: "./",
  define: {
    __OLIVOS_INDEX_MIRRORS__: JSON.stringify(mirrorsConfig),
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
  },
});
