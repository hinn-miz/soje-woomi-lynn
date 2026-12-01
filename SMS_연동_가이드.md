# 여수 소제 중흥S-클래스 우미린 — 문자(SMS/LMS) 자동 발송 세팅 가이드

이 압축 파일에는 홈페이지(`index.html`)와 문자 자동 발송용 서버리스 함수(`netlify/functions/send-sms.js`)가 모두 포함되어 있습니다.
별도 `npm install` 없이 GitHub에 올리고 Netlify에 연결한 뒤, **환경변수만 입력하면 즉시 작동**합니다.

## 1단계: 문자 발송 서비스 가입 (알리고 또는 솔라피 중 택 1)
1. **알리고(aligo.in)** 또는 **솔라피(solapi.com)** 회원가입 후 문자 충전
2. 발신번호 사전 등록 (고객에게 문자를 보낼 발신번호, 예: `16666093` 또는 본인 휴대폰 번호)
3. API 키 발급

## 2단계: Netlify 환경변수 입력
Netlify 대시보드 → **Site configuration → Environment variables**에서 아래 값을 추가한 뒤 **Trigger deploy**를 누르세요.

### A. 알리고(Aligo) 사용 시
- `SMS_PROVIDER` = `aligo`
- `ALIGO_API_KEY` = `(알리고에서 발급받은 API Key)`
- `ALIGO_USER_ID` = `(알리고 로그인 아이디)`
- `SMS_SENDER` = `(사전 등록한 발신번호, 숫자만 예: 16666093)`
- `ADMIN_PHONE` = `(DB를 문자로 받을 대표님 휴대폰 번호, 예: 01012345678)`

### B. 솔라피(Solapi) 사용 시
- `SMS_PROVIDER` = `solapi`
- `SOLAPI_API_KEY` = `(솔라피 API Key)`
- `SOLAPI_API_SECRET` = `(솔라피 API Secret)`
- `SMS_SENDER` = `(사전 등록한 발신번호, 숫자만)`
- `ADMIN_PHONE` = `(DB를 문자로 받을 대표님 휴대폰 번호, 예: 01012345678)`

## 3단계: 테스트
- 실제 발송 전에 알리고 테스트만 해보고 싶다면 `SMS_TESTMODE` = `Y`를 추가하고, 실운영 시 삭제하세요.
- 문자 API와 별개로 Netlify 기본 **Forms 탭**에도 모든 DB가 자동 백업됩니다.
