/**
 * Decode a Claude project directory name back to a filesystem path.
 * e.g. `-Users-john-Sites-project` → `/Users/john/Sites/project`
 */
export function decodeProjectPath(dirName: string): string {
	if (!dirName.startsWith('-')) return dirName;
	return dirName.replace(/-/g, '/');
}

/**
 * Get a short display name from a full project path.
 * e.g. `/Users/john/Sites/my-project` → `my-project`
 */
export function getProjectShortName(path: string): string {
	if (!path) return 'unknown';
	const parts = path.replace(/\/+$/, '').split('/');
	return parts[parts.length - 1] || 'unknown';
}
