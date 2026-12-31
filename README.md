# novel-tr

중국어와 영어 웹소설을 OpenRouter로 번역해 읽기 화면으로 보여 주는 유저스크립트예요. Firefox와 Violentmonkey에서 써요.

- 설치: [novel-tr.user.js](https://raw.githubusercontent.com/00hailey00/novel-tr/main/novel-tr.user.js)
- 설정: [settings.html](https://00hailey00.github.io/novel-tr/settings.html)
  - OpenRouter API 키, 요청 주소, 모델은 이 페이지에서만 넣어요. 모델은 직접 적거나 저장해 둔 목록에서 골라요.
  - 키는 Violentmonkey 저장소에만 남고, 소설 사이트나 GitHub로 가지 않아요. 설정 화면에도 다시 보여 주지 않아요.
  - 모든 번역 요청에 provider zdr true, data_collection deny를 넣어요. 맞는 업체가 없으면 조건을 풀지 않고 멈춰요. Batch API는 쓰지 않아요.
  - 추론은 끄고(effort none), 끌 수 없는 모델이면 minimal, low 순으로 가장 낮게 써요.
  - 오류 메시지와 콘솔에는 상태 코드와 짧은 사유만 남기고 원문과 번역문은 남기지 않아요.

## 폴더

| 위치 | 내용 |
|---|---|
| `novel-tr.user.js` | 설치되는 파일. `tools/build.py`가 만들어요. 직접 고치지 마세요 |
| `src/` | 소스 조각. 파일 이름 순서대로 이어 붙이면 하나의 함수가 돼요 |
| `tests/` | 진짜 브라우저에서 가짜 소설 사이트로 돌리는 시험 |
| `tools/` | 빌드와 문법 검사 |
| `settings.html` | 설정 페이지 자리. 실제 화면은 유저스크립트가 그려요 |

### src 조각

`00-start.js`가 함수를 열고 `99-end.js`가 닫아요. 조각 사이에서는 변수를 그대로 같이 써요.

조각의 순서가 곧 실행 순서예요. 맨 위에서 만드는 `var` 값은 그 조각이 실행된 뒤에야 쓸 수 있어요. 그래서 설정 페이지는 앞쪽 값이 다 준비된 `60-boot.js`에서 그려요.

| 파일 | 하는 일 |
|---|---|
| 00-start | 저장소(GM), 요청, 실행 모드 정하기 |
| 10-page | 원본 페이지에서 본문, 제목, 이전 화와 다음 화 링크 찾기 |
| 20-auth, 22-openrouter | 설정 읽기, OpenRouter 요청(데이터 정책, 추론 끔, 짧은 재시도) |
| 21-prompt | 용어집 세트, 인물 이름표, 번역 지시문 |
| 30~32 | 번역 저장소(압축 저장, 목록) |
| 40-translate | 나눠 번역하기, 막힘이나 거절 처리, 경고문 걷어내기 |
| 50-work, 51-prefs | 작품 구분, 보기 설정 |
| 60~64 | 읽기 화면 띄우기, 아이콘, 스타일, 뒤로 가기 |
| 70~72 | 아래에서 올라오는 창(보기 설정, 링크 고르기, 문단 메뉴, 원문 보기, 용어집) |
| 80-chapters | 화 불러오기와 표시, 다음 화 이어 붙이기 |
| 81~85 | 서재, TXT 저장, 목차, 검색, 인용 카드 |
| 86, 90, 91 | 스크롤, 버튼 동작, 탭과 길게 누르기 |
| 92-launcher | 원본 페이지의 떠 있는 번역 버튼 |
| 93-settings | 설정 페이지 화면 |

## 고치고 올리기

```sh
# 1. src/에서 고치기
python3 tools/build.py 2.3.1   # 버전을 올려 novel-tr.user.js 만들기
tools/lint.sh                  # 문법 검사 (eslint@8 필요)
tests/run.sh                   # 시험 전부 (tests/out/run에 결과)
tests/run.sh out/a t_an t_md    # 이름에 든 것만
```

시험에는 node, playwright(chromium), python3가 필요해요. 번역 요청은 가짜 응답으로 막혀 있어서 키 없이 돌아가요.

## 한자 독음 자료
번역에 끝까지 남은 한자를 한글 독음으로 바꿀 때 쓰는 표(src/23-hanja.js)는 npm hanja 패키지(MIT, 원 자료 suminb/hanja)의 hanjaeum.json에서 tools/gen_hanja.js로 만들었어요.
