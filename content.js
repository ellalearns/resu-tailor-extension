// content.js — Gemini version (supports gemini-1.5-flash or gemini-2.5-pro)

// Listen for the background trigger
chrome.runtime.onMessage.addListener((msg) => {
	if (msg?.type === "START_APPLY") start().catch(console.error);
});

async function start() {
	const { apiToken, geminiModel } = await chrome.storage.sync.get(["apiToken", "geminiModel"]);
	const model = typeof geminiModel === "string" && geminiModel.trim() ? geminiModel.trim() : "gemini-1.5-flash";
	const job = extractJobDetails();

	// Optional LLM decision
	const decision = apiToken ? await llmDecisionGemini(job, apiToken, model) : { shouldApply: true };
	if (!decision.shouldApply) {
		console.log("Skipping based on LLM decision:", decision.rationale || "");
		return;
	}

	await clickApplyButton();
	// TODO: add site-specific form-filling here if needed
}

function extractJobDetails() {
	const title = text(document.querySelector("h1, .job-title, [data-test='job-title']"));
	const company = text(document.querySelector(".company, [data-test='company']"));
	const location = text(document.querySelector(".location, [data-test='location']"));
	const description = text(document.querySelector(".description, [data-test='job-description'], article"));

	const details = { title, company, location, description, url: locationHrefSafe() };
	console.log("Job details:", details);
	return details;
}

function text(el) {
	return el ? el.textContent.trim() : "";
}

function locationHrefSafe() {
	try { return window.location.href; } catch { return ""; }
}

async function clickApplyButton() {
	const candidates = Array.from(document.querySelectorAll("a,button,input[type='button'],[role='button']"));
	const applyBtn = candidates.find((el) => {
		const t = (el.textContent || el.value || "").trim();
		return /apply|quick apply|submit application|submit/i.test(t);
	});

	if (applyBtn) {
		applyBtn.click();
		console.log("Clicked Apply button");
		await sleep(500);
	} else {
		console.warn("Apply button not found");
	}
}

function sleep(ms) {
	return new Promise((r) => setTimeout(r, ms));
}

// Gemini decision helper
async function llmDecisionGemini(job, apiKey, model) {
	const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

	const prompt = [
		"You decide whether to apply to a job based on suitability.",
		"Return a concise decision 'yes' or 'no' and a brief rationale.",
		"",
		"Job JSON:",
		JSON.stringify(job, null, 2)
	].join("\n");

	const body = {
		contents: [
			{
				role: "user",
				parts: [{ text: prompt }]
			}
		]
	};

	try {
		const res = await fetch(endpoint, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(body)
		});
		if (!res.ok) {
			const errTxt = await res.text().catch(() => "");
			throw new Error(`Gemini HTTP ${res.status}: ${errTxt}`);
		}
		const data = await res.json();
		const textOut = extractGeminiText(data);
		const shouldApply = /(^|\b)yes(\b|$)/i.test(textOut);
		return { shouldApply, rationale: textOut };
	} catch (e) {
		console.error("Gemini decision error:", e);
		// Fail-open so the flow continues
		return { shouldApply: true, rationale: "" };
	}
}

function extractGeminiText(apiResponse) {
	try {
		const parts = apiResponse?.candidates?.[0]?.content?.parts || [];
		return parts.map((p) => p?.text || "").join(" ").trim();
	} catch {
		return "";
	}
}

