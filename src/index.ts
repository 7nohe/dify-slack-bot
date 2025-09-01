
import dotenv from "dotenv";
import axios from "axios";
import { createRequire } from "node:module";
import type {
  App as BoltApp,
  LogLevel as BoltLogLevel,
  SlackEventMiddlewareArgs,
  AllMiddlewareArgs,
} from "@slack/bolt";

// @slack/bolt is CommonJS; use createRequire under ESM
const require = createRequire(import.meta.url);
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { App, LogLevel } = require("@slack/bolt") as {
  App: new (...args: any[]) => BoltApp;
  LogLevel: typeof import("@slack/bolt").LogLevel;
};

dotenv.config();

const slackBotToken = process.env.SLACK_BOT_TOKEN;
const slackAppToken = process.env.SLACK_APP_TOKEN;
const difyApiKey = process.env.DIFY_API_KEY;
const difyApiUrl = process.env.DIFY_API_URL || "http://localhost/v1";

if (!slackBotToken || !slackAppToken) {
  throw new Error("SLACK_BOT_TOKEN and SLACK_APP_TOKEN must be set in environment");
}

const app: BoltApp = new App({
  token: slackBotToken,
  appToken: slackAppToken,
  socketMode: true,
  logLevel: LogLevel.INFO,
});

// get bot user id
let botUserId: string | undefined;
async function initBotUserId() {
  try {
    if (!slackBotToken) return;
    const auth = await app.client.auth.test({ token: slackBotToken as string });
    botUserId = auth.user_id;
  } catch (e) {
    console.error("failed to fetch bot user id:", e);
  }
}

app.event(
  "app_mention",
  async ({ event, say }: SlackEventMiddlewareArgs<"app_mention"> & AllMiddlewareArgs) => {
  try {
    // event may be a generic object from Bolt
    // @ts-ignore
    const text: string | undefined = (event as any).text;
    // @ts-ignore
    const user: string | undefined = (event as any).user;

    if (!text) {
      await say("メッセージの内容を取得できませんでした。");
      return;
    }

    if (!difyApiKey) {
      await say("DIFY_API_KEYが設定されていません。");
      return;
    }

    const mention = botUserId ? `<@${botUserId}>` : "";
    const query = mention ? text.replace(mention, "").trim() : text.trim();

    const url = `${difyApiUrl}/chat-messages`;

    const payload = {
      query,
      response_mode: "blocking",
      user,
      conversation_id: "",
      inputs: {},
    };

    const headers = {
      Authorization: `Bearer ${difyApiKey}`,
      "Content-Type": "application/json",
    };

    const response = await axios.post(url, payload, { headers });
    const responseData = response.data;

    if (responseData && typeof responseData === "object" && "answer" in responseData) {
      // @ts-ignore
      await say(responseData.answer);
    } else {
      await say(`Dify APIからの予期しないレスポンス: ${JSON.stringify(responseData)}`);
    }
  } catch (err) {
    console.error("error handling app_mention:", err);
    // @ts-ignore
    await say("処理中にエラーが発生しました。");
  }
  }
);

(async () => {
  await initBotUserId();
  if (process.env.PORT) {
    const port = Number(process.env.PORT);
    await app.start(port);
  } else {
    await app.start();
  }
  console.log("⚡️ Slack app is running (socket mode)");
})();
