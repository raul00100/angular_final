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
      tokenVersion: true,
    },
  });

  if (!user) {
    return res.status(401).json({ error: "User not found" });
  }

  if (payload.ver !== user.tokenVersion) {
    return res.status(401).json({ error: "Session has been invalidated" });
  }

  req.user = {
    id: user.id,
    name: user.name,
    email: user.email,
  };
  req.userId = user.id;

  return next();
}
