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
    const ownedApplication = await prisma.application.findUnique({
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

interview.post("/post", checkAuth, async (req, res) => {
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
    return res
      .status(400)
      .json({ error: "A valid scheduled date is required" });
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
    return res
      .status(400)
      .json({ error: "Outcome must be a non-empty string" });
  }

  try {
    const ownedApplication = await prisma.application.findUnique({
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

interview.patch("/:interviewId", checkAuth, async (req, res) => {
  const applicationId = Number(req.params.applicationId);
  const interviewId = Number(req.params.interviewId);

  if (
    !Number.isSafeInteger(applicationId) ||
    applicationId <= 0 ||
    !Number.isSafeInteger(interviewId) ||
    interviewId <= 0
  ) {
    return res.status(400).json({ error: "Invalid interview id" });
  }

  const body = req.body ?? {};
  const fields = [
    "round",
    "scheduledAt",
    "interviewerName",
    "outcome",
    "notes",
  ];
  const data = Object.fromEntries(
    fields
      .filter((field) => body[field] !== undefined)
      .map((field) => [field, body[field]]),
  );

  if (Object.keys(data).length === 0) {
    return res.status(400).json({ error: "No interview fields to update" });
  }

  for (const field of ["round", "interviewerName", "outcome", "notes"]) {
    if (!(field in data)) continue;

    const value = data[field];
    const optional = ["interviewerName", "notes"].includes(field);

    if (value === null && optional) continue;
    if (typeof value !== "string" || (!optional && value.trim() === "")) {
      return res.status(400).json({ error: `Invalid ${field}` });
    }

    data[field] = value.trim() || null;
  }

  if ("scheduledAt" in data) {
    if (typeof data.scheduledAt !== "string") {
      return res.status(400).json({ error: "Invalid scheduled date" });
    }

    const scheduledAt = new Date(data.scheduledAt);
    if (Number.isNaN(scheduledAt.getTime())) {
      return res.status(400).json({ error: "Invalid scheduled date" });
    }
    data.scheduledAt = scheduledAt;
  }

  try {
    const ownedApplication = await prisma.application.findUnique({
      where: { id: applicationId, userId: req.userId },
      select: { id: true },
    });

    if (!ownedApplication) {
      return res.status(404).json({ error: "Application not found" });
    }

    const existingInterview = await prisma.interview.findUnique({
      where: { id: interviewId, applicationId },
      select: { id: true },
    });

    if (!existingInterview) {
      return res.status(404).json({ error: "Interview not found" });
    }

    const interview = await prisma.interview.update({
      where: { id: interviewId },
      data,
    });

    return res.json({ interview });
  } catch (error) {
    if (error?.code === "P2025") {
      return res.status(404).json({ error: "Interview not found" });
    }

    console.error(error);
    return res.status(500).json({ error: "Could not update interview" });
  }
});

interview.delete("/:interviewId", checkAuth, async (req, res) => {
  const applicationId = Number(req.params.applicationId);
  const interviewId = Number(req.params.interviewId);

  if (
    !Number.isSafeInteger(applicationId) ||
    applicationId <= 0 ||
    !Number.isSafeInteger(interviewId) ||
    interviewId <= 0
  ) {
    return res.status(400).json({ error: "Invalid interview id" });
  }

  try {
    const ownedApplication = await prisma.application.findUnique({
      where: { id: applicationId, userId: req.userId },
      select: { id: true },
    });

    if (!ownedApplication) {
      return res.status(404).json({ error: "Application not found" });
    }

    const existingInterview = await prisma.interview.findUnique({
      where: { id: interviewId, applicationId },
      select: { id: true },
    });

    if (!existingInterview) {
      return res.status(404).json({ error: "Interview not found" });
    }

    await prisma.interview.delete({
      where: { id: interviewId },
    });

    return res.json({ message: "Interview deleted" });
  } catch (error) {
    if (error?.code === "P2025") {
      return res.status(404).json({ error: "Interview not found" });
    }

    console.error(error);
    return res.status(500).json({ error: "Could not delete interview" });
  }
});

export default interview;
