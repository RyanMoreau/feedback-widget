import { z as e } from "zod";
//#region src/lib/feedback/schema.ts
var t = e.object({
	x: e.number().min(0).max(100),
	y: e.number().min(0).max(100),
	note: e.string().max(280).optional().default("")
}), n = e.object({
	url: e.string().url(),
	referrer: e.string().nullable().optional(),
	viewport: e.string().min(3),
	device: e.string().min(1),
	userAgent: e.string().min(1),
	language: e.string().min(1),
	timestamp: e.string().min(1)
}), r = e.object({
	message: e.string().trim().min(1).max(5e3),
	rating: e.number().int().min(1).max(5).nullable().optional(),
	category: e.string().trim().min(1).max(80).nullable().optional(),
	version: e.string().trim().max(120).optional(),
	project: e.string().trim().max(120).optional(),
	screenshot: e.string().startsWith("data:image/").max(12e6, "screenshot exceeds the 12MB limit").nullable().optional(),
	pins: e.array(t).max(12).default([]),
	metadata: e.record(e.string(), e.string()).optional(),
	context: n
}), i = e.object({
	success: e.literal(!0),
	submissionId: e.string(),
	message: e.string()
}), a = e.object({
	success: e.literal(!1),
	error: e.string()
});
//#endregion
//#region src/lib/feedback/normalize.ts
function o(e) {
	return e ? `${e}/5` : "Unrated";
}
function s(e) {
	let t = e.message.split("\n").find(Boolean)?.trim() ?? "New feedback", n = [
		e.project?.trim(),
		e.category?.trim(),
		t.slice(0, 72)
	].filter(Boolean).join(" · "), r = `${e.category ?? "General"} | ${o(e.rating)} | ${e.context.url}`, i = [
		"Message:",
		e.message,
		"",
		`Category: ${e.category ?? "N/A"}`,
		`Rating: ${o(e.rating)}`,
		`Project: ${e.project ?? "N/A"}`,
		`Version: ${e.version ?? "N/A"}`,
		`URL: ${e.context.url}`,
		`Referrer: ${e.context.referrer ?? "N/A"}`,
		`Viewport: ${e.context.viewport}`,
		`Device: ${e.context.device}`,
		`Language: ${e.context.language}`,
		`Submitted at: ${e.context.timestamp}`
	];
	return e.pins.length && (i.push("", "Pins:"), e.pins.forEach((e, t) => {
		i.push(`${t + 1}. (${e.x.toFixed(1)}%, ${e.y.toFixed(1)}%) ${e.note || "No note"}`);
	})), e.metadata && Object.keys(e.metadata).length && (i.push("", "Metadata:"), Object.entries(e.metadata).forEach(([e, t]) => {
		i.push(`- ${e}: ${t}`);
	})), e.screenshot && i.push("", "Screenshot: attached as data URL or handled by downstream integration."), {
		title: n || "New feedback submission",
		summary: r,
		body: i.join("\n"),
		payload: e
	};
}
//#endregion
export { n as feedbackContextSchema, a as feedbackErrorSchema, t as feedbackPinSchema, i as feedbackResponseSchema, r as feedbackSubmissionSchema, s as normalizeFeedbackSubmission };
