#!/usr/bin/env node
/* suggest_links.js - link each diary entry to 2 related entries and 1 unrelated one.
 *
 * Asks DeepSeek, writes src/_data/diary_links.json
 * Entries that already have links are skipped, unless --force names them or one of their links points to an entry that no longer exists.
 *
 * usage: DEEPSEEK_API_KEY=... node suggest_links.js [--force YYYY-MM-DD]
 */

const fs = require("fs");
const path = require("path");

const DIARY_DIR = path.join(__dirname, "src/diary");
const OUTPUT = path.join(__dirname, "src/_data/diary_links.json");
const API_URL = "https://api.deepseek.com/v1/chat/completions";
const API_KEY = process.env.DEEPSEEK_API_KEY;
const MODEL = "deepseek-chat";
const MAX_RETRIES = 3;
const ONE_DAY_MS = 86400000;
const ENTRY_FILE = /^\d{4}-\d{2}-\d{2}\.md$/;

function die(message) {
	console.error(message);
	process.exit(1);
}

function parse_force(argv) {
	const i = argv.indexOf("--force");

	if (i === -1)
		return null;
	if (!argv[i + 1])
		die("--force needs a date: node suggest_links.js --force 2026-06-21");
	return argv[i + 1];
}

function read_entry(file) {
	const text = fs.readFileSync(path.join(DIARY_DIR, file), "utf8");
	const body = text.replace(/\r\n/g, "\n").replace(/^---[\s\S]*?---\n?/, "").trim();

	return {
		date: path.basename(file, ".md"), body
	};
}

function read_entries() {
	return fs.readdirSync(DIARY_DIR)
		.filter((file) => ENTRY_FILE.test(file))
		.sort()
		.map(read_entry)
		.filter((entry) => entry.body);
}

function load_links() {
	if (!fs.existsSync(OUTPUT))
		return {};
	return JSON.parse(fs.readFileSync(OUTPUT, "utf8"));
}

function save_links(links) {
	fs.writeFileSync(OUTPUT + ".tmp", JSON.stringify(links, null, 2) + "\n");
	fs.renameSync(OUTPUT + ".tmp", OUTPUT);
}

function drop_deleted(links, dates) {
	return Object.fromEntries(Object.entries(links).filter(([date]) => dates.has(date)));
}

function needs_links(date, links, dates, force_date) {
	const picks = links[date];

	if (date === force_date || !picks)
		return true;
	return ![...picks.related, picks.unrelated].every((pick) => dates.has(pick));
}

function day_offset(date, days) {
	return new Date(Date.parse(date) + days * ONE_DAY_MS).toISOString().slice(0, 10);
}

function candidates(entry, entries) {
	const skip = new Set([entry.date, day_offset(entry.date, -1), day_offset(entry.date, 1)]);

	return entries.filter((other) => !skip.has(other.date));
}

function shuffled(array) {
	const copy = array.slice();
 
	for (let i = copy.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[copy[i], copy[j]] = [copy[j], copy[i]];
	}
	return copy;
}

function prompt(entry, others) {
	const list = others.map((other) => `${other.date}:\n${other.body}`).join("\n\n---\n\n");
 
	return `You are analyzing diary entries to find thematic connections.
 
		CURRENT ENTRY (${entry.date}):
		${entry.body}
		 
		AVAILABLE ENTRIES TO LINK TO:
		${list}
		 
		Your task:
		- Pick the 2 entries most thematically related to the current entry
		- Pick 1 entry that provides an interesting contrast/difference
		 
		Constraints:
		- All picks must be from the available entries above
		- Return valid JSON only, no markdown, no explanation
		 
		Return:
		{"related": ["YYYY-MM-DD", "YYYY-MM-DD"], "unrelated": "YYYY-MM-DD"}`;
}

async function ask_deepseek(text) {
	const response = await fetch(API_URL, {
		method: "POST",
		headers: { "Content-Type": "application/json", "Authorization": `Bearer ${API_KEY}` },
		body: JSON.stringify({
			model: MODEL,
			messages: [{ role: "user", content: text }],
			max_tokens: 100,
			temperature: 0.3
		})
	});

	if (!response.ok)
		throw new Error(`HTTP ${response.status}: ${(await response.text()).slice(0, 120)}`);

	const reply = (await response.json()).choices?.[0]?.message?.content || "";
	const json = reply.match(/\{[\s\S]*\}/);

	if (!json)
		throw new Error(`no JSON in reply: ${reply.slice(0, 80)}`);
	return JSON.parse(json[0]);
}

function check_picks(picks, others) {
	const allowed = new Set(others.map((other) => other.date));

	if (!Array.isArray(picks.related) || picks.related.length !== 2)
		throw new Error(`related must be 2 dates, got ${JSON.stringify(picks.related)}`);
	if (typeof picks.unrelated !== "string")
		throw new Error(`unrelated must be 1 date, got ${JSON.stringify(picks.unrelated)}`);

	const dates = [...picks.related, picks.unrelated];
	const unknown = dates.find((date) => !allowed.has(date));

	if (unknown)
		throw new Error(`not an available entry: ${unknown}`);
	if (new Set(dates).size !== 3)
		throw new Error(`picked the same entry twice: ${dates.join(", ")}`);
	return picks;
}

function report(date, attempt, error) {
	console.log(`${date}  try ${attempt}/${MAX_RETRIES} failed: ${error.message}`);
	return null;
}

async function pick_links(entry, entries) {
	const others = candidates(entry, entries);

	for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
		const picks = await ask_deepseek(prompt(entry, shuffled(others)))
			.then((reply) => check_picks(reply, others))
			.catch((error) => report(entry.date, attempt, error));

		if (picks)
			return picks;
	}
	return null;
}

async function link_entry(entry, entries, links) {
	const picks = await pick_links(entry, entries);

	if (!picks)
		return false;

	links[entry.date] = picks;
	save_links(links);
	console.log(`${entry.date}  ${picks.related.join(", ")} | ${picks.unrelated}`);
	return true;
}

async function main() {
	const force_date = parse_force(process.argv);
	const entries = read_entries();
	const dates = new Set(entries.map((entry) => entry.date));

	if (!API_KEY)
		die("DEEPSEEK_API_KEY is not set: export DEEPSEEK_API_KEY=your_key");
	if (entries.length < 3)
		die(`need at least 3 entries, found ${entries.length}`);
	if (force_date && !dates.has(force_date))
		die(`--force: no entry for ${force_date}`);

	const links = drop_deleted(load_links(), dates);
	const todo = entries.filter((entry) => needs_links(entry.date, links, dates, force_date));
	let failed = 0;

	save_links(links);
	for (const entry of todo)
		failed += !(await link_entry(entry, entries, links));

	console.log(`${todo.length - failed} linked, ${failed} failed -> ${OUTPUT}`);
}

main().catch((err) => die(`fatal:, ${err.message}`));
