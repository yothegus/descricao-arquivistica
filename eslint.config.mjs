// eslint.config.mjs
import { defineConfig, globalIgnores } from "eslint/config";
import obsidianmd from "eslint-plugin-obsidianmd";

// Regras oficiais do Obsidian (as mesmas da revisão automática do diretório da comunidade).
export default defineConfig([
	// Testes, scripts de desenvolvimento e o cofre de exemplo ficam fora: não vão para o plugin.
	globalIgnores(["node_modules", "main.js", "esbuild.config.mjs", "tests", "scripts", ".testes", "exemplo", "docs"]),
	...obsidianmd.configs.recommended,
	{
		languageOptions: {
			parserOptions: {
				projectService: {
					allowDefaultProject: ["eslint.config.*"],
				},
			},
		},
	},
]);
