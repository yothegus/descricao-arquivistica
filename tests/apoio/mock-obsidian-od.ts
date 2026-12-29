export * from "./mock-obsidian-guia";
export class Component {
  filhos: Component[] = []; eventos: any[] = []; carregado = false; descarregados = 0;
  load() { this.carregado = true; (this as any).onload?.(); }
  unload() { this.limpezas.forEach((f) => f()); this.filhos.forEach((f) => f.unload()); this.carregado = false; Component.descarregados++; }
  static descarregados = 0;
  addChild<T extends Component>(c: T): T { this.filhos.push(c); c.load(); return c; }
  removeChild(c: Component) { this.filhos = this.filhos.filter((x) => x !== c); c.unload(); }
  registerEvent(e: any) { this.eventos.push(e); }
  limpezas: any[] = []; register(f: any) { this.limpezas.push(f); }
}
export class MarkdownRenderChild extends Component { containerEl: HTMLElement; constructor(el: HTMLElement) { super(); this.containerEl = el; } }
export const Platform = { isDesktopApp: true, resourcePathPrefix: "app://abc123/" };
export const renderizados: string[] = [];
export const MarkdownRenderer = {
  async render(_app: any, md: string, el: HTMLElement, _origem: string, _dono: any) {
    renderizados.push(md);
    const m = /^\[(.*)\]\((?:<(.*)>|(.*))\)$/.exec(md)!;
    const p = el.ownerDocument.createElement("p"); const a = el.ownerDocument.createElement("a");
    a.className = "external-link"; a.textContent = m[1]!.replace(/\\([\\[\]])/g, "$1"); a.setAttribute("href", (m[2] ?? m[3])!); p.appendChild(a); el.appendChild(p);
  },
};
export class Plugin { app: any; comandos: any[] = []; blocos: Record<string, any> = {}; constructor(app: any) { this.app = app; }
  addCommand(c: any) { this.comandos.push(c); return c; } registerMarkdownCodeBlockProcessor(l: string, f: any) { this.blocos[l] = f; } registerEvent() {} register() {} }
