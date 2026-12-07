# 스토어 출시 체크리스트 (App Store · Google Play)

앱: Purefect Water Station · 번들/패키지 ID `com.purefect.waterstation` · Expo SDK 57 (bare: `ios/`, `android/` 커밋됨)

## 0. 코드에 이미 반영된 것 (`chore/store-release-prep`)

- iOS `ITSAppUsesNonExemptEncryption=false` — 매 빌드 수출 규정 질문 생략
- iOS ATS: `NSAllowsArbitraryLoads` 끔, 로컬 개발 서버용 `NSAllowsLocalNetworking`만 허용 (앱은 https만 사용)
- Android 릴리스 매니페스트에서 `SYSTEM_ALERT_WINDOW` 제거 (debug 매니페스트에는 유지)
- `eas.json`: `appVersionSource: remote` + production `autoIncrement` (빌드 번호 자동 증가), production `channel: production` (`npm run ota` 업데이트가 스토어 빌드에도 전달)

> `ios/`, `android/`가 커밋된 bare 프로젝트라 app.json 변경은 네이티브에 자동 반영되지 않음. 네이티브 설정은 `Info.plist` / `AndroidManifest.xml` / `build.gradle`을 직접 고칠 것.

- 설정 화면에 Account & Legal 섹션: 개인정보처리방침·지원 링크, **Delete Account**(삭제 요청 메일 작성 → 30일 내 처리 안내). App Info의 버전은 실제 앱 버전 표시, 더 이상 쓰지 않는 "Database: MariaDB" 행 제거
- 개인정보처리방침·지원 페이지는 aquashop에 이미 배포돼 있음: `https://watershop-platform.vercel.app/privacy`, `/support`

## 1. 먼저 정해야 할 것

| 항목 | 선택지 | 비고 |
|---|---|---|
| 판매자 명의 | 개인 / 법인 | 스토어에 판매자 이름으로 노출. 법인은 D-U-N-S 번호 필요 |
| iOS 배포 방식 | **Unlisted (결정됨)** | 아래 "iOS Unlisted 절차" 참고 |
| iPad 지원 | 유지 / 아이폰 전용 | 현재 `supportsTablet: true` → iPad 스크린샷도 필요하고 iPad 화면도 심사됨 |

### iOS Unlisted 절차

1. App Store Connect에서 앱 생성 → 빌드 업로드 → 일반 앱과 똑같이 **심사 제출**
2. Apple의 Unlisted 앱 배포 신청 양식 제출 (App Store Connect 앱 정보 / Apple Developer 사이트의 "Unlisted App Distribution" 요청)
3. 승인되면 App Store 검색·차트에 노출되지 않고, **링크를 받은 사람만 설치** 가능. 링크는 매장 점주·직원에게 전달
4. 심사 메모에 "필리핀 정수 매장(water refilling station) 점주·직원용 주문/매출 관리 앱, 매장이 발급한 계정으로만 사용"이라고 설명하고 데모 계정 기재
| 스토어 표시 이름 | Purefect Water Station / JOY Drop 등 | 앱 내부 로고(JOY Drop)와 이름이 달라 심사·사용자 혼란 가능 |

## 2. 계정

- [ ] Apple Developer Program 가입 (연 $99) — 출시할 명의로
- [ ] App Store Connect에서 앱 생성 (번들 ID `com.purefect.waterstation`)
- [ ] Google Play Console 가입 ($25, 1회)
  - 2023-11 이후 만든 **개인** 계정은 프로덕션 출시 전 **비공개 테스트(테스터 12명 이상, 14일 이상)** 필수. 법인 계정은 면제
- [ ] `eas.json` `submit.production.ios`의 `YOUR_*` 값을 실제 Apple ID / ASC App ID / Team ID로 교체
- [ ] Google Play 서비스 계정 JSON 발급 → `google-play-service-account.json` (커밋 금지)

## 3. 심사용 준비물

- [x] **개인정보처리방침 URL**: `https://watershop-platform.vercel.app/privacy` (양쪽 스토어에 입력)
- [ ] **심사용 데모 계정** — 데모 매장(`00000000-0000-0000-0000-000000000001`)에 연결된 전용 계정. 실제 매장 데이터가 보이지 않게
- [x] **계정 삭제** — 설정 › Delete Account (요청 방식). 심사에서 "앱 안에서 즉시 삭제"를 요구하면 aquashop에 삭제 API를 추가해 자동 처리로 바꿀 것
- [ ] 삭제 요청 메일(`etline226@gmail.com`)이 오면 30일 안에 Supabase Authentication › Users에서 삭제
- [ ] Google Play: 데이터 보안(Data safety) 설문, 콘텐츠 등급 설문, 타깃 연령, 앱 액세스(데모 계정 기재)

## 4. 스토어 등록 자료

- [ ] 앱 아이콘: iOS 1024×1024 (알파 없음 ✅ 현재 충족), Play 512×512
- [ ] 스크린샷: iPhone 6.9" (1320×2868) 필수, iPad 13"(iPad 지원 시), Android 폰 2장 이상
- [ ] Play 그래픽 이미지 1024×500
- [ ] 짧은/긴 설명, 키워드, 지원 URL, 카테고리(비즈니스)

## 5. 빌드 & 제출

```bash
eas build --platform ios --profile production
eas build --platform android --profile production
eas submit --platform ios --profile production
eas submit --platform android --profile production
```

- Android 첫 업로드는 Play Console에서 직접(AAB 업로드) 해야 서비스 계정 제출이 가능한 경우가 있음
- `submit.production.android.track`은 현재 `internal` — 비공개 테스트 → 프로덕션 순으로 승격

## 6. 출시 전 권장

- [ ] SDK 57 패치 업데이트 12개 (`npx expo install --check`) — 네이티브가 바뀌므로 스토어 빌드 전에 적용하고 테스트
- [ ] 스토어 빌드부터 `runtimeVersion`을 올려(예: `1.1.0`) 기존 Ad Hoc 설치본과 OTA 업데이트 경로 분리
