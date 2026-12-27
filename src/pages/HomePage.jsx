import { useLayoutEffect, useRef } from "react";
import Hero from "../components/Hero.jsx";
import Features from "../components/Features.jsx";
import { QuickLinks, ResourceLinks } from "../components/Sections.jsx";

/**
 * 主页：两个独立视图。
 * 1) 首屏视图（Hero）——固定占满视口高度（去掉 header），内容按视口高度自动缩放，
 *    保证任何屏幕尺寸下都能完整看到首屏画面；
 * 2) 第二视图（快捷链接 + 4 栏「描述 + 截图」左右交替 + 生态与资源）——向下滚动时
 *    直接从第一屏吸附进入，不出现中间停在半屏的状态。
 */

/** 第二视图顶部对齐到 sticky header 下方时的 scrollY。 */
function snapTargetY(restEl) {
  const header = document.querySelector(".site-header");
  const headerH = header ? header.offsetHeight : 0;
  const top = restEl.getBoundingClientRect().top + window.scrollY - headerH;
  const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  return Math.max(0, Math.min(top, max));
}

export default function HomePage({ snapshot, platform, proxyContext }) {
  const screenRef = useRef(null);
  const scaleRef = useRef(null);
  const restRef = useRef(null);

  // 自适应缩放：把首屏内容缩放到刚好放进一屏（大屏不放大，scale 上限 1）
  useLayoutEffect(() => {
    const screen = screenRef.current;
    const content = scaleRef.current;
    if (!screen || !content) return undefined;

    const fit = () => {
      const header = document.querySelector(".site-header");
      const headerH = header ? header.offsetHeight : 0;
      const screenStyle = window.getComputedStyle(screen);
      const padY =
        (parseFloat(screenStyle.paddingTop) || 0) +
        (parseFloat(screenStyle.paddingBottom) || 0);
      const avail = Math.max(0, window.innerHeight - headerH - padY);
      // offsetHeight 含已经分配的 --hero-spread（两处组间距各加一份），扣掉后得到基础自然高度
      const spreadNow = parseFloat(screen.style.getPropertyValue("--hero-spread")) || 0;
      const natural = content.offsetHeight - spreadNow * 2;
      if (!avail || !natural) return;

      if (natural <= avail) {
        // 有富余高度时，把其中约 4 成（每处最多 24px）均分给两处组间距，让三组内容更舒展
        const spare = avail - natural;
        const spread = Math.max(0, Math.min(24, spare * 0.2));
        const spreadValue = `${spread.toFixed(1)}px`;
        if (screen.style.getPropertyValue("--hero-spread") !== spreadValue) {
          screen.style.setProperty("--hero-spread", spreadValue);
        }
        if (screen.style.getPropertyValue("--hero-scale") !== "1") {
          screen.style.setProperty("--hero-scale", "1");
        }
        return;
      }

      if (spreadNow !== 0) {
        screen.style.setProperty("--hero-spread", "0px");
      }
      const scale = Math.min(1, Math.max(0.3, avail / natural));
      const next = scale.toFixed(4);
      if (screen.style.getPropertyValue("--hero-scale") !== next) {
        screen.style.setProperty("--hero-scale", next);
      }
    };

    fit();
    // 首帧布局 / 视口高度尚未稳定时可能量到瞬时尺寸，短时轮询 + 事件兜底
    const raf = requestAnimationFrame(fit);
    const lateTimer = window.setTimeout(fit, 300);
    const pollTimer = window.setInterval(fit, 200);
    const stopPollTimer = window.setTimeout(() => window.clearInterval(pollTimer), 15000);
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(fit) : null;
    if (observer) {
      observer.observe(screen);
      observer.observe(content);
    }
    window.addEventListener("resize", fit);
    window.addEventListener("load", fit);
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", fit);
    }
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(fit).catch(() => {});
    }
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(lateTimer);
      clearInterval(pollTimer);
      clearTimeout(stopPollTimer);
      if (observer) observer.disconnect();
      window.removeEventListener("resize", fit);
      window.removeEventListener("load", fit);
      if (window.visualViewport) {
        window.visualViewport.removeEventListener("resize", fit);
      }
    };
  }, []);

  // 首屏 ↔ 第二视图：滚轮直接翻一屏；触摸/滚动条/键盘停止后若停在中间则吸附到最近端点
  useLayoutEffect(() => {
    const screen = screenRef.current;
    const rest = restRef.current;
    if (!screen || !rest) return undefined;

    const prefersReduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let animatingUntil = 0;
    let settleTimer = 0;

    const scrollTo = (top) => {
      animatingUntil = performance.now() + 800;
      window.scrollTo({ top, behavior: prefersReduced ? "auto" : "smooth" });
    };

    const onWheel = (event) => {
      if (event.ctrlKey || event.metaKey || event.deltaY === 0) return;
      if (performance.now() < animatingUntil) {
        event.preventDefault();
        return;
      }
      const snapY = snapTargetY(rest);
      if (snapY <= 1) return;
      const y = window.scrollY;
      const goingDown = event.deltaY > 0;
      if (goingDown && y < snapY - 1) {
        event.preventDefault();
        scrollTo(snapY);
      } else if (!goingDown && y > 1 && y <= snapY + 1) {
        event.preventDefault();
        scrollTo(0);
      }
    };

    const settle = () => {
      if (performance.now() < animatingUntil) return;
      const snapY = snapTargetY(rest);
      if (snapY <= 1) return;
      const y = window.scrollY;
      if (y > 1 && y < snapY - 1) {
        scrollTo(y < snapY / 2 ? 0 : snapY);
      }
    };

    const onScroll = () => {
      if (performance.now() < animatingUntil) return;
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(settle, 140);
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(settleTimer);
    };
  }, []);

  return (
    <div className="home-flow">
      <section className="hero-screen" ref={screenRef} aria-label="首屏">
        <div className="hero-scale" ref={scaleRef}>
          <Hero snapshot={snapshot} platform={platform} proxyContext={proxyContext} />
        </div>
      </section>
      <div className="home-rest" ref={restRef}>
        <QuickLinks />
        <Features />
        <ResourceLinks />
      </div>
    </div>
  );
}
