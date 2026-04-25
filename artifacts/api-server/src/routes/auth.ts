import { Router, type IRouter } from "express";
import {
  createSession,
  ensureAdminUser,
  requireAuth,
  verifyCredentials,
  type AuthedRequest,
} from "../lib/auth";

const router: IRouter = Router();

router.post("/auth/login", async (req, res) => {
  await ensureAdminUser();
  const { username, password } = req.body ?? {};
  if (typeof username !== "string" || typeof password !== "string") {
    res.status(400).json({ error: "Username and password are required" });
    return;
  }
  const user = await verifyCredentials(username, password);
  if (!user) {
    res.status(401).json({ error: "Invalid username or password" });
    return;
  }
  const token = await createSession(user.username);
  res.json({ token, user });
});

router.get("/auth/me", requireAuth, (req: AuthedRequest, res) => {
  res.json(req.user);
});

export default router;
