# お天気＆服装・天体ダッシュボード（weather-outfit-app）

天気・服装・宇宙天気・天体情報を統合したWebアプリです。
既存の単一 `index.html`（React UMD + Babel + Tailwind CDN）から Vite + React の複数ファイル構成へ移行し、
NOAA SWPC 宇宙天気、NASA NeoWs / EPIC / Exoplanet Archive、APOD日本語訳、ダーク／ライトテーマを追加しました。
タブは従来どおり「天気／服装／天体／NASA APOD」の4つです。

公開URL（現行）: https://weather-outfit-app-snowy.vercel.app/

## 機能

- **天気**: GPS現在地、都市選択（東京・大阪・札幌・福岡・那覇）、現在の天気、1時間ごとの予報（直近24時間）、
  7日間予報、気温推移グラフ、UV指数、AQI（欧州基準）、花粉、日の出・日の入り、天気連動背景、キャッシュ、手動更新。
  観測・予報地点、データ取得時刻、最新／キャッシュの区別を表示します。取得失敗時にデモデータは出しません。
  降水確率は「直近の時間別」と「1日の最大」を区別し、服装・傘判断には直近の値を使います。
- **服装**: メンズ／レディース／ユニセックス × 気温帯6段階。説明と実写写真の両方が性別×気温帯で切り替わります。
  写真は各組み合わせ3枚（合計54枚、全身が写った実写。出典は Pexels の無料利用可写真を CDN 直リンクで表示）で、
  ローカル時刻の2時間スロット（0-2時=1枚目、2-4時=2枚目、4-6時=3枚目、6-8時=1枚目…）で切り替わります。
  ページを開いたままでも境界で自動切替します（`OUTFIT_PHOTOS[gender][level]` は写真URLの配列、
  選択ロジックは `src/utils/outfitPhoto.js`）。写真が表示できない場合は、同じ組み合わせの次の写真 →
  ユニセックスの同スロット写真 → ローカルSVGイラスト（`OUTFIT_ILLUSTRATIONS`）の順にフォールバックします。
  雨・雪・風・湿度・UV・AQI・花粉を反映します。性別で気温の判断基準は変えません。
- **宇宙天気（NASA APODタブ内）**: 太陽風速度・密度、惑星間磁場Bz、Kp指数、地磁気活動、オーロラ関係状況、観測時刻。
  KpとNOAA Gスケールは区別し、G表示は換算目安と明記します。取得不能時は数値を出しません。
- **天体**: 月齢・月相・輝度・次の新月／満月（日時つき）、惑星の高度・方位角・等級・可視判定
  （astronomy-engine で計算）、NASA Image Library 惑星写真（SVGフォールバック・再試行つき）、
  流星群（極大日・ZHR・放射点・好適時間・月明かりを含む観測条件）、今後の日食・月食（未来分のみ自動計算）、
  季節の惑星メモ・星座、観測適性スコア。
  - 地球接近小惑星（NeoWs、今後7日間・距離順、折りたたみ）
  - 地球の衛星画像（EPIC、最新＋過去日付指定・拡大表示、折りたたみ）
  - 系外惑星（Exoplanet Archive 確認済み惑星のみ、検索・並び替え・ページング、折りたたみ）
- **NASA APOD**: 画像／動画、タイトル、英語原文、日本語訳（サーバー側翻訳。DeepL／LibreTranslate未設定時はMyMemoryで補い、失敗時のみ原文のみ）、
  撮影者・著作権、撮影日、画像拡大表示、再取得。
  画像の日は「画像内の英語を日本語解説」ボタンで、写真に焼き込まれた英語ラベルをブラウザ内OCR
  （Tesseract.js、押したときだけ遅延読み込み）で読み取り、天文用語・既知天体辞書で日本語名の一覧を表示する。
  結果は日付ごとにlocalStorageへ保存。画像取得は直接→NASAドメイン限定プロキシ（`api/apod-image.js`）の順。
- **テーマ**: Dark Cinematic 基本＋ライトモード。ヘッダーで切替、CSS変数で全コンポーネントに適用、localStorageに保存。

## 使用API

| 用途 | API | キー |
|---|---|---|
| 天気 | Open-Meteo Forecast | 不要 |
| AQI・花粉 | Open-Meteo Air Quality | 不要 |
| 宇宙天気 | NOAA SWPC（summary / RTSW / Kp） | 不要 |
| 惑星写真 | NASA Image Library | 不要 |
| APOD | NASA Science wp-json `apod-basic` | 不要 |
| 小惑星 | NASA NeoWs（`api/neo.js` 経由） | `NASA_API_KEY` 必須 |
| 地球画像 | NASA EPIC | 不要 |
| 系外惑星 | NASA Exoplanet Archive TAP（`api/exoplanets.js` 経由） | 不要 |
| 翻訳 | DeepL → LibreTranslate → MyMemory（`api/translate-apod.js` 経由） | MyMemoryは不要。DeepL等は任意 |
| 画像内文字OCR | Tesseract.js（ブラウザ内実行、worker/言語データはCDNから遅延取得） | 不要 |

APIキーはフロントエンドに置かず、Vercel Functions（`api/`）と環境変数でのみ扱います。

## 環境変数（Vercelに設定）

`.env.example` を参照してください。

- `NASA_API_KEY` … NeoWs用。未設定の場合、小惑星カードに「未設定のため取得できません」と表示されます。
  キーは https://api.nasa.gov/ で無料取得できます。
- `DEEPL_API_KEY` … APOD日本語訳（DeepL）。任意で `DEEPL_API_URL`（既定は Free プラン用URL）。
- `LIBRETRANSLATE_URL` / `LIBRETRANSLATE_API_KEY` … DeepLの次に LibreTranslate を使う場合。
- `MYMEMORY_CONTACT_EMAIL` … MyMemory用の任意の連絡用メール。未設定でも動作し、コードやログには出しません。
- DeepL／LibreTranslateが未設定、または失敗した場合は、キー不要のMyMemoryへフォールバックします。MyMemoryも失敗した場合のみ英語原文を表示します。

## ローカル開発

```bash
npm install
npm run dev      # 開発サーバー（/api/* もローカルで動作します）
npm test         # node:test 単体テスト
npm run build    # 本番ビルド
npm run preview  # ビルド成果物の確認
```

ローカルで NeoWs / 翻訳を試す場合は、環境変数を設定してから起動してください（キーをファイルに書かないこと）。

```bash
NASA_API_KEY=xxxx npm run dev
```

## Vercelデプロイ

1. このリポジトリを GitHub に push する（または Vercel CLI でデプロイする）。
2. Vercel プロジェクトの Framework Preset は Vite（`vercel.json` に設定済み）。
   Build Command `npm run build`、Output Directory `dist`。
3. Vercel の Settings → Environment Variables に `NASA_API_KEY`（必須）と、
   翻訳品質を上げる場合は `DEEPL_API_KEY` 等を設定する（未設定でもMyMemoryで補います）。
4. デプロイ後、公開URLで以下を確認する:
   - 天気・GPS・都市選択・服装の性別切替
   - NASA APODタブの宇宙天気カードに数値が出ること（他タブには表示されないこと）
   - 天体タブの小惑星／EPIC／系外惑星カードが開いてデータが出ること
   - APODと日本語訳（provider表示がDeepL／LibreTranslate／MyMemoryのいずれかになること）
   - ダーク／ライト切替と再訪時の維持
   - スマホ／iPad／PC幅でのレイアウト

## 既知の制限・注意

- 服装写真は Pexels の CDN から直接表示するため、オフライン時や CDN 障害時はフォールバック連鎖により
  別の写真、最終的にはローカルSVGイラストが表示されます。写真を差し替える場合は
  `src/constants.js` の `OUTFIT_PHOTOS`（性別×気温帯×3枚のURL配列）を変更してください。
- 天気背景の一部（曇り・雷雨・流星群）は、既存の外部写真URLが404だったためローカルSVGに差し替えています。
- 花粉データは Open-Meteo の提供地域外（日本国内など）では欠損し「地域データなし」と表示されます。
- EPICの最新画像は数日遅れて公開される場合があります（撮影日時を画面に表示します）。
- 系外惑星のページングは TAP の制約（OFFSET不可）により、最大25ページまでです。
- 流星群の極大日・ZHRは一般的な目安で、年により変動します。
- MyMemoryは無料枠と外部サービスの可用性に依存するため、上限到達時は英語原文のみ表示されます。DeepL等の実キーでの動作は、キー設定後に確認してください。
