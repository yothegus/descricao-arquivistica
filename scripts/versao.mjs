// scripts/versao.mjs
// Chamado por "npm version": leva a versão do package.json para manifest.json e versions.json.
import { readFileSync, writeFileSync } from "node:fs";

const versao = process.env.npm_package_version;
if (versao === undefined || !/^\d+\.\d+\.\d+$/.test(versao)) {
	console.error("Rode por meio de npm version <x.y.z>.");
	process.exit(1);
}
const manifesto = JSON.parse(readFileSync("manifest.json", "utf8"));
manifesto.version = versao;
writeFileSync("manifest.json", `${JSON.stringify(manifesto, null, "\t")}\n`);
const versoes = JSON.parse(readFileSync("versions.json", "utf8"));
versoes[versao] = manifesto.minAppVersion;
writeFileSync("versions.json", `${JSON.stringify(versoes, null, "\t")}\n`);
console.log(`manifest.json e versions.json em ${versao} (Obsidian ${manifesto.minAppVersion} ou mais novo).`);
