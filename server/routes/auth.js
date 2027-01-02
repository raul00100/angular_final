import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../lib/prisma.js";
import { checkAuth } from "../middleware/checkAuth.js";

const auth = Router();

auth.post("/signup", async (req, res) => {
  const { name, email, password } = req.body ?? {};

  if (!name || !email || !password) {
    return res
      .status(400)
      .json({ error: "Name, email and password are required" });
  }

  if (typeof name !== "string" || name.trim() === "") {
    return res.status(400).json({ error: "Name is required" });
  }

  if (
    typeof email !== "string" ||
    email.trim() === "" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  ) {
    return res.status(400).json({ error: "Enter a valid email" });
  }

  if (typeof password !== "string" || password.length < 6) {
    return res.status(400).json({ error: "Password must not be empty" });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: {
        name: name,
        email: email,
        passwordHash: hashedPassword,
      },
    });

    const token = jwt.sign(
      { sub: user.id, ver: user.tokenVersion },
      process.env.JWT_SECRET,
      { expiresIn: "1h" },
    );

    return res.status(201).json({
      token,
    });
  } catch (error) {
    if (error.code === "P2002") {
      return res
        .status(409)
        .json({ error: "An account with this email already created" });
    }

    console.error(error);
    return res.status(500).json({ error: "Could not create an account" });
  }
});

auth.post("/login", async (req, res) => {
  const { email, password } = req.body ?? {};

  if (!email || !password) {
    return res
      .status(400)
      .json({ error: "Name, email and password are required" });
  }

  if (
    typeof email !== "string" ||
    email.trim() === "" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  ) {
    return res.status(400).json({ error: "Enter a valid email" });
  }

  if (typeof password !== "string" || password.length < 6) {
    return res.status(400).json({ error: "Password must not be empty" });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email: email.trim().toLocaleLowerCase() },
    });

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const token = jwt.sign(
      { sub: user.id, ver: user.tokenVersion },
      process.env.JWT_SECRET,
      { expiresIn: "1h" },
    );

    return res.json({
      token,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Could not log" });
  }
});

auth.get("/me", checkAuth, async (req, res) => {
  return res.json({ user: req.user });
});

auth.post("/logout", checkAuth, async (req, res) => {
  try {
    await prisma.user.update({
      where: { id: req.userId },
      data: { tokenVersion: { increment: 1 } },
    });

    return res.json({ message: "Signed out" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Could not sign out" });
  }
});

export default auth;
