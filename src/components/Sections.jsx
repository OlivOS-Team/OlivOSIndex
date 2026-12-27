import Icon from "./Icons.jsx";
import useTilt from "../hooks/useTilt.js";
import useReveal from "../hooks/useReveal.js";

export function SectionHead({ title, description, id, reveal = false }) {
  const [ref, visible] = useReveal({ threshold: 0.2 });
  return (
    <div
      ref={ref}
      className={`section-head${reveal ? ` reveal-block${visible ? " is-revealed" : ""}` : ""}`}
    >
      <div className="section-heading">
        <h2 id={id}>{title}</h2>
        {description ? <p className="section-desc">{description}</p> : null}
      </div>
    </div>
  );
}

const QUICK_LINKS = [
  { href: "https://doc.olivos.wiki/", icon: "book", label: "使用文档" },
  { href: "https://forum.olivos.run/", icon: "chat", label: "社区论坛" },
  { href: "https://github.com/OlivOS-Team", icon: "github", label: "GitHub" },
  { href: "https://plugins.olivos.run/", icon: "grid", label: "插件市场" },
  { href: "https://afdian.com/a/OlivOS", icon: "heart", label: "赞助支持" },
];

/** maa.plus 式的居中一排快捷入口按钮。 */
export function QuickLinks() {
  const [ref, visible] = useReveal({ threshold: 0.25 });
  return (
    <section
      ref={ref}
      className={`section quick-links-section${visible ? " is-revealed" : ""}`}
      aria-label="快速链接"
    >
      <div className="quick-links">
        {QUICK_LINKS.map((link, index) => (
          <a
            key={link.href}
            className="btn btn-lg quick-link"
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            style={{ "--i": index }}
          >
            <Icon name={link.icon} size={18} />
            <span>{link.label}</span>
          </a>
        ))}
      </div>
    </section>
  );
}

// 来自 OlivOS README 的「兼容」徽章列表
const COMPAT = [
  "OneBot v11",
  "OneBot v12",
  "RED 协议",
  "QQ",
  "NapCat",
  "go-cqhttp",
  "AstraGoCQ",
  "Walle-Q",
  "微信",
  "ComWeChatBotClient",
  "QQ 全域机器人",
  "QQ 频道",
  "钉钉",
  "Discord",
  "哔哩哔哩",
  "Telegram",
  "开黑啦 KOOK",
  "黑盒语音",
  "大别野",
  "Dodo",
  "Fanbook",
  "Hack.Chat",
  "FF14 ACT",
];

export function CompatSection() {
  return (
    <section className="section" aria-labelledby="compat-title">
      <SectionHead
        id="compat-title"
        title="广泛的平台兼容"
        description="通过 OneBot、官方机器人接口与各协议适配器接入主流即时通讯平台"
      />
      <div className="tags-row compat-tags">
        {COMPAT.map((name) => (
          <span className="tag" key={name}>
            {name}
          </span>
        ))}
      </div>
    </section>
  );
}

const RESOURCES = [
  {
    href: "https://doc.olivos.wiki/",
    icon: "book",
    title: "使用文档",
    meta: "doc.olivos.wiki",
    summary: "从安装、配置到插件开发的完整官方文档。",
  },
  {
    href: "https://forum.olivos.run/",
    icon: "chat",
    title: "社区论坛",
    meta: "forum.olivos.run",
    summary: "交流使用经验、反馈问题与获取官方支持。",
  },
  {
    href: "https://plugins.olivos.run/",
    icon: "grid",
    title: "OlivOS 插件市场",
    meta: "plugins.olivos.run",
    summary: "浏览、搜索与安装官方及社区插件，含组合包与开放 API。",
  },
  {
    href: "https://hub.docker.com/r/olivosteam/olivadice",
    icon: "box",
    title: "OlivOS Docker",
    meta: "olivosteam/olivadice",
    summary: "容器化部署包，直接运行 OlivOS 与青果骰。",
  },
  {
    href: "https://github.com/OlivOS-Team/OlivOS",
    icon: "github",
    title: "OlivOS 仓库",
    meta: "OlivOS-Team/OlivOS",
    summary: "查看框架源码、提交 Issue 与追踪每一次版本发布。",
  },
  {
    href: "https://github.com/OlivOS-Team/OlivOS-Companion",
    icon: "monitor",
    title: "OlivOS 托盘仓库",
    meta: "OlivOS-Team/OlivOS-Companion",
    summary: "多实例 WebUI 客户端与本地实例管理器的源码和开发文档。",
  },
  {
    href: "https://dice.trpgwiki.com/",
    icon: "dice",
    title: "青果骰 OlivaDice",
    meta: "dice.trpgwiki.com",
    summary: "基于 OlivOS 的青果跨平台跑团核心机器人",
  },
  {
    href: "https://github.com/lunzhiPenxil/OlivOSOnebotV11",
    icon: "plug",
    title: "OlivOSOnebotV11",
    meta: "lunzhiPenxil/OlivOSOnebotV11",
    summary: "基于 OlivOS 的 OneBot V11 协议端，支持多后端对多账号、多平台连接。",
  },
  {
    href: "https://github.com/lunzhiPenxil/OlivOSAIChatAssassin",
    icon: "bot",
    title: "群聊刺客",
    meta: "lunzhiPenxil/OlivOSAIChatAssassin",
    summary: "基于 OpenAI 兼容 API 的群聊 AI 助手，收集聊天记录并择机加入群聊。",
  },
  {
    href: "https://github.com/lunzhiPenxil/OlivOSArknightsAssistant",
    icon: "gamepad",
    title: "明日方舟助手",
    meta: "lunzhiPenxil/OlivOSArknightsAssistant",
    summary: "明日方舟助手机器人：寻访模拟、卡池记录、干员图鉴、公招计算与理智提醒。",
  },
  {
    href: "https://avatar.olivos.run/",
    icon: "smile",
    title: "OlivOS 脸谱",
    meta: "avatar.olivos.run",
    summary: "输入任意文本生成确定性的 OlivOS 风格几何头像，支持导出 PNG。",
  },
  {
    href: "https://afdian.com/a/OlivOS",
    icon: "heart",
    title: "赞助支持",
    meta: "afdian.com/a/OlivOS",
    summary: "在爱发电支持 OlivOS 项目的持续开发与维护。",
  },
];

function ResourceCard({ item, index = 0 }) {
  const tiltRef = useTilt({ max: 10, scale: 1.02 });
  const [revealRef, revealed] = useReveal({ threshold: 0.12 });
  const setRef = (element) => {
    tiltRef.current = element;
    revealRef.current = element;
  };
  return (
    <a
      ref={setRef}
      className={`plugin-card link-card tilt reveal${revealed ? " is-revealed" : ""}`}
      style={{ "--reveal-delay": `${(index % 4) * 70}ms` }}
      href={item.href}
      target="_blank"
      rel="noopener noreferrer"
    >
      <div className="card-head">
        <h3 className="card-title">{item.title}</h3>
        <span className="link-card-icon">
          <Icon name={item.icon} size={18} />
        </span>
      </div>
      <p className="card-meta">{item.meta}</p>
      <p className="card-summary">{item.summary}</p>
    </a>
  );
}

/** maa.plus 式的链接卡片网格（此处为 OlivOS 生态与官方资源）。 */
export function ResourceLinks() {
  return (
    <section className="section" aria-labelledby="resources-title">
      <SectionHead
        id="resources-title"
        title="生态与资源"
        description="官方文档、社区与合作伙伴"
        reveal
      />
      <div className="link-grid">
        {RESOURCES.map((item, index) => (
          <ResourceCard key={item.href} item={item} index={index} />
        ))}
      </div>
    </section>
  );
}
