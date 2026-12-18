# ごちゃまぜ縁日50

最大8人のオンライン対戦ミニゲーム集。ビルド不要のHTML/JavaScriptです。

**遊ぶ：** https://richika317.github.io/gochamaze-ennichi-50/

## 自分のサイトに置く
このフォルダーの中身をそのまま、HTTPSの静的サイト（GitHub Pages、Cloudflare Pages、Netlify など）に置きます。
「部屋を作る」→「招待リンクをコピー」で友だちを呼べます。参加者のアカウントは不要です。

- 通信はP2P（PeerJS）です。接続の仲介にPeerJSの無料公開サーバーを使い、`peerjs` はCDNから読み込みます。
- P2Pなので、参加者どうしのIPアドレスが相手側に伝わります。知り合いどうしで遊んでください。
- 会社や学校、一部の携帯回線ではつながらないことがあります。その場合はTURNサーバーが必要です（`js/main.js` の読み込み前に `window.PEER_OPTIONS = { config: { iceServers: [...] } }` を設定）。
- 部屋主が抜けると、P2P版の部屋は終わります。
- 得点の判定は各自の端末も使うので、改造による不正は防げません。

## 手元で試す
`python3 -m http.server 8000` を実行し、`http://localhost:8000/?net=local` を2つのタブで開きます。

## 中身
| ファイル | 内容 |
|---|---|
| js/core.js | 描画、音、移動などの共通部品 |
| js/data.js | クイズやお題。ここに行を足すだけで増やせます |
| js/net.js | 通信 |
| js/games-*.js | 50種類のゲーム。`GAME(番号, id, 名前, ジャンル, ルール, 操作, {...})` で1つ |
| js/main.js | 部屋、投票、得点、CPU、画面 |
| tests/ | 自動プレイと通信のテスト |

開発を引き継ぐときは [CLAUDE.md](CLAUDE.md) を読んでください。
