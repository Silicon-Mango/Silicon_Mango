/*
 * One-time setup: get a Google refresh token for the account that owns the meetings calendar
 * (mayur@siliconmango.com).
 *
 *   1. In that account's Google Cloud project: enable the "Google Calendar API", set the OAuth
 *      consent screen (Google Auth Platform) to "Internal", and create an OAuth client of type
 *      "Desktop app".
 *   2. Put GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in backend/.env.
 *   3. npm run google:auth and have the calendar owner open the printed link, sign in and allow.
 *        - Signing in on this computer: the script picks up the answer by itself.
 *        - Signing in on another computer: the browser ends on a "can't connect" / "site can't be
 *          reached" page. That is expected. Copy that page's whole address (it starts with
 *          http://127.0.0.1) and paste it here, within a few minutes.
 *   4. Copy the printed GOOGLE_REFRESH_TOKEN into backend/.env (and the production settings).
 *
 * Only asks for the calendar.events scope (create and read events), nothing else in the account.
 */
import { randomBytes } from "node:crypto";
import { createServer } from "node:http";
import { createInterface } from "node:readline";
import { auth } from "@googleapis/calendar";

const SCOPE = "https://www.googleapis.com/auth/calendar.events";
const PORT = Number(process.env.GOOGLE_AUTH_PORT || 53682);

const { GOOGLE_CLIENT_ID: clientId, GOOGLE_CLIENT_SECRET: clientSecret } = process.env;
if (!clientId || !clientSecret) {
  console.error("Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in backend/.env first.");
  process.exit(1);
}

const redirectUri = `http://127.0.0.1:${PORT}/oauth2callback`;
const state = randomBytes(16).toString("hex");
const oauth = new auth.OAuth2(clientId, clientSecret, redirectUri);
const url = oauth.generateAuthUrl({
  access_type: "offline",
  prompt: "consent",
  scope: [SCOPE],
  state,
});

let finished = false;
const server = createServer();
const input = createInterface({ input: process.stdin, output: process.stdout });

/** Takes the query string Google redirected to; returns a message for the browser. */
async function complete(searchParams) {
  if (finished) return "Already done. You can close this tab.";
  if (searchParams.get("state") !== state) {
    console.error("\nThat address is not from this run's link (state mismatch). Try again.");
    return "This link is not from the current setup run.";
  }
  const code = searchParams.get("code");
  if (!code) {
    console.error(`\nAuthorization failed: ${searchParams.get("error") || "no code"}`);
    stop(1);
    return "Authorization failed.";
  }
  finished = true;
  try {
    const { tokens } = await oauth.getToken(code);
    if (!tokens.refresh_token) {
      console.error("\nGoogle returned no refresh token. Remove this app's access at");
      console.error("https://myaccount.google.com/permissions and run this again.");
      stop(1);
      return "No refresh token returned.";
    }
    console.log("\nAdd this to backend/.env (keep it secret, never share it on chat):\n");
    console.log(`GOOGLE_REFRESH_TOKEN=${tokens.refresh_token}\n`);
    stop(0);
    return "Done. You can close this tab.";
  } catch (err) {
    console.error("\nToken exchange failed:", err.message);
    console.error("The code expires after a few minutes and works only once: run this again.");
    stop(1);
    return "Token exchange failed.";
  }
}

function stop(code) {
  finished = true;
  server.close();
  input.close();
  process.exitCode = code;
}

// Path 1: the calendar owner signs in on this computer; Google redirects the browser here.
server.on("request", async (req, res) => {
  const { pathname, searchParams } = new URL(req.url, redirectUri);
  if (pathname !== "/oauth2callback") {
    res.writeHead(404).end();
    return;
  }
  const message = await complete(searchParams);
  res.writeHead(200, { "Content-Type": "text/plain" }).end(message);
});

// Path 2: the calendar owner signs in elsewhere and sends back the address their browser ended on.
input.on("line", async (line) => {
  const text = line.trim();
  if (!text || finished) return;
  let pasted;
  try {
    pasted = new URL(text);
  } catch {
    console.error("That is not an address. Paste the whole http://127.0.0.1... address.");
    return;
  }
  await complete(pasted.searchParams);
});

server.listen(PORT, "127.0.0.1", () => {
  console.log("Have the calendar owner open this link, sign in and click Allow:\n");
  console.log(url + "\n");
  console.log("Signed in on this computer? Wait here, it completes by itself.");
  console.log(
    "Signed in on another computer? Paste the address their browser ended on (http://127.0.0.1...) and press Enter:",
  );
});
