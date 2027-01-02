import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { checkAuth } from "../middleware/checkAuth.js";

const interview = Router({ mergeParams: true });

interview.get("/", checkAuth, async (req, res) => {
  const applicationId = Number(req.params.applicationId);

  if (!Number.isSafeInteger(applicationId) || applicationId <= 0) {
    return res.status(400).json({ error: "Invalid application id" });
  }

  try {
    const ownedApplication = await prisma.application.findFirst({
      where: { id: applicationId, userId: req.userId },
      select: { id: true },
    });

    if (!ownedApplication) {
      return res.status(404).json({ error: "Application not found" });
    }

    const interviews = await prisma.interview.findMany({
      where: { applicationId },
      orderBy: { scheduledAt: "asc" },
    });

    return res.json({ interviews });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Could not load interviews" });
  }
});

interview.post("/", checkAuth, async (req, res) => {
  const applicationId = Number(req.params.applicationId);

  if (!Number.isSafeInteger(applicationId) || applicationId <= 0) {
    return res.status(400).json({ error: "Invalid application id" });
  }

  const body = req.body ?? {};
  const { round, scheduledAt, interviewerName, outcome, notes } = body;

  if (typeof round !== "string" || round.trim() === "") {
    return res.status(400).json({ error: "Round is required" });
  }

  const parsedScheduledAt =
    typeof scheduledAt === "string" ? new Date(scheduledAt) : null;

  if (!parsedScheduledAt || Number.isNaN(parsedScheduledAt.getTime())) {
    return res.status(400).json({ error: "A valid scheduled date is required" });
  }

  for (const [field, value] of Object.entries({ interviewerName, notes })) {
    if (value !== undefined && value !== null && typeof value !== "string") {
      return res.status(400).json({ error: `${field} must be a string` });
    }
  }

  if (
    outcome !== undefined &&
    (typeof outcome !== "string" || outcome.trim() === "")
  ) {
    return res.status(400).json({ error: "Outcome must be a non-empty string" });
  }

  try {
    const ownedApplication = await prisma.application.findFirst({
      where: { id: applicationId, userId: req.userId },
      select: { id: true },
    });

    if (!ownedApplication) {
      return res.status(404).json({ error: "Application not found" });
    }

    const createdInterview = await prisma.interview.create({
      data: {
        round: round.trim(),
        scheduledAt: parsedScheduledAt,
        interviewerName: interviewerName?.trim() || null,
        outcome: outcome?.trim() || "Pending",
        notes: notes?.trim() || null,
        applicationId,
      },
    });

    return res.status(201).json({ interview: createdInterview });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Could not create interview" });
  }
});

export default interview;
