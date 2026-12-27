import { useEffect, useMemo, useState } from "react";

/**
 * 氛围背景与滚动进度条 —— 与插件市场首页同一套视觉语言
 * （极光光斑 + 上浮粒子 + 顶部渐变进度条）。全部为装饰元素，aria-hidden。
 */

const PARTICLE_TINTS = ["", "tint-blue", "tint-cyan", "tint-violet"];

// 模块加载时生成一次，避免每次渲染粒子位置跳动
const PARTICLES = Array.from({ length: 16 }, (_, index) => {
  const seed = (index * 2654435761) % 1000;
  const rand = (offset) => ((seed * (offset + 7)) % 997) / 997;
  return {
    left: 4 + rand(1) * 92,
    size: 3 + Math.round(rand(2) * 5),
    duration: 16 + Math.round(rand(3) * 18),
    delay: Math.round(rand(4) * 30),
    opacity: 0.35 + rand(5) * 0.5,
    tint: PARTICLE_TINTS[index % PARTICLE_TINTS.length],
  };
});

export function AmbientBackground() {
  return (
    <>
      <div className="ambient-aurora" aria-hidden="true" />
      <div className="ambient-particles" aria-hidden="true">
        {PARTICLES.map((particle, index) => (
          <span
            key={index}
            className={`ambient-particle ${particle.tint}`.trim()}
            style={{
              left: `${particle.left}%`,
              width: `${particle.size}px`,
              height: `${particle.size}px`,
              opacity: particle.opacity,
              animationDuration: `${particle.duration}s`,
              animationDelay: `-${particle.delay}s`,
            }}
          />
        ))}
      </div>
    </>
  );
}

export function ScrollProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const update = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const value = max > 0 ? window.scrollY / max : 0;
      setProgress(Math.min(1, Math.max(0, value)));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return <div className="progress-bar" style={{ width: `${progress * 100}%` }} aria-hidden="true" />;
}

/** 数字按固定小数位缓动，用于发布对象的 memo 依赖。 */
export function useStablePlatform(platform) {
  return useMemo(() => platform, [platform.os, platform.arch]);
}
