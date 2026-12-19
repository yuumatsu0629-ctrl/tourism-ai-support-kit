# Tourism AI Support Kit v0.3

**ホテルのスタッフの負担を軽減する、多言語ゲストサポートパッケージ**
（日本語 / 한국어 / Português do Brasil）

小規模ホテル・ゲストハウス・ポウザーダ向け。宿泊客がスマホで「チェックインは何時？」「Wi-Fiは？」などを自分の言語で質問すると、
ホテルが登録したFAQから答えを表示します。登録にない質問は推測せず、スタッフへの連絡を案内します。

## 重要な前提
- **生成AIではありません。** OpenAI等のAPIは使っていません。登録済みFAQを検索して表示するだけです（決まった入力には必ず同じ答え）。
- 有料API・有料サーバー・外部サービス不使用（初期費用・月額費用 R$0 を維持）。サーバー側の処理なし、個人情報は保存しません。
- スタッフへの連絡は **自動送信しません**。ゲストが内容を確認し、自分でボタンを押したときだけ WhatsApp／メール／電話アプリが開きます。
- 予約の変更・キャンセル・返金は扱いません（スタッフ案内に回します）。

## 中身
| 場所 | 内容 |
|---|---|
| `index.html` | ゲスト用画面（`?hotel=<ID>&lang=ja|ko|pt-BR`、`?demo=1` で営業デモ） |
| `qr.html` | スタッフ用QRコード作成ページ（客室掲示用） |
| `data/hotels/<ID>/hotel.json` | **ホテル設定**（時刻・料金・連絡先など事実情報） |
| `data/hotels/<ID>/faq.json` | **FAQ30件**（3言語。事実は `{{check_in}}` のように設定から差し込み） |
| `data/hotels/manifest.json` | 公開するホテルの一覧 |
| `data/languages/` | 画面文言（3言語） |
| `templates/new-hotel/` | 新規ホテルのひな形 |
| `tools/` | 検証・ホテル追加・ローカル確認用サーバー（Node.js、依存パッケージなし） |
| `tests/` | 自動テスト |
| `docs/` | 各種ドキュメント |

同梱ホテル（すべて **架空のデモ**）：`demo-hotel`、`haneul-guesthouse`、`pousada-sol-bonito`（v0.2から移行、回答はv0.2と完全一致を確認済み）。

## すぐ試す
```
node tools/serve.js          # http://localhost:8080/ を開く（file:// では動きません）
node tools/validate-hotels.js
node tests/run-all.js        # 全自動テスト
node tests/browser-test.js   # ブラウザテスト（要 npm install、Playwright）
```

## ドキュメント
- [INSTALLATION.md](docs/INSTALLATION.md) 導入手順（実ホテル向け）
- [FAQ-EDITING.md](docs/FAQ-EDITING.md) FAQ・ホテル設定の編集方法
- [SECURITY.md](docs/SECURITY.md) セキュリティ方針
- [TEST-PLAN.md](docs/TEST-PLAN.md) テスト計画 / [TEST-REPORT.md](docs/TEST-REPORT.md) テスト結果
- [DEMO-GUIDE.md](docs/DEMO-GUIDE.md) 営業デモの方法
- [KNOWN-ISSUES.md](docs/KNOWN-ISSUES.md) 未実装・既知の問題
- [FINAL-REPORT.md](docs/FINAL-REPORT.md) 最終報告
- [CHANGELOG.md](CHANGELOG.md) v0.2からの変更

## ライセンス
**未定（創業者判断待ち）。** 決定するまで第三者への再配布は想定していません。
同梱の `js/vendor/qrcode.js` は MIT（ヘッダに表記あり）。
