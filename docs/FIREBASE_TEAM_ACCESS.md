# Firebase 팀 계정 접근 변경안

운영 규칙은 아직 배포하지 않는다. 검토가 끝나면 Firebase Console에서 아래 두 파일의 내용으로 각각 교체한다.

- Firestore Database → Rules: `firestore.rules`
- Storage → Rules: `storage.rules`

두 규칙은 이메일이 검증된 다음 Google 계정만 허용한다.

- `rladbstjrladbstj@naver.com`
- `joowon010905@gmail.com`

Firestore 규칙은 `settings/current`, `visits`, `delivery_events`, `visit_schedules`, `live/current`, `sessions`와 하위 메시지·명령을 모두 같은 허용 목록으로 제한한다. 일정과 직접 응대 명령의 기존 필드 검증은 유지한다.

Storage 규칙은 버킷의 모든 파일에 대해 두 계정의 읽기만 허용하고 클라이언트 쓰기는 계속 차단한다. Pi가 Firebase Admin SDK 또는 서비스 계정으로 업로드하는 작업은 Security Rules를 우회하므로 이 변경의 영향을 받지 않는다. 다만 Pi 구현과 자격 증명은 이 PWA 저장소에 없어 실제 연결 방식 자체는 여기서 확인할 수 없다.

## 기존 다운로드 토큰 URL

Firebase의 `getDownloadURL()` 주소에는 장기 다운로드 토큰이 들어간다. 이 주소를 아는 사용자는 Storage Security Rules와 별개로 파일을 내려받을 수 있으므로 규칙만 바꿔서는 기존 주소가 폐기되지 않는다.

웹은 이제 저장된 Firebase 다운로드 URL에서 버킷과 객체 경로만 추출하고, 로그인한 Firebase 사용자의 인증으로 Blob을 읽는다. 새 데이터에는 토큰 URL 대신 `gs://버킷/객체경로` 또는 객체 경로를 저장하는 편이 안전하다.

운영 전환 때 기존 객체의 `firebaseStorageDownloadTokens` 메타데이터를 제거하거나 교체해 이미 발급된 토큰도 폐기해야 한다. 이 작업은 기존 공개 링크를 즉시 끊으므로 파일 목록을 백업하고 검토한 뒤 별도 관리 작업으로 실행한다.

브라우저의 인증 Blob 요청에는 배포 PWA의 정확한 Origin을 허용하는 버킷 CORS 설정도 필요하다. 배포 주소가 확정되면 와일드카드 대신 해당 HTTPS Origin과 로컬 개발 Origin만 `GET`에 허용한다.
