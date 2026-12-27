/**
 * Translates the English locale files into every other supported language.
 *
 * Usage, from packages/i18n (OPENAI_API_KEY must be set):
 *   pnpm translate               # translate new and changed strings
 *   pnpm translate uk pl         # only these languages
 *   pnpm translate uk --force    # retranslate everything, replacing hand edits
 *
 * Keys that no longer exist in English are removed from the other languages.
 */

import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const LOCALES_DIR = path.join(
	path.dirname(fileURLToPath(import.meta.url)),
	"../src/locales",
);

/**
 * One file per language, recording a hash of the English text behind each
 * translation. When the English changes, the hash no longer matches and the
 * string is translated again. Kept out of src/locales, where Vite would bundle it.
 */
const SOURCES_DIR = path.join(LOCALES_DIR, "../../translated-from");

const MODEL = "gpt-6.2-sol";
const REASONING_EFFORT = "medium";
const KEYS_PER_REQUEST = 80;
const MAX_ATTEMPTS = 3;

/** Language name and the form of address the existing translations use. */
const TARGET_LANGUAGES: Record<string, string> = {
	uk: "Ukrainian, addressing the user as «ви» (lowercase)",
	fr: "French, addressing the user as « vous »",
	es: "Spanish, neutral across regions, addressing the user as «tú»",
	de: "German, addressing the user as „Sie“",
	pt: "Brazilian Portuguese, addressing the user as “você”",
	it: "Italian, addressing the user as «tu»",
	pl: "Polish, addressing the user informally as „ty”, avoiding gendered past-tense forms",
	ja: "Japanese, in polite です/ます style",
	ko: "Korean, in polite 해요/합니다 style",
	zh: "Simplified Chinese (Mainland China)",
	ar: "Modern Standard Arabic, using gender-neutral phrasing where natural",
	hi: "Hindi, addressing the user as «आप»",
	tr: "Turkish, addressing the user as “siz”",
};

type LocaleValue = string | string[];
type LocaleTree = { [key: string]: LocaleValue | LocaleTree };

/** Locale file name -> key -> hash of the English text. */
type Sources = Record<string, Record<string, string>>;

type Entry = {
	source: LocaleValue;
	/** Set for plural forms: numbers that select this form in the target language. */
	usedForCounts?: number[];
};

function readJson<T extends object>(
	filePath: string,
): T | Record<string, never> {
	if (!fs.existsSync(filePath)) return {};
	return JSON.parse(fs.readFileSync(filePath, "utf-8")) as T;
}

function writeJson(filePath: string, content: object) {
	fs.mkdirSync(path.dirname(filePath), { recursive: true });
	fs.writeFileSync(filePath, `${JSON.stringify(content, null, "\t")}\n`);
}

function readLocale(lang: string, file: string): LocaleTree {
	return readJson<LocaleTree>(path.join(LOCALES_DIR, lang, file));
}

function hashSource(source: LocaleValue): string {
	return createHash("sha256")
		.update(JSON.stringify(source))
		.digest("hex")
		.slice(0, 8);
}

function flatten(tree: LocaleTree, prefix = ""): Map<string, LocaleValue> {
	const flat = new Map<string, LocaleValue>();
	for (const [key, value] of Object.entries(tree)) {
		if (typeof value === "string" || Array.isArray(value)) {
			flat.set(prefix + key, value);
		} else {
			for (const [childKey, child] of flatten(value, `${prefix}${key}.`)) {
				flat.set(childKey, child);
			}
		}
	}
	return flat;
}

function setValue(tree: LocaleTree, keyPath: string, value: LocaleValue) {
	const parts = keyPath.split(".");
	const leaf = parts.pop() as string;
	let node = tree;
	for (const part of parts) {
		const child = node[part];
		if (typeof child === "object" && !Array.isArray(child)) {
			node = child;
		} else {
			const created: LocaleTree = {};
			node[part] = created;
			node = created;
		}
	}
	node[leaf] = value;
}

/** Whole numbers, plus the fractions and millions some languages treat apart. */
const PLURAL_SAMPLES = [
	...Array.from({ length: 201 }, (_, n) => n),
	1.5,
	2.5,
	1_000_000,
	2_000_000,
];

/**
 * Lists what a language needs. English has two plural forms, but i18next looks
 * up the target language's own (Ukrainian: one/few/many/other) and shows
 * English when one is absent, so each plural is expanded to those forms.
 */
function buildEntries(
	english: Map<string, LocaleValue>,
	lang: string,
): Map<string, Entry> {
	const rules = new Intl.PluralRules(lang);
	const categories = rules.resolvedOptions().pluralCategories;
	const entries = new Map<string, Entry>();

	for (const [key, source] of english) {
		const base = key.replace(/_(one|other)$/, "");
		const one = english.get(`${base}_one`);
		const other = english.get(`${base}_other`);
		if (base === key || one === undefined || other === undefined) {
			entries.set(key, { source });
			continue;
		}
		for (const category of categories) {
			entries.set(`${base}_${category}`, {
				source: category === "one" ? one : other,
				usedForCounts: PLURAL_SAMPLES.filter(
					(n) => rules.select(n) === category,
				),
			});
		}
	}
	return entries;
}

/** Interpolations, <tags> and $t() references, which must survive translation. */
function tokens(text: string): string[] {
	return (text.match(/\{\{.+?\}\}|<\/?\w+\s*\/?>|\$t\(.+?\)/g) ?? []).sort();
}

/** Returns what is wrong with a translation, or null if it can be saved. */
function findProblem(entry: Entry, translated: unknown): string | null {
	const source = [entry.source].flat();
	const result = [translated].flat();
	if (
		Array.isArray(entry.source) !== Array.isArray(translated) ||
		source.length !== result.length
	) {
		return `expected ${source.length} item(s) in the same shape as the source`;
	}
	for (const [index, text] of result.entries()) {
		const original = source[index] ?? "";
		if (typeof text !== "string" || (original.trim() && !text.trim())) {
			return "translation is empty";
		}
		let expected = tokens(original);
		let actual = tokens(text);
		if (entry.usedForCounts) {
			// "one" may be written out only where it never also means 21, 31...
			if (entry.usedForCounts.length > 1 && !actual.includes("{{count}}")) {
				return "must contain {{count}}, because this form covers several numbers";
			}
			expected = expected.filter((token) => token !== "{{count}}");
			actual = actual.filter((token) => token !== "{{count}}");
		}
		if (expected.join() !== actual.join()) {
			return `placeholders/tags must be exactly [${expected.join(" ")}], got [${actual.join(" ")}]`;
		}
	}
	return null;
}

function buildPrompt(lang: string): string {
	return `You are a senior software localizer and a native speaker of the target language.
Localize UI strings of English.now, a web app where people learn English with lessons, vocabulary reviews, pronunciation practice and live conversations with an AI tutor.

Target: ${TARGET_LANGUAGES[lang]}.

- Write what a native product writer would write, not a word-for-word translation. Prefer short, idiomatic wording: most strings are buttons, labels and short messages in tight spaces.
- The key path tells you where a string appears. Use it to choose between meanings and between a button (action) and a label (noun).
- Use the same term for the same concept throughout.
- Do not translate English.now, other product and company names, or CEFR levels (A1-C2).
- Keep English words or sentences that are quoted as learning material in English.
- Copy {{placeholders}}, <tags> and $t(...) exactly. Move them wherever the grammar needs, and make the sentence work for any value.
- Use the target language's own punctuation, quotation marks and capitalization, not English title case.
- "usedForCounts" marks a plural form and gives numbers that select it. Inflect for those numbers and include {{count}}. You may leave {{count}} out only if exactly one number is listed.
- "problem" says why your previous answer for that key was rejected. Fix it.`;
}

async function requestTranslations(
	lang: string,
	entries: [string, Entry][],
	problems: Map<string, string>,
): Promise<Record<string, unknown>> {
	const input = Object.fromEntries(
		entries.map(([key, { source, usedForCounts }]) => [
			key,
			{
				english: source,
				usedForCounts: usedForCounts?.slice(0, 6),
				problem: problems.get(key),
			},
		]),
	);
	const response = await fetch("https://api.openai.com/v1/chat/completions", {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
		},
		body: JSON.stringify({
			model: MODEL,
			reasoning_effort: REASONING_EFFORT,
			messages: [
				{ role: "system", content: buildPrompt(lang) },
				{ role: "user", content: JSON.stringify(input, null, 2) },
			],
			response_format: {
				type: "json_schema",
				json_schema: {
					name: "translations",
					strict: true,
					schema: {
						type: "object",
						properties: Object.fromEntries(
							entries.map(([key, { source }]) => [
								key,
								Array.isArray(source)
									? { type: "array", items: { type: "string" } }
									: { type: "string" },
							]),
						),
						required: entries.map(([key]) => key),
						additionalProperties: false,
					},
				},
			},
		}),
	});

	if (!response.ok) {
		const message = `OpenAI API error ${response.status}: ${await response.text()}`;
		const retryable = response.status === 429 || response.status >= 500;
		throw new Error(message, { cause: retryable ? "retryable" : "fatal" });
	}

	const data = (await response.json()) as {
		choices: { finish_reason: string; message: { content: string | null } }[];
	};
	const choice = data.choices[0];
	if (choice?.finish_reason !== "stop" || !choice.message.content) {
		throw new Error(`Incomplete response (${choice?.finish_reason})`);
	}
	return JSON.parse(choice.message.content) as Record<string, unknown>;
}

/** Translates one batch, asking again only for the strings that fail checks. */
async function translateBatch(
	lang: string,
	batch: [string, Entry][],
): Promise<{
	translated: Map<string, LocaleValue>;
	problems: Map<string, string>;
}> {
	const translated = new Map<string, LocaleValue>();
	let problems = new Map<string, string>();

	for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
		const pending = batch.filter(([key]) => !translated.has(key));
		let result: Record<string, unknown>;
		try {
			result = await requestTranslations(lang, pending, problems);
		} catch (error) {
			const fatal = error instanceof Error && error.cause === "fatal";
			if (fatal || attempt === MAX_ATTEMPTS) throw error;
			await new Promise((resolve) => setTimeout(resolve, 5_000 * attempt));
			continue;
		}
		problems = new Map();
		for (const [key, entry] of pending) {
			const problem = findProblem(entry, result[key]);
			if (problem) problems.set(key, problem);
			else translated.set(key, result[key] as LocaleValue);
		}
		if (problems.size === 0) break;
	}
	return { translated, problems };
}

/** Returns how many strings could not be translated. */
async function translateLanguage(
	lang: string,
	files: string[],
	force: boolean,
): Promise<number> {
	let failed = 0;
	const sourcesPath = path.join(SOURCES_DIR, `${lang}.json`);
	const sources: Sources = readJson<Sources>(sourcesPath);

	for (const file of files) {
		const entries = buildEntries(flatten(readLocale("en", file)), lang);
		const existing = flatten(readLocale(lang, file));
		const recorded = sources[file] ?? {};
		const finished = new Map<string, { value: LocaleValue; hash: string }>();
		const pending: [string, Entry][] = [];

		for (const [key, entry] of entries) {
			const hash = hashSource(entry.source);
			const value = existing.get(key);
			// A translation added by hand has no record yet and counts as current.
			const recordedHash = recorded[key] ?? hash;
			if (value !== undefined) finished.set(key, { value, hash: recordedHash });
			if (force || value === undefined || recordedHash !== hash) {
				pending.push([key, entry]);
			}
		}

		// Rebuilt in English key order, which also drops keys English no longer has.
		const save = () => {
			const tree: LocaleTree = {};
			const hashes: Record<string, string> = {};
			for (const key of entries.keys()) {
				const item = finished.get(key);
				if (!item) continue;
				setValue(tree, key, item.value);
				hashes[key] = item.hash;
			}
			writeJson(path.join(LOCALES_DIR, lang, file), tree);
			sources[file] = hashes;
			writeJson(sourcesPath, sources);
		};
		save();

		if (pending.length === 0) {
			console.log(`✓ ${lang}/${file} up to date`);
			continue;
		}

		console.log(`… ${lang}/${file} translating ${pending.length} strings`);
		for (let i = 0; i < pending.length; i += KEYS_PER_REQUEST) {
			const batch = pending.slice(i, i + KEYS_PER_REQUEST);
			const { translated, problems } = await translateBatch(lang, batch);
			for (const [key, entry] of batch) {
				const value = translated.get(key);
				if (value === undefined) continue;
				finished.set(key, { value, hash: hashSource(entry.source) });
			}
			// Save after every batch so an interrupted run can pick up from here.
			save();

			for (const [key, problem] of problems) {
				console.error(`✗ ${lang}/${file} ${key} skipped: ${problem}`);
			}
			failed += problems.size;
		}
		console.log(`✓ ${lang}/${file} saved`);
	}
	return failed;
}

async function main() {
	const args = process.argv.slice(2);
	const force = args.includes("--force");
	const requested = args.filter((arg) => arg !== "--force");
	const unknown = requested.filter((lang) => !(lang in TARGET_LANGUAGES));
	if (unknown.length > 0) {
		throw new Error(`Unknown language or option: ${unknown.join(", ")}`);
	}
	if (!process.env.OPENAI_API_KEY) {
		throw new Error("OPENAI_API_KEY environment variable is required");
	}

	const files = fs
		.readdirSync(path.join(LOCALES_DIR, "en"))
		.filter((file) => file.endsWith(".json"));
	const languages =
		requested.length > 0 ? requested : Object.keys(TARGET_LANGUAGES);
	const failures = await Promise.all(
		languages.map((lang) => translateLanguage(lang, files, force)),
	);

	const failed = failures.reduce((sum, count) => sum + count, 0);
	if (failed > 0) {
		throw new Error(`${failed} strings were skipped. Run again to retry them.`);
	}
}

main().catch((error) => {
	console.error(error instanceof Error ? error.message : error);
	process.exit(1);
});
