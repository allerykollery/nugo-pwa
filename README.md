# NUGO

AI가 방문 목적을 먼저 확인하고 사용자 상태에 맞춰 응대하는 현관 방문 관리 PWA 프로토타입입니다. Expo, React Native Web, Expo Router, TypeScript로 구성했습니다.

## 저장소 · 다운로드 · 앞으로의 저장 방법

현재 코드는 Cursor Origin 저장소에 올라가 있습니다.

- Origin: [allerykollery/nugo-pwa](https://origin.cursor.com/allerykollery/nugo-pwa)
- 기본 브랜치: `main`
- 전체 소스 ZIP: Cursor 채팅/에이전트 화면의 아티팩트 `nugo-pwa-source.zip`

### 내 컴퓨터에서 받아 두기 (Origin)

```bash
origin auth login
origin repo clone allerykollery/nugo-pwa
cd nugo-pwa
npm install
```

HTTPS만 쓰는 경우:

```bash
git clone https://origin.cursor.com/allerykollery/nugo-pwa.git
cd nugo-pwa
```

### 앞으로 작업할 때마다 저장하기

```bash
git pull origin main
# ... 코드 수정 ...
git add -A
git commit -m "변경 요약"
git push origin main
```

Cloud Agent로 이어서 작업할 때도 같은 `main`에 commit/push 하면, 로컬에서는 `git pull`만 하면 최신을 받을 수 있습니다.

### GitHub에 올리기

이 Cloud Agent VM에서는 GitHub **생성/푸시 토큰이 없어** 여기서 바로 `github.com` 저장소를 만들 수 없습니다. 아래처럼 한 번만 연결하면 됩니다.

1. GitHub에서 빈 저장소 생성: https://github.com/new  
   - 이름 예: `nugo-pwa`  
   - **README / .gitignore / license는 추가하지 않기** (빈 저장소)
2. 로컬에서 Origin 클론본을 GitHub로 푸시:

```bash
cd nugo-pwa
git remote add github https://github.com/allerykollery/nugo-pwa.git
git push -u github main
```

ZIP만 쓰는 경우:

```bash
unzip nugo-pwa-source.zip
cd nugo-pwa
git init
git branch -M main
git remote add origin https://github.com/allerykollery/nugo-pwa.git
git add -A
git commit -m "Initial commit: NUGO PWA"
git push -u origin main
```

이후부터는 GitHub를 기준으로 쓰려면:

```bash
git pull origin main   # 또는 github remote 이름에 맞게
git push origin main
```

GitHub 빈 저장소를 만든 뒤 이 채팅에 `https://github.com/allerykollery/nugo-pwa`처럼 URL만 알려 주면, 연결 절차를 이어서 점검해 줄 수 있습니다.

## 현재 구현 범위

- 홈, 방문 기록, 방문 상세, 설정, 개발자 테스트 화면
- 집에 있음/외출 중 mock 상태
- 등기 방문 mock 이벤트와 두 가지 응대 분기
- Firebase/Firestore repository 경계
- FCM Web Push 토큰 발급 구조와 Push service worker
- 설치 가능한 Web App Manifest

Firebase 환경변수가 없으면 앱은 자동으로 mock repository를 사용합니다.

## 실행

```bash
npm install
npm run web -- --port 41739
```

정적 웹 빌드와 타입 검사는 다음과 같습니다.

```bash
npm run typecheck
npm run build:web
```

## 폴더 구조

```text
src/
├── app/                     # Expo Router 화면
│   ├── index.tsx            # 홈
│   ├── visits.tsx           # 방문 기록
│   ├── visit/[id].tsx       # 방문 상세
│   ├── settings.tsx         # 설정/FCM 권한
│   └── developer.tsx        # mock 이벤트 테스트
├── components/              # 공용 UI
├── constants/               # 디자인 토큰
├── data/                    # 프로토타입 mock 데이터
├── lib/                     # 표시용 순수 함수
├── services/
│   ├── firebase.ts          # Firebase 초기화
│   ├── visits.ts            # Visit repository
│   ├── users.ts             # User repository
│   ├── notifications.ts     # FCM Web Push 토큰
│   └── visitorDevice.ts     # Raspberry Pi gateway 경계
├── state/                   # 프로토타입 앱 상태
└── types/                   # User/Visit/device 계약
public/
├── manifest.webmanifest
└── firebase-messaging-sw.js
```

`visitorDevice.ts`의 `VisitorDeviceGateway` 구현만 mock에서 backend HTTP/WebSocket 구현으로 교체하면 화면과 도메인 타입은 유지됩니다. Raspberry Pi는 Firebase에 직접 쓰기보다 인증된 backend endpoint로 이벤트를 전송하는 구성을 권장합니다.

## 단계별 구현 순서

1. **기본 UI와 계약 (현재 단계)** — 화면, 내비게이션, mock 상태, 서비스 인터페이스
2. **Firestore 연결** — 보안 규칙, 실시간 구독, 사용자/방문 repository 전환
3. **FCM Web Push** — HTTPS 배포, VAPID 설정, 토큰 저장, iOS 설치형 PWA 검증
4. **신뢰 서버** — Firebase Admin SDK로 조건부 Push 발송, AI/STT secret 관리
5. **장치 연동** — Raspberry Pi 이벤트 endpoint, 장치 인증, 재시도/중복 방지
6. **시나리오 검증** — 이름 정규화, 상태 전이, 오류/오프라인/재전송 테스트

## Firebase와 비밀정보

`.env.example`을 `.env.local`로 복사해 Firebase Web SDK 공개 설정과 VAPID 공개 키를 입력합니다. Firebase Admin private key, FCM 서버 자격증명, CLOVA secret은 프론트엔드나 `EXPO_PUBLIC_*` 변수에 넣으면 안 됩니다. 실제 알림 발송과 AI/STT 호출은 Cloud Functions 또는 별도 backend에서 수행해야 합니다.

## iPhone Web Push 제약

iOS 16.4 이상에서 Safari의 **홈 화면에 추가**로 설치한 PWA가 사용자 클릭에 의해 권한을 요청해야 Web Push를 받을 수 있습니다. 일반 Safari 탭에서의 동작과 동일하지 않으므로 HTTPS 배포 환경에서 실기기 검증이 필요합니다.
# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **app-example** directory and create a blank **app** directory where you can start developing.

### Other setup steps

- To set up ESLint for linting, run `npx expo lint`, or follow our guide on ["Using ESLint and Prettier"](https://docs.expo.dev/guides/using-eslint/)
- If you'd like to set up unit testing, follow our guide on ["Unit Testing with Jest"](https://docs.expo.dev/develop/unit-testing/)
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
