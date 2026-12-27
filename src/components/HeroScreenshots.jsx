import { useEffect, useRef, useState } from "react";
import useTilt from "../hooks/useTilt.js";
import { SHOT_PREVIEWS } from "../data/shotPreviews.js";

/**
 * Hero 截图展示：两张 16:9 截图沿对角线错开叠放（后图左上、前图右下）。
 *
 * 图片预留位置：把文件放到 public/screenshots/ 下即可自动显示：
 *   - public/screenshots/hero-1.png  （左上 / 后层）
 *   - public/screenshots/hero-2.png  （右下 / 前层）
 * 未放置图片（或加载失败）时显示同比例的占位框，方便后续补图。
 */
export const HERO_SHOTS = [
  {
    id: "back",
    src: "./screenshots/hero-1.png",
    preview: SHOT_PREVIEWS["hero-1.png"],
    file: "public/screenshots/hero-1.png",
    alt: "OlivOS 托盘实例列表",
  },
  {
    id: "front",
    src: "./screenshots/hero-2.png",
    preview: SHOT_PREVIEWS["hero-2.png"],
    file: "public/screenshots/hero-2.png",
    alt: "OlivOS WebUI 仪表盘",
  },
];

function Shot({ shot }) {
  const [status, setStatus] = useState("loading"); // loading | loaded | error
  const tiltRef = useTilt({ max: 10, scale: 1.03 });
  const imageRef = useRef(null);

  useEffect(() => {
    const image = imageRef.current;
    if (image && image.complete && image.naturalWidth > 0) setStatus("loaded");
  }, []);

  return (
    <figure ref={tiltRef} className={`shot shot--${shot.id} tilt`}>
      {status !== "error" ? (
        <>
          {shot.preview ? (
            <img
              className="shot-preview"
              src={shot.preview}
              alt=""
              aria-hidden="true"
              decoding="async"
            />
          ) : null}
          <img
            ref={imageRef}
            className={`shot-image${status === "loaded" ? " is-loaded" : ""}`}
            src={shot.src}
            alt={shot.alt}
            decoding="async"
            onLoad={() => setStatus("loaded")}
            onError={() => setStatus("error")}
          />
        </>
      ) : null}
      {status === "error" ? (
        <div className="shot-placeholder">
          <span className="shot-ratio">16 : 9</span>
          <strong>{shot.alt}</strong>
          <code>{shot.file}</code>
        </div>
      ) : null}
    </figure>
  );
}

export default function HeroScreenshots() {
  return (
    <div className="shots" role="group" aria-label="界面预览">
      {HERO_SHOTS.map((shot) => (
        <Shot key={shot.id} shot={shot} />
      ))}
    </div>
  );
}
