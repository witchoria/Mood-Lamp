// Talks to the official WHOOP API (v2).
//
// Login tokens live in tokens/whoop.secret.json, which git ignores.
// WHOOP access tokens last about an hour. When one expires we trade the
// refresh token for a fresh pair. WHOOP replaces the refresh token every
// time, so we must save the new one or we'd get locked out.

import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";

export const AUTH_URL = "https://api.prod.whoop.com/oauth/oauth2/auth";
export const TOKEN_URL = "https://api.prod.whoop.com/oauth/oauth2/token";
export const API_BASE = "https://api.prod.whoop.com/developer";
export const REDIRECT_URI = "http://localhost:8787/callback";
export const SCOPES = "read:recovery read:cycles read:sleep read:workout read:profile offline";

const TOKEN_DIR = new URL("../tokens/", import.meta.url);
const TOKEN_PATH = new URL("whoop.secret.json", TOKEN_DIR);

export function clientCreds() {
  const id = process.env.WHOOP_CLIENT_ID;
  const secret = process.env.WHOOP_CLIENT_SECRET;
  if (!id || !secret) {
    throw new Error("WHOOP_CLIENT_ID or WHOOP_CLIENT_SECRET is missing from .env");
  }
  return { id, secret };
}

export function saveTokens(reply) {
  mkdirSync(TOKEN_DIR, { recursive: true });
  const tokens = {
    access_token: reply.access_token,
    refresh_token: reply.refresh_token,
    // Refresh a minute early so we never use a token right as it dies.
    expires_at: Date.now() + (reply.expires_in - 60) * 1000,
  };
  writeFileSync(TOKEN_PATH, JSON.stringify(tokens, null, 2));
  return tokens;
}

function loadTokens() {
  if (!existsSync(TOKEN_PATH)) {
    throw new Error("Not logged in to WHOOP yet. Run: npm run whoop:login");
  }
  return JSON.parse(readFileSync(TOKEN_PATH, "utf8"));
}

// Swap a code or refresh token for new tokens.
export async function requestTokens(params) {
  const { id, secret } = clientCreds();
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ ...params, client_id: id, client_secret: secret }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`WHOOP login failed (HTTP ${res.status}): ${body.error_description ?? body.error ?? "no details"}`);
  }
  return saveTokens(body);
}

async function accessToken() {
  const tokens = loadTokens();
  if (Date.now() < tokens.expires_at) return tokens.access_token;
  const fresh = await requestTokens({
    grant_type: "refresh_token",
    refresh_token: tokens.refresh_token,
    scope: "offline",
  });
  return fresh.access_token;
}

// GET something from the WHOOP API, e.g. whoopGet("/v2/recovery?limit=1")
export async function whoopGet(path) {
  const res = await fetch(API_BASE + path, {
    headers: { Authorization: `Bearer ${await accessToken()}` },
  });
  if (res.status === 401) throw new Error("WHOOP rejected the login. Run: npm run whoop:login");
  if (res.status === 429) throw new Error("Hit WHOOP's rate limit. Wait a minute and try again.");
  if (!res.ok) throw new Error(`WHOOP API error on ${path} (HTTP ${res.status})`);
  return res.json();
}
