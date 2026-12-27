import { useEffect, useRef, useState } from "react";
import useTilt from "../hooks/useTilt.js";
import useReveal from "../hooks/useReveal.js";
import { SHOT_PREVIEWS } from "../data/shotPreviews.js";

/**
 * 第二视图：4 个「描述 + 截图」左右交替的栏目（第 1、3 栏描述在左、截图在右；
 * 第 2、4 栏截图在左、描述在右）。文案已就位，截图仍为占位。
 *
 * 截图预留位置：把文件放到 public/screenshots/ 下即可自动显示：
 *   - public/screenshots/feature-1.png … feature-4.png（16:9）
 * 未放置图片（或加载失败）时显示同比例占位框，方便后续补图。
 */
export const FEATURES = [
  {
    id: "feature-1",
    eyebrow: "多平台接入",
    title: "一个框架，所有平台",
    desc: "打通 OneBot v11/v12、Milky等主流协议与 QQ、Discord、Telegram、钉钉、KOOK、B 站等主流平台；每个账号都是独立连接实例，多平台多账号同时在线、统一调度，直播弹幕、网络聊天室与命令行程序也能接入同一套事件流。",
    src: "./screenshots/feature-1.png",
    preview: SHOT_PREVIEWS["feature-1.png"],
    file: "public/screenshots/feature-1.png",
    alt: "OlivOS 多平台接入示意图",
  },
  {
    id: "feature-2",
    eyebrow: "插件生态",
    title: "插件市场，开箱即用",
    desc: "独特的 .opk 格式插件，既可本地上传，也可在 WebUI 里直接浏览官方插件市场，直接分类挑选安装；还支持插件热重载与独立插件页面，小巧，但一应俱全。",
    src: "./screenshots/feature-2.png",
    preview: SHOT_PREVIEWS["feature-2.png"],
    file: "public/screenshots/feature-2.png",
    alt: "OlivOS 插件市场界面",
  },
  {
    id: "feature-3",
    eyebrow: "WebUI 控制台",
    title: "控制台，所见即所得",
    desc: "仪表盘、账号管理、实时日志、协议端终端、性能监控与多套内置主题，都收在同一个 WebUI 里；支持 PWA，OlivOS 托盘同时支持远程自动登录。",
    src: "./screenshots/feature-3.png",
    preview: SHOT_PREVIEWS["feature-3.png"],
    file: "public/screenshots/feature-3.png",
    alt: "OlivOS WebUI 仪表盘",
  },
  {
    id: "feature-4",
    eyebrow: "多端与多实例",
    title: "随手切换，手机上也能用",
    desc: "OlivOS 托盘覆盖 Windows、macOS、Linux 与 Android、iOS，可保存并切换多个实例，也支持一键创建本地实例，版本切换、日志查看、文件管理与数据备份都能在应用内完成。",
    src: "./screenshots/feature-4.png",
    preview: SHOT_PREVIEWS["feature-4.png"],
    file: "public/screenshots/feature-4.png",
    alt: "跨平台展示：手机端与桌面端 OlivOS 托盘",
  },
];

function FeatureShot({ feature }) {
  const [status, setStatus] = useState("loading"); // loading | loaded | error
  const tiltRef = useTilt({ max: 10, scale: 1.03 });
  const imageRef = useRef(null);

  useEffect(() => {
    const image = imageRef.current;
    if (image && image.complete && image.naturalWidth > 0) setStatus("loaded");
  }, []);

  return (
    <figure ref={tiltRef} className="feature-shot feature-media tilt">
      {status !== "error" ? (
        <>
          {feature.preview ? (
            <img
              className="shot-preview"
              src={feature.preview}
              alt=""
              aria-hidden="true"
              decoding="async"
            />
          ) : null}
          <img
            ref={imageRef}
            className={`shot-image${status === "loaded" ? " is-loaded" : ""}`}
            src={feature.src}
            alt={feature.alt}
            loading="lazy"
            decoding="async"
            onLoad={() => setStatus("loaded")}
            onError={() => setStatus("error")}
          />
        </>
      ) : null}
      {status === "error" ? (
        <div className="shot-placeholder">
          <span className="shot-ratio">16 : 9</span>
          <strong>{feature.alt}</strong>
          <code>{feature.file}</code>
        </div>
      ) : null}
    </figure>
  );
}

function FeatureRow({ feature, index }) {
  const [ref, revealed] = useReveal({ threshold: 0.12 });
  const flip = index % 2 === 1;
  return (
    <article
      ref={ref}
      className={`feature-row${flip ? " feature-row--flip" : ""} reveal-row${
        revealed ? " is-revealed" : ""
      }`}
    >
      <div className="feature-copy">
        <p className="feature-eyebrow">{feature.eyebrow}</p>
        <h2 className="feature-title">{feature.title}</h2>
        <p className="feature-desc">{feature.desc}</p>
      </div>
      <FeatureShot feature={feature} />
    </article>
  );
}

export default function Features() {
  return (
    <section className="features" aria-label="功能特性">
      {FEATURES.map((feature, index) => (
        <FeatureRow key={feature.id} feature={feature} index={index} />
      ))}
    </section>
  );
}
