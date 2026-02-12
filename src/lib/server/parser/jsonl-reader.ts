import { createReadStream, readFileSync } from 'fs';
import { createInterface } from 'readline';

/**
 * Stream-read a JSONL file, yielding one parsed JSON object per line.
 * Skips blank lines and malformed JSON (logs a warning).
 */
export async function* readJsonlFile(filePath: string): AsyncGenerator<unknown> {
	const stream = createReadStream(filePath, { encoding: 'utf-8' });
	const rl = createInterface({ input: stream, crlfDelay: Infinity });

	let lineNum = 0;
	for await (const line of rl) {
		lineNum++;
		const trimmed = line.trim();
		if (!trimmed) continue;

		try {
			yield JSON.parse(trimmed);
		} catch {
			console.warn(`[jsonl-reader] Malformed JSON at ${filePath}:${lineNum}, skipping`);
		}
	}
}

/**
 * Synchronously read an entire JSONL file into an array.
 * Suitable for smaller files. Skips malformed lines.
 */
export function readJsonlFileSync(filePath: string): unknown[] {
	const content = readFileSync(filePath, 'utf-8');
	const results: unknown[] = [];

	const lines = content.split('\n');
	for (let i = 0; i < lines.length; i++) {
		const trimmed = lines[i].trim();
		if (!trimmed) continue;

		try {
			results.push(JSON.parse(trimmed));
		} catch {
			console.warn(`[jsonl-reader] Malformed JSON at ${filePath}:${i + 1}, skipping`);
		}
	}

	return results;
}
