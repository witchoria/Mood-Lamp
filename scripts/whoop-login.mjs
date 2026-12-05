// One-time setup: log in to WHOOP in your browser and save the tokens.
//   npm run whoop:login
// Opens your browser, you approve, WHOOP sends you back to a tiny local
// page this script runs on localhost:8787, and the tokens get saved.

import http from "node:http";
import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { AUTH_URL, REDIRECT_URI, SCOPES, clientCreds, requestTokens } from "../lib/whoop.mjs";

const { id } = clientCreds();
const state = randomBytes(16).toString("hex"); // proves the reply came from our own request

const url = new URL(AUTH_URL);
url.search = new URLSearchParams({
  response_type: "code",
  client_id: id,
  redirect_uri: REDIRECT_URI,
  scope: SCOPES,
  state,
}).toString();

const page = (title, text) =>
  `<!doctype html><meta charset="utf-8"><title>${title}</title>
   <body style="font:18px system-ui;max-width:480px;margin:80px auto;padding:0 16px">
   <h1 style="font-size:24px">${title}</h1><p>${text}</p></body>`;

const server = http.createServer(async (req, res) => {
  const reqUrl = new URL(req.url, "http://localhost:8787");
  if (reqUrl.pathname !== "/callback") {
    res.writeHead(404).end();
    return;
  }

  const error = reqUrl.searchParams.get("error");
  const code = reqUrl.searchParams.get("code");
  const done = (ok, title, text) => {
    res.writeHead(ok ? 200 : 400, { "Content-Type": "text/html" }).end(page(title, text));
    console.log(ok ? "\nConnected to WHOOP! Tokens saved in tokens/ (ignored by git)." : `\n${title}: ${text}`);
    if (ok) console.log("Next: npm run whoop:check");
    server.close();
    process.exitCode = ok ? 0 : 1;
  };

  if (error) return done(false, "WHOOP said no", reqUrl.searchParams.get("error_description") ?? error);
  if (reqUrl.searchParams.get("state") !== state) return done(false, "Something's off", "The reply didn't match our request. Try again.");
  if (!code) return done(false, "Something's off", "WHOOP didn't send a code back.");

  try {
    await requestTokens({ grant_type: "authorization_code", code, redirect_uri: REDIRECT_URI });
    done(true, "Mood Lamp is connected 💡", "You can close this tab and go back to the terminal.");
  } catch (err) {
    done(false, "Couldn't finish login", err.message);
  }
});

server.listen(8787, "127.0.0.1", () => {
  console.log("Opening WHOOP in your browser. Log in and tap Allow.");
  console.log("If nothing opens, paste this into your browser:\n" + url.toString());
  // Opens the URL in your default browser without the shell mangling the "&"s.
  const [cmd, ...args] =
    process.platform === "win32" ? ["rundll32", "url.dll,FileProtocolHandler"]
    : process.platform === "darwin" ? ["open"]
    : ["xdg-open"];
  const opener = spawn(cmd, [...args, url.toString()], { detached: true, stdio: "ignore" });
  // If the browser can't be opened, the link printed above still works.
  opener.on("error", () => console.log("Couldn't open a browser. Copy the link above instead."));
  opener.unref();
});

server.on("error", (err) => {
  console.error(err.code === "EADDRINUSE" ? "Port 8787 is busy. Close other login attempts and retry." : err.message);
  process.exit(1);
});

setTimeout(() => {
  console.log("\nGave up waiting after 5 minutes. Run npm run whoop:login to try again.");
  server.close();
  process.exit(1);
}, 5 * 60 * 1000).unref();
