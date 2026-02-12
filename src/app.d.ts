/// <reference types="@sveltejs/kit" />

declare namespace App {
	interface Locals {
		db: import('better-sqlite3').Database;
	}

	interface PageData {
		settings?: import('$lib/types').AppSettings;
	}
}
