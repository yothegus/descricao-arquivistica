export class TFile { constructor(public path: string) {} get name() { return this.path.split("/").pop()!; } get basename() { return this.path.split("/").pop()!.replace(/\.md$/, ""); } get extension() { return this.path.split(".").pop() ?? ""; } }
export class Notice { static ultimas: string[] = []; constructor(m: string) { Notice.ultimas.push(m); } }
export function normalizePath(p: string) { return p.replace(/\\/g, "/").replace(/\/+/g, "/").replace(/^\/|\/$/g, ""); }
export class Plugin { cmds: any[] = []; constructor(public app: any) {} addCommand(c: any) { this.cmds.push(c); return c; } }
export type App = any;
// Versão simulada do Obsidian. O padrão é a mínima do manifest: quem usa API mais nova precisa se proteger.
let versaoApi = "1.7.2";
export function definirVersaoApi(v: string) { versaoApi = v; }
export function requireApiVersion(v: string) { const [a, b] = [versaoApi, v].map((x) => x.split(".").map(Number)); for (let i = 0; i < 3; i++) if (a![i] !== b![i]) return a![i]! > b![i]!; return true; }
export function parseLinktext(t: string) { const i = t.indexOf("#"); return i < 0 ? { path: t, subpath: "" } : { path: t.slice(0, i), subpath: t.slice(i) }; }
export class MarkdownView {}
export function debounce(cb: any) { const f: any = (...a: any[]) => cb(...a); f.cancel = () => {}; return f; }
