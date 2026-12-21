import {
  randomBytes,
  scryptSync,
  timingSafeEqual,
  randomUUID,
} from "node:crypto";
import { db } from "./db.mjs";
export function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  return salt + ":" + scryptSync(password, salt, 64).toString("hex");
}
export function verifyPassword(password, hash) {
  const [salt, key] = hash.split(":");
  const calculated = scryptSync(password, salt, 64);
  const stored = Buffer.from(key, "hex");
  return (
    stored.length === calculated.length && timingSafeEqual(stored, calculated)
  );
}
export function createUser(email, name, password, role = "customer") {
  const id = randomUUID();
  db.prepare("INSERT INTO users VALUES(?,?,?,?,?,?)").run(
    id,
    email.toLowerCase(),
    name,
    hashPassword(password),
    role,
    new Date().toISOString(),
  );
  return { id, email: email.toLowerCase(), name, role };
}
if (process.argv[1]?.endsWith("auth.mjs")) {
  const { ADMIN_EMAIL: email, ADMIN_PASSWORD: password } = process.env;
  if (!email?.includes("@") || !password || password.length < 12) {
    console.error(
      "Set ADMIN_EMAIL and ADMIN_PASSWORD (at least 12 characters) in the environment or private .env file.",
    );
    process.exitCode = 1;
  } else {
    const existing = db
      .prepare("SELECT id FROM users WHERE email=?")
      .get(email.toLowerCase());
    if (existing)
      db.prepare("UPDATE users SET password=?,role='admin' WHERE id=?").run(
        hashPassword(password),
        existing.id,
      );
    else createUser(email, "Store administrator", password, "admin");
    console.log("Administrator configured. Credentials are not printed.");
  }
}
