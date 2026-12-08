# 스토어 출시 체크리스트 (App Store · Google Play)

앱: **JOY Drop** · iOS 번들 ID `com.joydrop.waterstation` · Android 패키지 `com.purefect.waterstation` · Expo SDK 57 (bare: `ios/`, `android/` 커밋됨)

> 스토어 입력 문구·심사 메모·개인정보 설문 답은 **[STORE_LISTING.md](STORE_LISTING.md)** 에 정리돼 있음.

## 0. 코드에 이미 반영된 것

- iOS `ITSAppUsesNonExemptEncryption=false` — 매 빌드 수출 규정 질문 생략
- iOS ATS: `NSAllowsArbitraryLoads` 끔, 로컬 개발 서버용 `NSAllowsLocalNetworking`만 허용 (앱은 https만 사용)
- Android 릴리스 매니페스트에서 `SYSTEM_ALERT_WINDOW` 제거 (debug 매니페스트에는 유지)
- `eas.json`: `appVersionSource: remote` + production `autoIncrement` (빌드 번호 자동 증가), production·preview `channel: production`
- 설정 화면에 Account & Legal 섹션: 개인정보처리방침·지원 링크, **Delete Account**(삭제 요청 메일 작성 → 30일 내 처리 안내). App Info의 버전은 실제 앱 버전 표시
- 개인정보처리방침·지원 페이지는 aquashop에 이미 배포돼 있음: `https://watershop-platform.vercel.app/privacy`, `/support`
- **iPhone 전용** (`supportsTablet: false`, Xcode `TARGETED_DEVICE_FAMILY = 1`) — iPad 스크린샷·iPad 심사 불필요
- 앱 표시 이름 **JOY Drop** (app.json, iOS `CFBundleDisplayName`, Android `app_name`, 로그인 화면, 설정). 번들 ID와 Xcode 타깃 이름은 그대로. 영수증·매출 내보내기 PDF의 상호 "Purefect Water Station"은 그대로 둠

> `ios/`, `android/`가 커밋된 bare 프로젝트라 app.json 변경은 네이티브에 자동 반영되지 않음. 네이티브 설정은 `Info.plist` / `AndroidManifest.xml` / `build.gradle` / `project.pbxproj`를 직접 고칠 것.

## 1. 결정 사항

| 항목 | 결정 |
|---|---|
| 판매자 명의 | **개인** — 스토어 판매자 이름에 본인 실명이 표시됨 |
| iOS 배포 방식 | **Unlisted** (아래 절차) |
| iPad | **iPhone 전용** |
| 스토어 표시 이름 | **JOY Drop** (App Store 이름은 고유해야 함 — 이미 쓰이고 있으면 `JOY Drop Water Station` 등으로) |
| 업데이트 경로 분리 | **스토어 출시 때** — 6번 참고 |

### iOS Unlisted 절차

1. App Store Connect에서 앱 생성 → 빌드 업로드 → 일반 앱과 똑같이 **심사 제출**
2. Apple의 Unlisted 앱 배포 신청 양식 제출 (Apple Developer 사이트의 "Unlisted App Distribution" 요청)
3. 승인되면 App Store 검색·차트에 노출되지 않고, **링크를 받은 사람만 설치** 가능. 링크는 매장 점주·직원에게 전달
4. 심사 메모에 "필리핀 정수 매장(water refilling station) 점주·직원용 주문/매출 관리 앱, 매장이 발급한 계정으로만 사용"이라고 설명하고 데모 계정 기재

## 2. 계정 (개인 명의)

- [x] Apple Developer Program 가입 (연 $99, 개인) — Team ID `4UQJ427Q27`
- [x] App Store Connect에서 앱 생성 — "JOY Drop Water station", Apple ID `6844414338`, SKU `joydrop-waterstation` (이름 JOY Drop, 번들 ID `com.joydrop.waterstation` — `com.purefect.waterstation`은 다른 Apple 팀에 등록돼 있어 사용 불가)
- [ ] Google Play Console 가입 ($25, 1회, 개인 — 신분증 인증)
  - 개인 계정은 프로덕션 출시 전 **비공개 테스트: 테스터 12명 이상이 14일 연속 참여** 필수 → 매장 점주·직원·지인으로 테스터 12명을 미리 확보
- [x] `eas.json` `submit.production.ios`에 ASC App ID·Team ID 입력 (Apple 로그인 이메일은 `eas submit` 때 직접 입력)
- [ ] Google Play 서비스 계정 JSON 발급 → `google-play-service-account.json` (커밋 금지)

## 3. 심사용 준비물

- [x] **개인정보처리방침 URL**: `https://watershop-platform.vercel.app/privacy` (양쪽 스토어에 입력)
- [ ] **심사용 데모 계정** `appreview@joydrop.ph` — 심사 전용 매장 "JOY Drop Demo Store"(`00000000-0000-0000-0000-0000000000a1`)의 `store_owner`. 실제 매장 데이터가 보이지 않게 기존 `…0001` 매장은 쓰지 않음
  1. ✅ Supabase › Authentication › Users › Add user (Auto Confirm 체크) — 2026-12-08 생성
  2. ✅ SQL Editor에서 매장·`system_settings`·데모 고객 생성 후 `public.users`를 `store_owner` + 위 매장으로 연결
  3. 앱에서 데모 주문 몇 건 입력 (대시보드·스크린샷용) — 용량 목록은 2026-12-08 실제 매장에서 복사함
  4. 심사 후 비밀번호 변경 또는 계정 정지
- [x] **계정 삭제** — 설정 › Delete Account (요청 방식). 심사에서 "앱 안에서 즉시 삭제"를 요구하면 aquashop에 삭제 API를 추가해 자동 처리로 바꿀 것
- [ ] 삭제 요청 메일(`etline226@gmail.com`)이 오면 30일 안에 Supabase Authentication › Users에서 삭제
- [ ] Google Play: 데이터 보안(Data safety) 설문, 콘텐츠 등급 설문, 타깃 연령, 앱 액세스(데모 계정 기재) — 답은 STORE_LISTING.md B장

## 4. 스토어 등록 자료

- [x] 앱 아이콘: iOS 1024×1024 (알파 없음), Play 512×512 → `store-assets/play-icon-512.png`
- [ ] 스크린샷: iPhone 6.9" (1320×2868) 3장 이상, Android 폰 2장 이상 — 데모 계정으로 촬영 (실제 고객 이름·전화번호가 나오지 않게)
- [ ] Play 그래픽 이미지 1024×500
- [x] 짧은/긴 설명, 키워드, 지원 URL, 카테고리(비즈니스) → STORE_LISTING.md

## 5. 빌드 & 제출

```bash
eas build --platform ios --profile production
eas build --platform android --profile production
eas submit --platform ios --profile production
eas submit --platform android --profile production
```

- [x] iOS 빌드 1.0.0 (1) 업로드·TestFlight 확인 → 2026-12-08 **심사 제출** (판매 국가: 필리핀만, 무료, 수동 출시). 승인되면 출시 전에 Unlisted 신청
- [x] 2026-12-09 심사 승인 (Ready for Distribution) → 같은 날 Unlisted 배포 신청 제출 (필리핀, Business / POS). **Unlisted 승인 메일이 오기 전에는 "이 버전 출시" 누르지 말 것**
- [ ] Unlisted 승인 → App Store Connect에서 출시 → 링크 `https://apps.apple.com/app/joy-drop-water-station/id6844414338` 를 매장에 전달
- Android 첫 업로드는 Play Console에서 직접(AAB 업로드) 해야 서비스 계정 제출이 가능한 경우가 있음
- `submit.production.android.track`은 현재 `internal` — 비공개 테스트(14일) → 프로덕션 순으로 승격

## 6. 스토어 빌드 직전에 할 것 (업데이트 경로 분리)

- [x] SDK 57 패치 업데이트 12개 (`npx expo install --fix`)
- [x] `runtimeVersion`을 `1.1.0`으로 (app.json, `ios/.../Supporting/Expo.plist`, `android/.../strings.xml`의 `expo_runtime_version`)
- 이후 `npm run ota`는 스토어 앱(1.1.0)에만 전달되고, 지금의 Ad Hoc 설치본(1.0.0)은 더 이상 업데이트를 받지 않음 → 매장에 스토어 앱으로 갈아타도록 안내
