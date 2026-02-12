import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [tailwindcss(), sveltekit()],
	build: {
		rollupOptions: {
			external: ['better-sqlite3']
		}
	},
	server: {
		fs: {
			allow: ['ccm-data']
		}
	},
	ssr: {
		external: ['better-sqlite3']
	}
});
