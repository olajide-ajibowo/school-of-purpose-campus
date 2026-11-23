// Creates the backend's own signing keys once (sign-in tokens and push notifications).
// Runs in GitHub Actions with CONVEX_DEPLOY_KEY set. Never prints the values.
import { execFileSync } from "node:child_process";
import { generateKeyPairSync } from "node:crypto";
import * as webpush from "web-push";

const env = (args) => execFileSync("npx", ["convex", "env", ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
const has = (name) => {
  try {
    return env(["get", name]).length > 0;
  } catch {
    return false;
  }
};
const set = (name, value) => {
  env(["set", name, "--", value]);
  console.log(`set ${name}`);
};

if (!has("JWT_PRIVATE_KEY") || !has("JWKS")) {
  const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const pem = privateKey.export({ type: "pkcs8", format: "pem" }).toString().trimEnd().replace(/\n/g, " ");
  const jwk = publicKey.export({ format: "jwk" });
  set("JWT_PRIVATE_KEY", pem);
  set("JWKS", JSON.stringify({ keys: [{ use: "sig", alg: "RS256", ...jwk }] }));
}
if (!has("VAPID_PUBLIC_KEY") || !has("VAPID_PRIVATE_KEY")) {
  const keys = webpush.generateVAPIDKeys();
  set("VAPID_PUBLIC_KEY", keys.publicKey);
  set("VAPID_PRIVATE_KEY", keys.privateKey);
}
for (const name of ["SITE_URL", "EMAIL_FROM", "PAYMENT_RETURN_HOSTS", "CUSTOM_AUTH_SITE_URL"]) {
  const value = process.env[name];
  if (value) set(name, value);
}
