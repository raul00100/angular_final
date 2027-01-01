import jwt from "jsonwebtoken";
import { prisma } from "../lib/prisma.js";

export async function checkAuth(req, res, next) {
  const [structure, token] = (req.get("authorization") ?? "").split(" ");

  if (structure?.toLowerCase() !== "bearer" || !token) {
    return res.status(401).json({ error: "Authentication required" });
  }

  let payload;

  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ error: "invalid or expired token" });
  }

  if (typeof payload === "string" || typeof payload.sub !== "number") {
    return res.status(401).json({ error: "invalid token" });
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: {
      id: true,
      name: true,
      email: true,
    },
  });

  if (!user) {
    return res.status(401).json({ error: "User not found" });
  }

  req.user = user;
  req.userId = user.id;

  return next();
}
