import { Router } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { logger } from "../lib/logger";

declare module "express-session" {
  interface SessionData {
    userId?: number;
  }
}

const router = Router();

// POST /auth/register
router.post("/auth/register", async (req, res) => {
  const { email, name, password } = req.body ?? {};

  if (!email || !name || !password) {
    res.status(400).json({ error: "Email, ad ve şifre zorunludur" });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ error: "Şifre en az 6 karakter olmalıdır" });
    return;
  }

  const existing = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(eq(usersTable.email, String(email).toLowerCase()))
    .limit(1);

  if (existing.length > 0) {
    res.status(409).json({ error: "Bu email adresi zaten kayıtlı" });
    return;
  }

  const passwordHash = await bcrypt.hash(String(password), 10);

  const [user] = await db
    .insert(usersTable)
    .values({ email: String(email).toLowerCase(), name: String(name), passwordHash, tier: "free" })
    .returning();

  req.session.userId = user.id;

  res.status(201).json({ id: user.id, email: user.email, name: user.name, tier: user.tier });
});

// POST /auth/login
router.post("/auth/login", async (req, res) => {
  const { email, password } = req.body ?? {};

  if (!email || !password) {
    res.status(400).json({ error: "Email ve şifre zorunludur" });
    return;
  }

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, String(email).toLowerCase()))
    .limit(1);

  if (!user || !(await bcrypt.compare(String(password), user.passwordHash))) {
    res.status(401).json({ error: "Email veya şifre hatalı" });
    return;
  }

  if (!user.isActive) {
    res.status(403).json({ error: "Hesabınız askıya alınmış" });
    return;
  }

  req.session.userId = user.id;
  res.json({ id: user.id, email: user.email, name: user.name, tier: user.tier });
});

// GET /auth/me
router.get("/auth/me", async (req, res) => {
  if (!req.session?.userId) {
    res.status(401).json({ error: "Giriş yapılmamış" });
    return;
  }

  const [user] = await db
    .select({ id: usersTable.id, email: usersTable.email, name: usersTable.name, tier: usersTable.tier })
    .from(usersTable)
    .where(eq(usersTable.id, req.session.userId))
    .limit(1);

  if (!user) {
    req.session.destroy(() => {});
    res.status(401).json({ error: "Kullanıcı bulunamadı" });
    return;
  }

  res.json(user);
});

// POST /auth/logout
router.post("/auth/logout", (req, res) => {
  req.session.destroy(() => {
    res.clearCookie("marketmind.sid");
    res.json({ ok: true });
  });
});

export default router;
