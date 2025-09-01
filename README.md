# dify-slack-bot

Slackのメンションに反応し、テキストをDifyのChat APIに転送して返信するボットです。

## 必要要件
- Node.js 18以上（推奨）
- Slackアプリ（Socket Mode有効）
- DifyのAPI Key（Self-hostedでも可）

## 環境変数（.env）
以下をプロジェクト直下の `.env` に設定してください。

```
SLACK_BOT_TOKEN=xoxb-********
SLACK_APP_TOKEN=xapp-********
DIFY_API_KEY=diffy_********
# 任意: Dify Chat API のエンドポイント（未指定なら https://api.dify.ai/v1）
DIFY_API_URL=https://your-dify-host/v1
# 任意: 明示的にポート指定（未指定なら Bolt のデフォルト）
PORT=3000
```

- `SLACK_BOT_TOKEN`（Bot Token）：スコープ `chat:write` 必須
- `SLACK_APP_TOKEN`（App-Level Token）：スコープ `connections:write` 必須（Socket Mode用）
- `DIFY_API_KEY`：Difyのユーザー/アプリキー

## インストール
```
npm ci
```
（または `npm install`）

## ビルド & 実行
```
# トランスパイル
npm run build

# 起動
node dist/index.js
```
開発中は以下も便利です。
```
# 監視ビルド
npm run watch
```

## サーバー起動スクリプト
本番/サーバー上では以下のスクリプトでビルドと起動をまとめて実行できます。

```
scripts/start.sh
```

- Node.js v18+ を確認
- 依存が未インストールなら `npm ci`
- `npm run build` を実行
- `nohup` でバックグラウンド起動（ログ: `logs/`、PID: `run/app.pid`）

停止は以下のように行えます（PID ファイル利用）。

```
kill $(cat run/app.pid)
```

## Docker / Docker Compose での起動
DockerイメージとComposeファイルを同梱しています。`.env` は使わず、起動時に環境変数を渡す汎用構成です。

起動（compose.yml を使用）:
```
docker compose -f compose.yml up --build -d
```

環境変数をワンライナーで渡す例（`bot_alpha` を起動）:
```
SLACK_BOT_TOKEN=xoxb-*** \
SLACK_APP_TOKEN=xapp-*** \
DIFY_API_KEY=diffy_*** \
DIFY_API_URL=http://host.docker.internal:port/v1 \
docker compose -f compose.yml up -d bot_alpha
```

停止:
```
docker compose -f compose.yml down
```

注意:
- `DIFY_API_URL` を未指定の場合、アプリは `https://api.dify.ai/v1` を使用します。コンテナ内の `localhost` はコンテナ自身を指すため、ホスト上の Dify に接続する場合は `host.docker.internal` 等に必ず上書きしてください。
- macOS/Windows は `host.docker.internal` が使用可能です。Linux の場合は Docker デーモンに host-gateway の設定が必要なことがあります。
- Socket Mode を利用しているためポート公開は不要です。

## Slack アプリ設定
1. Basic Information → App-Level Tokensでトークン発行（`connections:write`）
2. Socket Mode → Enable
3. OAuth & Permissions → Bot Token Scopesに最低限 `chat:write`, `app_mentions:read` を追加
4. Event Subscriptions → Enable Events → `app_mention` をSubscribe
5. Install App to Workspace（権限を更新した場合は再インストール）
6. 対象チャンネルへボットを `Invite`（`/invite @ボット名`）

補足：Socket Modeを使うため、EventsのRequest URLは不要です。

## Dify 設定
- このボットは既定で `https://api.dify.ai/v1/chat-messages` にリクエストします。
  - 別ホスト/ポート/パスを使う場合は、環境変数 `DIFY_API_URL` で上書きしてください。
- 送信ペイロードは以下を含みます：
  - `query`: メンション除去後のユーザ入力
  - `response_mode`: `blocking`
  - `user`: SlackのユーザID
  - `inputs`: 空オブジェクト（必要に応じて拡張）
