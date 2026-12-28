<div align="center">

<img src="assets/logo.png" width="128" alt="FolioDesk logo" />

# FolioDesk · 拾光书桌

**本地优先的 AI 个人学习工作台 —— 课表、待办、专注、日记与 AI 伴侣，一张书桌全装下。**

[![License: AGPL-3.0](https://img.shields.io/badge/License-AGPL--3.0-blue.svg)](LICENSE)
[![Platform](https://img.shields.io/badge/platform-macOS%20(Apple%20Silicon)-lightgrey.svg)](#快速开始)
[![Electron](https://img.shields.io/badge/Electron-45-47848F.svg)](https://www.electronjs.org/)
[![Version](https://img.shields.io/badge/version-1.4.2-brightgreen.svg)](#)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-orange.svg)](#贡献)

[简体中文](README.md) · [English](README.en.md) · [日本語](README.ja.md)

<img src="assets/dashboard.png" width="860" alt="FolioDesk 工作台" />

🎬 **[观看演示视频](https://github.com/Wfufu13se7en/FolioDesk/releases/download/v1.3.14/FolioDesk-demo.mp4)**（75 秒）

</div>

## 为什么做 FolioDesk

大学生的学习信息散落在教务系统、备忘录、番茄钟和聊天软件里。FolioDesk 把它们收进一个本地应用：打开就是今天的课、要做的事和专注目标，不用登录，数据只存在你自己的电脑上。

它也是一个真实的 vibe coding 作品：由一名国际经济与贸易专业的大三学生与 AI 结对，两天内从想法迭代成可日常使用的 Mac 应用。

## 功能特性

- 📅 **智能课表导入** —— 上传教务系统导出的课表 PDF（或课表图片，经 AI 视觉识别），自动解析课程、周次、教室与教师，预览确认后写入；重复导入自动合并补齐，不产生重复课程。学号不保存。
- 📝 **考试安排同步** —— 导入考试安排 Excel，自动同步到日历与提醒，重复导入自动去重。
- ✅ **待办与日程分离** —— 待办是「要做的事」，可勾选；日程是「到点的提醒」，只进日历。逾期任务持续显示，直到完成。
- ⏱️ **沉浸式专注** —— 真全屏计时，内置番茄钟 25+5、52/17、90 分钟节律、45+15 四种专注方法，时长可自定义（1–180 分钟）。
- 🤖 **AI 伴侣** —— 接入你自己的模型 API（OpenAI / Anthropic 两种协议，DeepSeek 等均可），自然语言一句话添加待办/日程，确认后才写入；AI 规划、每日早报导读（爬虫抓取事实，AI 只做摘要，新闻可溯源）。
- 📔 **日记与连续学习打卡** —— 心情可自定义，圆圈日历打卡，专注目标与连续天数一目了然。
- 🔒 **隐私模式** —— 一键隐藏日记与 AI 对话，密码解锁；清空数据需二级密码。
- 🎛️ **前台 / 后台双壳** —— 后台管理功能模块（隐藏/删除/恢复）、配置 AI API、数据导入导出与应用内一键更新。
- 🎨 **铬银未来设计** —— 液态金属铬银 + 冰蓝反光，浅色/深色双主题，燕子 Logo。

<div align="center">
<img src="assets/focus.png" width="720" alt="沉浸式专注" />
</div>

## 快速开始

### 下载使用（macOS，Apple Silicon）

到 [Releases](../../releases) 下载最新版 `FolioDesk-*-mac-arm64.zip`，解压后把 `FolioDesk.app` 拖到桌面或「应用程序」。

> 🔑 **内测中**：首次打开需输入邀请码激活（格式 `FD-XXXX-XXXX`），邀请码由作者一对一发放。想申请的话，去 TikTok（@user8106126691833）在 FolioDesk 视频下评论「beta」。

> 应用未签名，首次打开若提示「已损坏」，在终端运行：
>
> ```bash
> xattr -cr ~/Desktop/FolioDesk.app
> ```
>
> 再双击打开即可。数据保存在 `~/Library/Application Support/FolioDesk/`，替换新版不丢数据。

### 下载使用（Windows，x64）

到 [Releases](../../releases) 下载 `FolioDesk-*-win-x64.zip`，解压后运行文件夹里的 `FolioDesk.exe`。

> 🔑 **内测中**：首次打开需输入邀请码激活（格式 `FD-XXXX-XXXX`），邀请码由作者一对一发放。想申请的话，去 TikTok（@user8106126691833）在 FolioDesk 视频下评论「beta」。

> 应用未签名，首次打开若出现 SmartScreen 提示，点「更多信息」→「仍要运行」即可。数据保存在 `%APPDATA%/FolioDesk/`，替换新版不丢数据。

### 从源码运行

```bash
git clone https://github.com/Wfufu13se7en/FolioDesk.git
cd FolioDesk
npm install
npm start
```

打包 Mac 应用：

```bash
npm run pack:mac
```

## 使用指南

1. **建学期**：学业页顶部新建学期（默认 18 周：16 周授课 + 2 周考试），填开学日期自动算当前周。
2. **导课表**：日历页顶部导入课表 PDF，预览核对教室列后确认导入到当前学期。
3. **配 AI**（可选）：后台「AI/API 配置」填 Base URL 与 Key（Key 只存本机，不导出），识别模型后前台可选模型使用。
4. **开始用**：工作台看今日课程与待办；说一句「明天下午 3 点提醒我交 PPT」，AI 帮你加日程。

## 架构

```
FolioDesk
├── main.js          # Electron 主进程：窗口、本地存储、AI 请求代理、更新
├── preload.js       # 安全桥接
├── storage.js       # SQLite（node:sqlite）+ JSON 原子写兜底
├── updater.js       # 应用内小更新包校验与覆盖层加载
├── make-update.js   # 生成小更新包
├── renderer/
│   ├── app.js           # 全部界面与交互
│   ├── pdf-parser.js    # 课表 PDF 内置解析（无外部依赖）
│   ├── exam-parser.js   # 考试安排 Excel 解析
│   └── styles.css       # 铬银未来设计系统
└── build/           # 应用图标
```

- **本地优先**：无账号、无云端，数据在 `~/Library/Application Support/FolioDesk/`（SQLite）。
- **AI 自带 Key**：请求经本地主进程代理，避免浏览器跨域；Key 不进导出文件。
- **小步更新**：界面层更新走几百 KB 的更新包，后台一键导入自动重启。

## 路线图

- [ ] Windows / Intel Mac 构建
- [ ] 课表图片识别准确率提升
- [ ] 笔记与错题复习模块
- [ ] 更多语言界面（i18n）
- [ ] 签名与公证，免除 Gatekeeper 提示

## 贡献

欢迎 Issue 与 Pull Request。提交前请确保：不包含任何个人数据与 API Key；识别类改动用真实格式文件端到端验证；界面改动附截图。

## 许可证

[AGPL-3.0](LICENSE) © Wfufu13se7en
> **名称与标识声明**：FolioDesk 名称与燕子 logo 不在 AGPL 开源授权范围内，版权归 Wfufu13se7en 所有。Fork 或衍生项目必须改名并更换 logo，不得冒充原项目。使用、修改或分发本项目时，必须保留全部版权与许可声明。


<div align="center">

**想法才是代码，AI 只是手。**

</div>
