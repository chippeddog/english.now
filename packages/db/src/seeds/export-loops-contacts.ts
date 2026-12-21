import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { asc, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { user } from "../schema/auth";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../../../..");

dotenv.config({
	path: path.resolve(repoRoot, "apps/server/.env"),
});

// Loops v1 contact string properties are limited to 500 characters.
const LOOPS_MAX_STRING_LENGTH = 500;
const CSV_HEADERS = [
	"email",
	"userId",
	"firstName",
	"lastName",
	"source",
] as const;

function truncateLoopsString(value: string): string {
	return value.length > LOOPS_MAX_STRING_LENGTH
		? value.slice(0, LOOPS_MAX_STRING_LENGTH)
		: value;
}

function splitName(name: string | null | undefined): {
	firstName: string;
	lastName: string;
} {
	const normalized = name?.trim().replace(/\s+/g, " ");
	if (!normalized) {
		return { firstName: "", lastName: "" };
	}

	const firstSpace = normalized.indexOf(" ");
	if (firstSpace === -1) {
		return {
			firstName: truncateLoopsString(normalized),
			lastName: "",
		};
	}

	return {
		firstName: truncateLoopsString(normalized.slice(0, firstSpace)),
		lastName: truncateLoopsString(normalized.slice(firstSpace + 1)),
	};
}

function escapeCsvCell(value: string): string {
	if (/[",\r\n]/.test(value)) {
		return `"${value.replaceAll('"', '""')}"`;
	}
	return value;
}

function parseArgs(argv: string[]) {
	let includeUnverified = false;
	let source = "signup";
	let outputPath: string | undefined;

	for (const arg of argv) {
		if (arg === "--include-unverified") {
			includeUnverified = true;
		} else if (arg.startsWith("--source=")) {
			const value = arg.slice("--source=".length).trim();
			if (value) {
				source = truncateLoopsString(value);
			}
		} else if (arg.startsWith("--out=")) {
			const value = arg.slice("--out=".length).trim();
			if (value) {
				outputPath = path.resolve(process.cwd(), value);
			}
		}
	}

	const defaultFilename = includeUnverified
		? "loops-contacts-all.csv"
		: "loops-contacts-verified.csv";

	return {
		includeUnverified,
		source,
		outputPath: outputPath ?? path.resolve(repoRoot, "tmp", defaultFilename),
	};
}

async function exportLoopsContacts() {
	const databaseUrl = process.env.DATABASE_URL;
	if (!databaseUrl) {
		throw new Error("DATABASE_URL is required to export Loops contacts.");
	}

	const { includeUnverified, source, outputPath } = parseArgs(
		process.argv.slice(2),
	);

	const db = drizzle(databaseUrl);
	const baseQuery = db
		.select({
			id: user.id,
			email: user.email,
			name: user.name,
			emailVerified: user.emailVerified,
		})
		.from(user);

	const rows = includeUnverified
		? await baseQuery.orderBy(asc(user.createdAt), asc(user.id))
		: await baseQuery
				.where(eq(user.emailVerified, true))
				.orderBy(asc(user.createdAt), asc(user.id));

	const seenEmails = new Set<string>();
	const csvLines: string[] = [CSV_HEADERS.join(",")];
	let exportedCount = 0;
	let skippedDuplicates = 0;
	let missingNameCount = 0;

	for (const row of rows) {
		const email = row.email.trim().toLowerCase();
		if (!email) continue;

		if (seenEmails.has(email)) {
			skippedDuplicates += 1;
			continue;
		}
		seenEmails.add(email);

		const { firstName, lastName } = splitName(row.name);
		if (!firstName) {
			missingNameCount += 1;
		}

		csvLines.push(
			[email, row.id, firstName, lastName, source].map(escapeCsvCell).join(","),
		);
		exportedCount += 1;
	}

	await mkdir(path.dirname(outputPath), { recursive: true });
	await writeFile(outputPath, `${csvLines.join("\n")}\n`, "utf8");

	console.log(
		`[loops-export] Exported ${exportedCount} ${includeUnverified ? "total" : "verified"} users to ${outputPath}`,
	);
	if (skippedDuplicates > 0) {
		console.log(
			`[loops-export] Skipped ${skippedDuplicates} case-duplicate email(s).`,
		);
	}
	if (missingNameCount > 0) {
		console.log(
			`[loops-export] Note: ${missingNameCount} user(s) have no firstName.`,
		);
	}
	console.log(
		"[loops-export] Upload via Loops -> Audience -> Import -> CSV with 'Trigger workflows' OFF so existing users don't receive the Welcome workflow email.",
	);
}

exportLoopsContacts()
	.catch((error) => {
		console.error("[loops-export] Failed:", error);
		process.exit(1);
	})
	.finally(() => {
		process.exit(0);
	});
