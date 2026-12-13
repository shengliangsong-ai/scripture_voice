import { SupportedLang } from '../types/scripture';

export interface CloneStepItem {
  number: number;
  title: string;
  summary: string;
  bullets: string[];
}

export interface CloningCertificateInput {
  recipientName: string;
  forkedRepoUrl: string;
  liveAppUrl: string;
  newVersion: string;
  sourceRepoUrl?: string;
  issuedDate?: string;
}

export function suggestNextPatchVersion(currentVersion: string): string {
  const cleaned = currentVersion.trim().replace(/^v/i, '');
  const match = cleaned.match(/^(\d+)\.(\d+)\.(\d+)(.*)$/);
  if (!match) return '1.4.1';
  const major = Number(match[1]);
  const minor = Number(match[2]);
  const patch = Number(match[3]) + 1;
  return `${major}.${minor}.${patch}`;
}

export const SOURCE_GITHUB_REPO_URL = 'https://github.com/shengliangsong-ai/scripture_voice';

export function buildCloningCertificate({
  recipientName,
  forkedRepoUrl,
  liveAppUrl,
  newVersion,
  sourceRepoUrl = SOURCE_GITHUB_REPO_URL,
  issuedDate = new Date().toISOString().slice(0, 10),
}: CloningCertificateInput): string {
  const safeName = recipientName.trim() || '[ YOUR FULL NAME / USERNAME ]';
  const safeFork = forkedRepoUrl.trim() || 'https://github.com/[your-username]/[repo-name]';
  const safeLive = liveAppUrl.trim() || 'https://[your-live-app-url]';
  const normalizedVersion = newVersion.trim().replace(/^v/i, '') || '1.4.1';

  return [
    '========================================================================',
    '               ★  CERTIFICATE OF WEB APP CLONING  ★',
    '========================================================================',
    '',
    '                      This proudly certifies that',
    '',
    `                        ${safeName}`,
    '',
    '       has successfully forked, versioned, deployed, and verified',
    '                 a live personal edition of the web app:',
    '',
    '                            SCRIPTURE VOICE',
    '         (Offline Bible Audio, Study, Book View & Devotional PWA)',
    '',
    '  --------------------------------------------------------------------',
    `   New App Version   : v${normalizedVersion}`,
    `   Cloned From       : ${sourceRepoUrl}`,
    `   Forked Repository : ${safeFork}`,
    `   Live Website URL  : ${safeLive}`,
    '   Verification      : Build, Lint, Automated Tests & Live Smoke Check',
    `   Date Awarded      : ${issuedDate}`,
    '  --------------------------------------------------------------------',
    '',
    '   Recognized for completing every stage of modern AI-assisted cloud',
    '   publishing—from GitHub repository ownership to live web deployment.',
    '',
    '   Issued by: Scripture Voice Project (Shengliang Song)',
    '========================================================================',
  ].join('\n');
}

export function getCloneAiPlaybook(currentVersion: string): string {
  const nextVersion = suggestNextPatchVersion(currentVersion);
  return `# AI Assistant Role & Goal (For Claude or Any AI Model)
You are guiding a user with **zero software engineering experience** through cloning, versioning, deploying, testing, and certifying a personal copy of **Scripture Voice** (Vite + React 19 + TypeScript + Workbox PWA).
Keep every instruction concrete, jargon-free, and focused on exact clicks or verification checks.

## Project Context
- **Source GitHub Repository**: ${SOURCE_GITHUB_REPO_URL}
- **Current Version File**: \`package.json\` -> \`"version": "${currentVersion}"\`
- **Cache Coupling**: \`vite.config.ts\` automatically reads \`pkg.version\` from \`package.json\` to compute \`__APP_VERSION__\` and \`__DATA_VERSION__\` for Workbox & offline JSON cache busting (\`src/utils/appRefresh.ts\`).

## 7-Step Execution Workflow

### 1. Create a Free GitHub Account (User Action)
- Direct the user to https://github.com -> **Sign up** -> enter email, password, username -> verify email code -> pick **Free** plan.

### 2. Fork the GitHub Repository (User Action)
- Direct the user to \`${SOURCE_GITHUB_REPO_URL}\`.
- Click **Fork** (top-right) -> keep \`main\` branch -> click **Create fork**.
- Confirm URL bar now reads \`https://github.com/<THEIR_USERNAME>/scripture_voice\`.

### 3. Open a Google AI Studio Account (User Action)
- Direct the user to https://aistudio.google.com and sign in with any Google account.

### 4. Import From Their Cloned GitHub Repository (User Action)
- In Google AI Studio, open **Build** -> **Import from GitHub** -> authorize GitHub -> select \`<THEIR_USERNAME>/<REPO_NAME>\` -> **Import**.
- Wait for the live dev preview to start cleanly.

### 5. Increase the Web App Version (AI Action)
- Update \`package.json\` \`"version"\` from \`"${currentVersion}"\` to \`"${nextVersion}"\` (or requested SemVer).
- Run verification checks before deploying:
  - \`npm run lint\` (\`tsc --noEmit\`)
  - \`npm test\` (\`tsx --test tests/*.test.ts\`)
  - \`npm run build\` (verify Vite + Workbox PWA precache build succeeds).

### 6. Deploy and Test Live (User + AI Action)
- Click **Deploy** / **Publish** in Google AI Studio to get the public \`https://...\` URL.
- Open the live URL and verify 5 smoke checks:
  1. App loads cleanly with zero console/runtime errors and shows \`v${nextVersion}\` in How It Works.
  2. Chapter navigation works across Old & New Testament books (e.g., Psalms 23, John 3).
  3. Audio playback (**Listen**) speaks chapters and continues smoothly to the next chapter.
  4. Book View Full Screen enters and exits cleanly on desktop and iPhone/Android PWA.
  5. Bookmarks/notes/preferences persist across page reload.

### 7. Award the Certificate of Web App Cloning
- Once live checks pass, collect **Builder Name**, **GitHub Fork URL**, **Live Deployed URL**, and **New Version** (\`v${nextVersion}\`), and output the filled **Official Certificate of Web App Cloning**.`;
}

export interface CloneGuideStrings {
  tabOverview: string;
  tabCloneGuide: string;
  humanSectionTitle: string;
  humanSectionSubtitle: string;
  steps: CloneStepItem[];
  aiSectionTitle: string;
  aiSectionSubtitle: string;
  copyAiPromptButton: string;
  copiedLabel: string;
  certSectionTitle: string;
  certSectionSubtitle: string;
  fieldNameLabel: string;
  fieldNamePlaceholder: string;
  fieldForkLabel: string;
  fieldLiveUrlLabel: string;
  fieldVersionLabel: string;
  copyCertButton: string;
}

export function getCloneGuideStrings(lang: SupportedLang): CloneGuideStrings {
  if (lang === 'zh') {
    return {
      tabOverview: '離線架構說明',
      tabCloneGuide: '複製與部署指南',
      humanSectionTitle: '零程式基礎教學：7 步驟複製屬於您的網站',
      humanSectionSubtitle:
        '不需要任何寫程式經驗，只要跟著以下 7 個步驟點擊按鈕，就能把「聖經之音」複製到您的帳號並發布成公開網站。',
      steps: [
        {
          number: 1,
          title: '建立免費的 GitHub 帳號',
          summary: 'GitHub 就像是存放網站程式的雲端硬碟。',
          bullets: [
            '開啟瀏覽器前往 github.com，點擊右上角 Sign up。',
            '輸入 Email、設定密碼與使用者名稱（例如 alex-reader）。',
            '輸入信箱收到的驗證碼，方案選擇免費版（Free）即可。',
          ],
        },
        {
          number: 2,
          title: 'Fork（複製一份）專案倉庫',
          summary: 'Fork 的意思是在您的帳號底下建立一份完全獨立的專案複本。',
          bullets: [
            `登入 GitHub 後打開專案網址：${SOURCE_GITHUB_REPO_URL}`,
            '點擊頁面右上方的 Fork 按鈕（樹枝分岔圖示）。',
            '維持預設主分支設定，點擊綠色的 Create fork 按鈕，等待幾秒鐘即可完成。',
          ],
        },
        {
          number: 3,
          title: '開啟 Google AI Studio 帳號',
          summary: 'Google AI Studio 會自動幫您把程式碼變成可瀏覽的網頁。',
          bullets: [
            '打開新分頁前往 aistudio.google.com。',
            '使用任一 Google / Gmail 帳號登入並同意服務條款。',
          ],
        },
        {
          number: 4,
          title: '匯入您剛剛 Fork 的 GitHub 專案',
          summary: '將您的 GitHub 複本連接到 Google AI Studio Build。',
          bullets: [
            '在 Google AI Studio 左側選單進入 Build（建立應用程式）。',
            '選擇 Import from GitHub（從 GitHub 匯入），並授權存取您的帳號。',
            '從清單選擇您剛剛建立的專案複本並點擊 Import，等待右側出現網站預覽。',
          ],
        },
        {
          number: 5,
          title: '調升網站版本號',
          summary: '讓您的複本擁有專屬的新版本編號（例如從 1.4.0 升級為 1.4.1）。',
          bullets: [
            '在 Google AI Studio 對話框直接輸入：「請幫我把 package.json 的 version 升級一個小版本號，並檢查建置沒有錯誤。」',
            '系統會自動同步離線快取版本指紋，無須手動改任何設定檔。',
          ],
        },
        {
          number: 6,
          title: '部署並實機測試公開網站',
          summary: '取得全世界都能開啟的正式網站連結並做一次完整檢查。',
          bullets: [
            '點擊畫面右上角 Deploy / Publish（部署發布），產生您的專屬 https:// 公開網址。',
            '打開網址測試：切換書卷與章節、點擊「聆聽」語音導讀、在書頁模式切換全螢幕、新增書籤並重新整理確認資料保留。',
          ],
        },
        {
          number: 7,
          title: '領取「網站複製認證證書」',
          summary: '完成上述檢查後，於下方填入您的資料即可產生並複製專屬紀念證書！',
          bullets: [
            '在下方證書產生器輸入您的名字、Fork 網址、上線網址與新版本號。',
            '點擊「複製認證證書」保存或分享您的成果。',
          ],
        },
      ],
      aiSectionTitle: '給 Claude 或任何 AI 模型的完整執行指令',
      aiSectionSubtitle:
        '想讓 Claude、Gemini 或其他 AI 助理帶領您完成複製、升級版本、驗證與發證？直接複製整段指令貼給它即可。',
      copyAiPromptButton: '複製 AI 完整指令',
      copiedLabel: '已複製',
      certSectionTitle: '第 7 步：網站複製認證證書產生器',
      certSectionSubtitle: '實機測試成功後，填入資料即可即時產生正式證書文字供複製保存。',
      fieldNameLabel: '您的姓名或暱稱',
      fieldNamePlaceholder: '例如：Alex Lin',
      fieldForkLabel: '您的 GitHub Fork 網址',
      fieldLiveUrlLabel: '您的公開上線網址',
      fieldVersionLabel: '新版本號',
      copyCertButton: '複製認證證書',
    };
  }

  if (lang === 'zh-CN') {
    return {
      tabOverview: '离线架构说明',
      tabCloneGuide: '复制与部署指南',
      humanSectionTitle: '零编程基础教程：7 步复制属于您的网站',
      humanSectionSubtitle:
        '不需要任何编程经验，只要跟着下面 7 个步骤点击按钮，就能把“圣经之音”复制到您的账号并发布成公开网站。',
      steps: [
        {
          number: 1,
          title: '创建免费的 GitHub 账号',
          summary: 'GitHub 就像是存放网站代码的云端硬盘。',
          bullets: [
            '打开浏览器访问 github.com，点击右上角 Sign up。',
            '填写邮箱、设置密码和用户名（例如 alex-reader）。',
            '输入邮箱收到的验证码，套餐选择免费版（Free）即可。',
          ],
        },
        {
          number: 2,
          title: 'Fork（复制一份）项目仓库',
          summary: 'Fork 的意思是在您的账号下创建一份完全独立的项目副本。',
          bullets: [
            `登录 GitHub 后打开项目网址：${SOURCE_GITHUB_REPO_URL}`,
            '点击页面右上方的 Fork 按钮（树枝分叉图标）。',
            '保持默认主分支设置，点击绿色的 Create fork 按钮，等待几秒钟即可完成。',
          ],
        },
        {
          number: 3,
          title: '开通 Google AI Studio 账号',
          summary: 'Google AI Studio 会自动帮您把代码运行成可访问的网页。',
          bullets: [
            '打开新标签页访问 aistudio.google.com。',
            '使用任意 Google / Gmail 账号登录并同意服务条款。',
          ],
        },
        {
          number: 4,
          title: '导入您刚刚 Fork 的 GitHub 项目',
          summary: '将您的 GitHub 副本连接到 Google AI Studio Build。',
          bullets: [
            '在 Google AI Studio 左侧菜单进入 Build（构建应用）。',
            '选择 Import from GitHub（从 GitHub 导入），并授权访问您的账号。',
            '从列表选择您刚刚创建的项目副本并点击 Import，等待右侧出现网站预览。',
          ],
        },
        {
          number: 5,
          title: '升级网站版本号',
          summary: '让您的副本拥有专属的新版本号（例如从 1.4.0 升级为 1.4.1）。',
          bullets: [
            '在 Google AI Studio 对话框直接输入：“请帮我把 package.json 的 version 升级一个小版本号，并验证构建没有错误。”',
            '系统会自动同步离线缓存版本指纹，无需手动修改其他配置文件。',
          ],
        },
        {
          number: 6,
          title: '部署并实机测试公开网站',
          summary: '获取所有人都能打开的正式网站链接并做一次完整检查。',
          bullets: [
            '点击屏幕右上角 Deploy / Publish（部署发布），生成您的专属 https:// 公开网址。',
            '打开网址测试：切换书卷与章节、点击“收听”语音导读、在书页模式切换全屏、添加书签并刷新页面确认数据保留。',
          ],
        },
        {
          number: 7,
          title: '领取“网站复制认证证书”',
          summary: '完成上述检查后，在下方填入您的信息即可生成并复制专属纪念证书！',
          bullets: [
            '在下方证书生成器输入您的名字、Fork 网址、上线网址与新版本号。',
            '点击“复制认证证书”保存或分享您的成果。',
          ],
        },
      ],
      aiSectionTitle: '给 Claude 或任何 AI 模型的完整执行提示词',
      aiSectionSubtitle:
        '想让 Claude、Gemini 或其他 AI 助手带您完成复制、升级版本、验证与发证？直接复制整段提示词发给它即可。',
      copyAiPromptButton: '复制 AI 完整指令',
      copiedLabel: '已复制',
      certSectionTitle: '第 7 步：网站复制认证证书生成器',
      certSectionSubtitle: '实机测试成功后，填写信息即可实时生成正式证书文本供复制保存。',
      fieldNameLabel: '您的姓名或昵称',
      fieldNamePlaceholder: '例如：Alex Lin',
      fieldForkLabel: '您的 GitHub Fork 网址',
      fieldLiveUrlLabel: '您的公开上线网址',
      fieldVersionLabel: '新版本号',
      copyCertButton: '复制认证证书',
    };
  }

  return {
    tabOverview: 'Offline Overview',
    tabCloneGuide: 'Clone This Website',
    humanSectionTitle: 'Beginner Guide: Clone & Launch Your Own Website (Zero Coding)',
    humanSectionSubtitle:
      'No programming experience needed. Follow these 7 steps to copy Scripture Voice to your own account, bump its version, publish it live, and earn your certificate.',
    steps: [
      {
        number: 1,
        title: 'Create a Free GitHub Account',
        summary: 'GitHub stores the website files safely (like Google Drive for apps).',
        bullets: [
          'Open github.com in your browser and click Sign up in the top-right.',
          'Enter your email, create a password, and pick a username (e.g., alex-reader).',
          'Confirm the email verification code and select the Free plan.',
        ],
      },
      {
        number: 2,
        title: 'Fork (Copy) the GitHub Repository',
        summary: 'Forking creates your own personal copy of the entire project.',
        bullets: [
          `Open ${SOURCE_GITHUB_REPO_URL} on GitHub while signed in.`,
          'Click the Fork button near the top-right corner.',
          'Keep the default main branch checked and click the green Create fork button.',
        ],
      },
      {
        number: 3,
        title: 'Open a Google AI Studio Account',
        summary: 'Google AI Studio turns your project copy into a live running website.',
        bullets: [
          'Open a new tab and go to aistudio.google.com.',
          'Sign in with any Google / Gmail account and accept the terms if asked.',
        ],
      },
      {
        number: 4,
        title: 'Import Your Cloned GitHub Repository',
        summary: 'Connect your personal GitHub fork into Google AI Studio Build.',
        bullets: [
          'In Google AI Studio, open Build and choose Import from GitHub.',
          'Authorize GitHub access, pick your forked repository, and click Import.',
          'Wait 15–30 seconds until the live website preview appears.',
        ],
      },
      {
        number: 5,
        title: 'Increase the Web App Version',
        summary: 'Give your new clone its own incremented version number (e.g., 1.4.1).',
        bullets: [
          'Type in Google AI Studio chat: "Please increase the web app version in package.json by one patch version and verify the build succeeds."',
          'The PWA and offline cache version fingerprint updates automatically from package.json.',
        ],
      },
      {
        number: 6,
        title: 'Deploy and Test Your Website Live',
        summary: 'Publish your app to a real public URL and run a quick live test.',
        bullets: [
          'Click Deploy / Publish in Google AI Studio to generate your public https:// link.',
          'Open the link and verify: switching books/chapters, tapping Listen for speech audio, Book View Full Screen enter/exit, and bookmark persistence after reload.',
        ],
      },
      {
        number: 7,
        title: 'Award Yourself the Certificate of Web App Cloning',
        summary: 'Once live testing passes, generate and save your official completion certificate below.',
        bullets: [
          'Enter your name, GitHub fork URL, live website URL, and new version below.',
          'Click Copy Certificate to save or print your achievement.',
        ],
      },
    ],
    aiSectionTitle: 'Playbook & Prompt for Claude (or Any AI Assistant)',
    aiSectionSubtitle:
      'Copy and paste this complete prompt into Claude, Gemini, or any AI assistant to guide or automate all 7 cloning steps.',
    copyAiPromptButton: 'Copy AI Playbook',
    copiedLabel: 'Copied',
    certSectionTitle: 'Step 7: Certificate of Web App Cloning Generator',
    certSectionSubtitle:
      'Fill in your deployed details below to generate your personalized official certificate.',
    fieldNameLabel: 'Builder Name',
    fieldNamePlaceholder: 'e.g., Alex Rivera',
    fieldForkLabel: 'Forked GitHub Repository URL',
    fieldLiveUrlLabel: 'Live Deployed Website URL',
    fieldVersionLabel: 'New App Version',
    copyCertButton: 'Copy Certificate',
  };
}
