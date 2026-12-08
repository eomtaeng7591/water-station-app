# 스토어 등록 입력값 (복사·붙여넣기용)

App Store Connect와 Google Play Console에 그대로 붙여넣을 문구와 설문 답입니다. 앱 코드를 기준으로 작성했습니다(2026-12-08).
**비밀번호는 이 파일에 적지 말고** 스토어 입력란에만 직접 넣으세요.

---

## A. App Store Connect

### 앱 정보
| 항목 | 값 |
|---|---|
| 이름 (30자) | `JOY Drop` — 이미 쓰이고 있으면 `JOY Drop Water Station` |
| 부제 (30자) | `Water refill station manager` (28자) |
| 번들 ID | `com.joydrop.waterstation` (Android 패키지는 `com.purefect.waterstation`) |
| SKU | `joydrop-ios` (아무 고유값) |
| 기본 언어 | English (U.S.) |
| 1차 카테고리 | Business |
| 2차 카테고리 | Productivity |
| 가격 | 무료 |
| 저작권 | `2026 <본인 실명>` |
| 지원 URL | `https://watershop-platform.vercel.app/support` |
| 개인정보처리방침 URL | `https://watershop-platform.vercel.app/privacy` |
| 배포 | Unlisted 신청 (STORE_RELEASE.md 1장) |

### 홍보 문구 (170자)
```
Run your water refilling station from your phone: take walk-in and delivery orders, track credit and containers, and see today's sales at a glance.
```

### 설명
```
JOY Drop is an order and sales manager for water refilling stations. It is for store owners and staff, and it works with an account issued by your store.

ORDERS
• Record walk-in and delivery orders in a few taps
• Per-container pricing (for example 5L, 10L, slim gallon) for walk-in and delivery
• Cash, GCash, Maya or credit payment
• Pending delivery list with one-tap or bulk "Complete All"
• Share or print a receipt as PDF

CREDIT AND CONTAINERS
• See who owes money and how much, and record repayments
• Track borrowed, purchased and returned containers per customer
• Container inventory per size

SALES DASHBOARD
• Today's sales by walk-in, delivery and payment method
• Outstanding credit at a glance
• Daily trend, monthly table and yearly chart
• Daily and monthly targets
• Export daily or monthly reports as PDF or CSV, with credit shown separately from money received

STORE TOOLS
• Customer list with search and order history
• Rider management for deliveries
• Staff accounts for your store
• Keeps working when the connection drops and syncs when you are back online

An account from your water station is required to sign in.
```

### 키워드 (100자, 쉼표 구분·공백 없이)
```
water,refilling,station,POS,orders,delivery,credit,gallon,sales,inventory,GCash,Maya,store,receipt
```

### 이번 버전의 새로운 기능
```
First release.
```

### 연령 등급
모든 항목 **없음(None)** → 4+. "무제한 웹 접근" 아니요, "도박" 아니요, "사용자 생성 콘텐츠" 아니요(매장 내부 데이터만 다룸).

### 앱 심사 정보 (App Review Information)
- 로그인 필요: **예**
- 사용자 이름: `appreview@joydrop.ph`
- 비밀번호: (대시보드에서 만든 값 — 여기 적지 말 것)
- 연락처: 본인 이름·전화·이메일
- 메모:
```
JOY Drop is an internal tool for water refilling stations in the Philippines (store owners and staff). Accounts are issued by the store, so there is no public sign-up.

The demo account above is the owner of "JOY Drop Demo Store", a store created only for review, with sample customers and orders.

Suggested flow:
1. Sign in with the demo account.
2. Orders tab: choose Walk-in or Delivery, pick a container size, set the quantity, and tap a payment method to save an order.
3. Dashboard tab: today's sales, outstanding credit, and Export (PDF/CSV).
4. Customers tab: customer list and "Credit Owed".
5. Settings tab > Account & Legal: Privacy Policy, Support, and Delete Account (sends a deletion request; we delete the account within 30 days).

The app does not use payments, ads, tracking or location. Notifications are local only (delivery received/completed).
```

### 앱 개인정보 보호 (App Privacy) 설문
- 데이터 수집 여부: **예**
- 추적(Tracking): **아니요** — 모든 항목에서 "추적에 사용" 체크 해제
- 아래 항목 모두: 용도 **앱 기능(App Functionality)**, **사용자와 연결됨(Linked to user)**

| 데이터 유형 | 무엇 |
|---|---|
| 연락처 정보 › 이름 | 직원 이름, 매장이 입력한 고객 이름 |
| 연락처 정보 › 이메일 주소 | 로그인 계정 |
| 연락처 정보 › 전화번호 | 매장이 입력한 고객 전화번호 |
| 연락처 정보 › 물리적 주소 | 배달 고객 주소 |
| 구입 항목 › 구입 내역 | 주문·외상 기록 |

수집하지 **않음**: 위치, 연락처(주소록), 사진, 건강, 금융 정보(카드·계좌), 식별자(광고 ID·기기 ID), 사용 데이터, 진단, 검색 기록.

---

## B. Google Play Console

### 기본 정보
| 항목 | 값 |
|---|---|
| 앱 이름 (30자) | `JOY Drop` |
| 기본 언어 | English (United States) |
| 앱 또는 게임 | 앱 |
| 무료/유료 | 무료 |
| 카테고리 | Business |
| 연락처 이메일 | 지원용 이메일 |
| 웹사이트 | `https://watershop-platform.vercel.app/support` |
| 개인정보처리방침 | `https://watershop-platform.vercel.app/privacy` |

### 간단한 설명 (80자)
```
Orders, credit, containers and daily sales for water refilling stations.
```

### 자세한 설명
위 App Store **설명**을 그대로 사용.

### 앱 콘텐츠 설문
- **광고**: 광고 없음
- **앱 액세스**: "일부 기능이 제한됨" → 안내에 `appreview@joydrop.ph` / 비밀번호 / 위 심사 메모 1~5단계
- **콘텐츠 등급(IARC)**: 카테고리 "유틸리티, 생산성, 커뮤니케이션 또는 기타" → 폭력·성적 콘텐츠·욕설·도박·약물 모두 아니요, 사용자 간 상호작용 아니요, 위치 공유 아니요, 디지털 상품 구매 아니요 → Everyone 예상
- **타깃층**: 18세 이상 (사업자용)
- **뉴스 앱**: 아니요
- **정부 앱**: 아니요
- **금융 기능**: 해당 없음 (결제 처리 안 함 — 외상은 매장 장부 기록일 뿐)
- **건강 앱**: 아니요

### 데이터 보안 (Data safety)
- 데이터 수집·공유: 수집 **예**, 제3자 공유 **아니요**
- 전송 중 암호화: **예** (HTTPS)
- 삭제 요청 방법 제공: **예** — 앱 설정 › Delete Account, 웹 `https://watershop-platform.vercel.app/support`
- 수집 항목 (모두 "필수", 용도 "앱 기능", 처리 방식 "수집"):

| 카테고리 | 항목 |
|---|---|
| 개인 정보 | 이름, 이메일 주소, 주소, 전화번호 |
| 금융 정보 | 구매 기록 (주문·외상 기록) |

### 스토어 그래픽
- 앱 아이콘 512×512 (`assets/icon.png` 축소)
- 그래픽 이미지 1024×500
- 휴대전화 스크린샷 2장 이상 (데모 계정 화면)
