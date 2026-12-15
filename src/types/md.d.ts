// src/types/md.d.ts
// Arquivos .md importados como texto pelo esbuild (loader ".md": "text").
declare module "*.md" {
	const conteudo: string;
	export default conteudo;
}
