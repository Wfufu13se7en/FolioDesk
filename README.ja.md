<div align="center">

<img src="assets/logo.png" width="128" alt="FolioDesk ロゴ" />

# FolioDesk · 拾光書桌

**ローカルファーストの AI 学習ワークスペース —— 時間割・タスク・集中タイマー・日記・AI コンパニオンを、一つの机に。**

[![License: AGPL-3.0](https://img.shields.io/badge/License-AGPL--3.0-blue.svg)](LICENSE)
[![Platform](https://img.shields.io/badge/platform-macOS%20(Apple%20Silicon)-lightgrey.svg)](#クイックスタート)
[![Electron](https://img.shields.io/badge/Electron-45-47848F.svg)](https://www.electronjs.org/)
[![Version](https://img.shields.io/badge/version-1.4.2-brightgreen.svg)](#)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-orange.svg)](#コントリビュート)

[简体中文](README.md) · [English](README.en.md) · [日本語](README.ja.md)

<img src="assets/dashboard.png" width="860" alt="FolioDesk ダッシュボード" />

🎬 **[デモ動画を見る](https://github.com/Wfufu13se7en/FolioDesk/releases/download/v1.3.14/FolioDesk-demo.mp4)**（75秒）

</div>

## FolioDesk を作った理由

大学生の学習情報は、教務システム、メモアプリ、ポモドーロタイマー、チャットツールに散らばっています。FolioDesk はそれらを一つのローカルアプリにまとめます。開けば今日の授業、やること、集中目標が一目でわかります。アカウント不要、クラウド不要。データは自分のパソコンの中だけにあります。

これは本物の vibe coding の記録でもあります。国際経済と貿易を専攻する大学3年生が AI とペアを組み、アイデアから日常使いできる Mac アプリまで2日で仕上げました。

## 機能

- 📅 **時間割のスマート取り込み** —— 大学システムから書き出した時間割 PDF（または写真を AI ビジョンで読み取り）を入れるだけ。科目・週・教室・教員を自動解析し、編集可能なプレビューを確認してから書き込みます。再取り込み時は重複を作らず不足分を補います。学籍番号は保存しません。
- 📝 **試験日程の同期** —— 試験日程の Excel を取り込むと、カレンダーとリマインダーに自動反映。再取り込み時の重複も自動で除去します。
- ✅ **タスクと予定の分離** —— タスクは「やること」でチェック可能、予定は「その時刻のリマインダー」でカレンダー専用。期限切れは完了するまで表示され続けます。
- ⏱️ **没入型フォーカス** —— 本物のフルスクリーンタイマー。ポモドーロ 25+5、52/17、90分リズム、45+15 の4つの集中メソッドを内蔵し、1〜180分までカスタム可能です。
- 🤖 **AI コンパニオン** —— 自分のモデル API（OpenAI / Anthropic 両プロトコル対応、DeepSeek など）を持ち込めます。自然な言葉でタスクや予定を追加でき、確認するまで書き込まれません。AI プランニングと、クローラーが事実を集めて AI が要約だけを行う、出典をたどれるデイリーブリーフィングも搭載。
- 📔 **日記と連続学習** —— 気分はカスタム可能。丸いカレンダーでチェックインし、集中目標と連続日数が一目でわかります。
- 🔒 **プライバシーモード** —— ワンタップで日記と AI チャットを隠し、パスワードで解除。データ消去には第二パスワードが必要です。
- 🎛️ **表と裏の二つの顔** —— 管理画面でモジュールの表示・非表示・削除、AI API 設定、データの入出力、アプリ内アップデートができます。
- 🎨 **クロームシルバーのデザイン** —— 液体金属のクロームシルバーとアイスブルーの反射、ライト／ダーク両テーマ、ツバメのロゴ。

<div align="center">
<img src="assets/focus.png" width="720" alt="没入型フォーカスタイマー" />
</div>

## クイックスタート

### ダウンロード（macOS、Apple Silicon）

[Releases](../../releases) から最新の `FolioDesk-*-mac-arm64.zip` をダウンロードし、解凍して `FolioDesk.app` をデスクトップまたは「アプリケーション」にドラッグしてください。

> 🔑 **クローズドベータ中**：初回起動時に招待コード（`FD-XXXX-XXXX`）の入力が必要です。招待コードは作者から個別に配布されます。

> アプリは未署名です。初回起動で「壊れています」と表示されたら、ターミナルで次を実行してください。
>
> ```bash
> xattr -cr ~/Desktop/FolioDesk.app
> ```
>
> データは `~/Library/Application Support/FolioDesk/` に保存されるため、アプリを置き換えても消えません。

### ダウンロード（Windows、x64）

[Releases](../../releases) から `FolioDesk-*-win-x64.zip` をダウンロードし、解凍してフォルダ内の `FolioDesk.exe` を実行してください。

> 🔑 **クローズドベータ中**：初回起動時に招待コード（`FD-XXXX-XXXX`）の入力が必要です。招待コードは作者から個別に配布されます。申請は TikTok（@user8106126691833）の FolioDesk 動画に「beta」とコメントしてください。

> アプリは未署名です。初回起動時に SmartScreen が表示されたら「詳細情報」→「実行」をクリックしてください。データは `%APPDATA%/FolioDesk/` に保存され、新版に置き換えても消えません。

### ソースから実行

```bash
git clone https://github.com/Wfufu13se7en/FolioDesk.git
cd FolioDesk
npm install
npm start
```

Mac アプリのパッケージ化：

```bash
npm run pack:mac
```

## 使い方

1. **学期を作る**：「学業」ページ上部で学期を新規作成（デフォルト18週：授業16週＋試験2週）。開始日から現在の週を自動計算します。
2. **時間割を取り込む**：「カレンダー」ページ上部から PDF を取り込み、プレビューで教室を確認して確定します。
3. **AI を設定する**（任意）：管理画面で Base URL と API キーを入力（キーはローカル保存のみ、書き出しには含まれません）、モデルを検出して選択します。
4. **あとは使うだけ**：ダッシュボードで今日の授業とタスクを確認。「明日の15時にスライド提出をリマインドして」と言えば、AI が下書きを作って確認を求めます。

## アーキテクチャ

```
FolioDesk
├── main.js          # Electron メインプロセス：ウィンドウ、保存、AI プロキシ、更新
├── preload.js       # セキュアブリッジ
├── storage.js       # SQLite（node:sqlite）＋ JSON アトミック書き込み
├── updater.js       # アプリ内更新パッケージの検証とオーバーレイ読み込み
├── make-update.js   # 小さな更新パッケージの生成
├── renderer/
│   ├── app.js           # すべての UI とインタラクション
│   ├── pdf-parser.js    # 時間割 PDF の内蔵パーサー（依存なし）
│   ├── exam-parser.js   # 試験日程スプレッドシートのパーサー
│   └── styles.css       # クロームシルバーのデザインシステム
└── build/           # アプリアイコン
```

- **ローカルファースト**：アカウントなし、クラウドなし。データは `~/Library/Application Support/FolioDesk/`（SQLite）に保存。
- **自分のキーを持ち込む**：AI リクエストはローカルのメインプロセス経由で CORS を回避。キーは書き出しに含まれません。
- **小さなアップデート**：UI 更新は数百 KB のパッケージで配信し、アプリ内で適用して自動再起動します。

## ロードマップ

- [ ] Windows / Intel Mac ビルド
- [ ] 時間割写真の認識精度向上
- [ ] ノートと間違い復習モジュール
- [ ] UI 言語の追加（i18n）
- [ ] コード署名と公証

## コントリビュート

Issue と Pull Request を歓迎します。個人データや API キーを含めないこと、認識まわりの変更は実フォーマットのファイルでエンドツーエンド検証すること、UI 変更にはスクリーンショットを添えることをお願いします。

## ライセンス

[AGPL-3.0](LICENSE) © Wfufu13se7en
> **名称とロゴに関する声明**：FolioDesk の名称とツバメのロゴは AGPL の許諾範囲に含まれず、著作権は Wfufu13se7en に帰属します。フォークや派生プロジェクトは名称とロゴを変更し、原プロジェクトを装ってはなりません。本プロジェクトの使用・改変・配布にあたっては、すべての著作権表示とライセンス表示を保持してください。


<div align="center">

**アイデアこそがコード。AI はその手にすぎない。**

</div>
