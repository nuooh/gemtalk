# 🌐 Cloudflare Pages 배포 가이드

이 프로젝트는 별도의 서버나 빌드 과정이 필요 없는 **순수 정적 웹사이트(Static Web App)**이므로, **Cloudflare Pages**에서 완전 무료(무제한 대역폭, 초고속 CDN, 무료 HTTPS 및 `*.pages.dev` 도메인)로 1분 만에 전 세계에 배포할 수 있습니다.

---

## 🚀 [방법 1] GitHub 연동 자동 배포 (가장 추천 ⭐)

GitHub 저장소(`nuooh/gemtalk`)와 연결해 두면, 앞으로 코드를 수정하여 GitHub에 올릴 때마다 **Cloudflare가 100% 자동으로 감지하여 최신 상태로 재배포**해 줍니다.

### 1단계: Cloudflare 대시보드 접속
1. [Cloudflare 대시보드 (dash.cloudflare.com)](https://dash.cloudflare.com/)에 로그인합니다. (계정이 없다면 무료 가입)
2. 왼쪽 메뉴에서 **Workers & Pages** (또는 Pages) 메뉴를 클릭합니다.
3. **[Create application]** (애플리케이션 생성) 버튼을 누르고, **Pages** 탭을 선택한 뒤 **[Connect to Git]** (Git에 연결)을 클릭합니다.

### 2단계: GitHub 레포지토리 선택
1. 본인의 GitHub 계정을 연동 승인합니다.
2. 목록에서 방금 생성하신 **`nuooh/gemtalk`** 저장소를 선택하고 **[Begin setup]**을 클릭합니다.

### 3단계: 빌드 설정 입력 (아주 중요!)
빌드할 필요가 없는 순수 HTML/JS 정적 웹 사이트이므로 다음과 같이 설정합니다:
- **Project name**: 원하는 이름 (예: `physical-arcade` 또는 `gemtalk` → 나중에 `https://이름.pages.dev`가 됩니다)
- **Production branch**: `main`
- **Framework preset**: **`None`** 선택
- **Build command**: **빈칸** (아무것도 입력하지 않음)
- **Build output directory**: **빈칸** 또는 **`.`** (프로젝트 루트)

### 4단계: 배포 완료
- 하단의 **[Save and Deploy]** (저장 및 배포) 버튼을 클릭합니다.
- 약 20~30초 후 배포가 완료되며, 화면에 생성된 나만의 무료 웹사이트 주소(예: `https://gemtalk.pages.dev`)가 나타납니다!

---

## 📦 [방법 2] Direct Upload (드래그 앤 드롭으로 즉시 배포)

GitHub 연동 없이 지금 바로 웹사이트를 띄우고 싶을 때 사용하는 방법입니다:

1. [Cloudflare 대시보드](https://dash.cloudflare.com/) > **Workers & Pages** 이동
2. **[Create application]** > **Pages** 탭 선택 > **[Upload assets]** (직접 업로드) 클릭
3. **Project name** 입력 (예: `physical-hub`) 후 **[Create project]** 클릭
4. 업로드 창에 아래 프로젝트 폴더 내 파일들을 마우스로 끌어다 놓습니다:
   - 폴더 위치: `C:\Users\TEMP.DESKTOP-IQV4I67\.gemini\antigravity\scratch\mini-game-hub`
   - (`index.html`, `style.css`, `404.html`, `_headers`, `js/` 폴더)
5. **[Deploy site]** 버튼을 누르면 10초 만에 배포 완료!

---

## 💡 유용한 팁
- **보안 및 캐시 최적화**: 프로젝트에 미리 생성된 `_headers` 파일 덕분에 브라우저 캐싱과 보안 헤더가 Cloudflare에 의해 자동으로 적용됩니다.
- **오류 페이지**: 사용자가 잘못된 주소로 들어올 경우를 대비해 게이밍 테마의 `404.html`도 자동 탑재되어 있습니다.
- **커스텀 도메인**: 배포 완료 후 `Custom domains` 탭에서 보유하고 계신 도메인(예: `mygame.com`)을 무료로 연결할 수도 있습니다.
