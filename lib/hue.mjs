// Talks to the Hue Bridge on your home network.
//
// About the certificate: the bridge uses HTTPS with a certificate signed by
// Philips (Signify) itself, which Windows doesn't recognize. We skip the
// certificate check ONLY for requests to your bridge's local IP address.
// Traffic stays inside your Wi-Fi and nothing else in the project is affected.

import https from "node:https";

export function bridgeIp() {
  const ip = process.env.HUE_BRIDGE_IP;
  if (!ip) throw new Error("HUE_BRIDGE_IP is missing from .env");
  return ip;
}

export function appKey() {
  const key = process.env.HUE_APP_KEY;
  if (!key) throw new Error("HUE_APP_KEY is missing from .env. Run: npm run pair");
  return key;
}

// Send a request to the bridge. Returns the parsed JSON reply.
export function hueRequest(method, path, body, { auth = true } = {}) {
  const payload = body ? JSON.stringify(body) : undefined;
  const headers = { "Content-Type": "application/json" };
  if (auth) headers["hue-application-key"] = appKey();

  return new Promise((resolve, reject) => {
    const req = https.request(
      { host: bridgeIp(), port: 443, path, method, headers, rejectUnauthorized: false, timeout: 8000 },
      (res) => {
        let data = "";
        res.on("data", (chunk) => (data += chunk));
        res.on("end", () => {
          try {
            resolve(JSON.parse(data));
          } catch {
            reject(new Error(`Bridge sent something unexpected (HTTP ${res.statusCode})`));
          }
        });
      }
    );
    req.on("timeout", () => req.destroy(new Error("Bridge didn't answer. Is the IP right and are you on home Wi-Fi?")));
    req.on("error", reject);
    if (payload) req.write(payload);
    req.end();
  });
}

// Turn a hex color like "#ff6600" into the "xy" color format Hue uses.
// Standard sRGB to CIE 1931 conversion.
export function hexToXy(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) throw new Error(`"${hex}" isn't a hex color like #ff6600`);
  const n = parseInt(m[1], 16);
  const lin = (c) => {
    c /= 255;
    return c > 0.04045 ? ((c + 0.055) / 1.055) ** 2.4 : c / 12.92;
  };
  const r = lin((n >> 16) & 255), g = lin((n >> 8) & 255), b = lin(n & 255);
  const X = r * 0.4124 + g * 0.3576 + b * 0.1805;
  const Y = r * 0.2126 + g * 0.7152 + b * 0.0722;
  const Z = r * 0.0193 + g * 0.1192 + b * 0.9505;
  const sum = X + Y + Z;
  if (sum === 0) return { x: 0.3127, y: 0.329 }; // black: fall back to neutral white
  return { x: +(X / sum).toFixed(4), y: +(Y / sum).toFixed(4) };
}
