import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { checkAuth } from "../middleware/checkAuth.js";

const application = Router();

application.post("/add", checkAuth, async (req, res) => {
  const { company, role, location, salaryNote, appliedDate, link, notes } =
    req.body ?? {};

  if (typeof company !== "string" || company.trim() === "") {
    return res.status(400).json({ error: "Company is required" });
  }

  if (typeof role !== "string" || role.trim() === "") {
    return res.status(400).json({ error: "Role is required" });
  }

  const parsedDate =
    typeof appliedDate === "string" ? new Date(appliedDate) : null;
  if (!parsedDate || Number.isNaN(parsedDate.getTime())) {
    return res.status(400).json({ error: "Invalid applied date" });
  }

  const optionalFields = { location, salaryNote, link, notes };

  for (const [field, value] of Object.entries(optionalFields)) {
    if (value !== undefined && value !== null && typeof value !== "string")
      return res.status(400).json({ error: `${field} must be a string` });
  }

  try {
    await prisma.application.create({
      data: {
        company: company.trim(),
        role: role.trim(),
        location: location?.trim() || null,
        salaryNote: salaryNote?.trim() || null,
        appliedDate: parsedDate,
        link: link?.trim() || null,
        notes: notes?.trim() || null,
        userId: req.userId,
      },
    });

    return res
      .status(201)
      .json({ message: "application created successfully" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "could not create an application" });
  }
});

application.get("/get", checkAuth, async (req, res) => {
  try {
    const application = await prisma.application.findMany({
      where: { userId: req.userId },
      omit: { userId: true },
    });

    return res.json({ application });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "could not create an application" });
  }
});

application.delete("/delete", checkAuth, async (req, res) => {
  const { id } = req.body ?? {};

  if (!id || !Number.isInteger(id)) {
    return res.status(400).json({ error: "invalid id" });
  }

  try {
    await prisma.application.delete({
      where: { id, userId: req.userId },
    });

    return res.json({ message: "the application was successfully deleted" });
  } catch (error) {
    if (error?.code === "P2025") {
      return res.status(404).json({ error: "application not found" });
    }

    console.error(error);
    return res.status(500).json({ error: "could not delete an application" });
  }
});

export default application;
