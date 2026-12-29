// Offline design example. Reads only the schema and the JSON files named on the command line.
import { readFileSync } from "node:fs";
import { z } from "zod";

function read(file) {
	return JSON.parse(readFileSync(file, "utf8"));
}

const schema = z.fromJSONSchema(
	read(new URL("./pack.schema.json", import.meta.url)),
);

function check(pack) {
	const issues = [];
	const flag = (path, message) => issues.push({ path, message });
	for (const key of ["modes", "collections", "activities"]) {
		const seen = new Set();
		for (const { id } of pack[key]) {
			if (seen.has(id)) flag(key, `Duplicate id ${id}`);
			seen.add(id);
		}
	}

	const modes = new Map(pack.modes.map((mode) => [mode.id, mode.behavior]));
	const ids = new Set(pack.activities.map((a) => a.id));
	const placed = new Set();
	for (const collection of pack.collections) {
		const path = `collections.${collection.id}.items`;
		if (new Set(collection.items).size !== collection.items.length)
			flag(path, "Duplicate activity in collection");
		for (const id of collection.items) {
			if (!ids.has(id)) flag(path, `Unknown activity ${id}`);
			placed.add(id);
		}
	}

	if (pack.freeTalk && !ids.has(pack.freeTalk))
		flag("freeTalk", "Unknown activity");

	for (const a of pack.activities) {
		const path = `activities.${a.id}`;
		const behavior = modes.get(a.mode);
		if (!behavior) {
			flag(`${path}.mode`, `Unknown mode ${a.mode}`);
			continue;
		}
		if (a.id === pack.freeTalk) {
			if (
				behavior !== "conversation" ||
				a.level !== "any" ||
				a.minutes !== undefined
			)
				flag(path, "Free talk needs an untimed conversation at any level");
		} else {
			if (!placed.has(a.id)) flag(path, "No collection contains this activity");
			if (!a.minutes || a.level === "any")
				flag(path, "Give a time estimate and a CEFR level");
		}
		if (Boolean(a.roles) !== (behavior === "scene" || behavior === "interview"))
			flag(
				`${path}.roles`,
				"Roles belong on scenes and interviews only, and both need them",
			);
		if (a.twist && behavior !== "scene")
			flag(`${path}.twist`, "Only scenes can have a complication");
		if (Boolean(a.motion) !== (behavior === "debate"))
			flag(
				`${path}.motion`,
				"Exactly one motion per debate and none elsewhere",
			);
		if (Boolean(a.questions) !== (behavior === "interview"))
			flag(`${path}.questions`, "Only interviews need a question sequence");
	}
	return issues;
}

const files = process.argv.slice(2);
if (!files.length)
	files.push(
		...["core.json", "support.json"].map(
			(name) => new URL(name, import.meta.url),
		),
	);
const ids = new Set();
let freeTalk;
for (const file of files) {
	try {
		const pack = schema.parse(read(file));
		const issues = check(pack);
		if (ids.has(pack.id))
			issues.push({ path: "id", message: "Duplicate pack" });
		ids.add(pack.id);
		if (pack.freeTalk) {
			if (freeTalk)
				issues.push({
					path: "freeTalk",
					message: `Already provided by ${freeTalk}`,
				});
			freeTalk = pack.id;
		}
		if (issues.length) {
			console.error(JSON.stringify({ file: String(file), issues }));
			process.exitCode = 1;
		} else {
			console.log(
				JSON.stringify({
					pack: pack.id,
					revision: pack.revision,
					modes: pack.modes.length,
					collections: pack.collections.length,
					activities: pack.activities.length,
				}),
			);
		}
	} catch (error) {
		console.error(
			JSON.stringify({
				file: String(file),
				issues: error.issues ?? [{ message: error.message }],
			}),
		);
		process.exitCode = 1;
	}
}
