export * from "./mock-obsidian";
export class ItemView { app: any; contentEl: HTMLElement; leaf: any; constructor(leaf: any) { this.leaf = leaf; this.app = leaf.app; this.contentEl = document.createElement("div"); } registerEvent(_: any) {} limpezas: (() => void)[] = []; register(f: () => void) { this.limpezas.push(f); } }
export class WorkspaceLeaf {}
export const Keymap = { isModEvent: (e: any) => (e && e.ctrlKey ? "tab" : false) };
export function getIconIds() { return ["lucide-folder-tree", "lucide-chevron-down", "lucide-chevron-right", "lucide-chevrons-up-down", "lucide-chevrons-down-up"]; }
export const icones: string[] = [];
export function setIcon(el: HTMLElement, id: string) { icones.push(id); el.setAttribute("data-icone", id); }
export class FuzzySuggestModal<T> { app: any; placeholder = ""; constructor(app: any) { this.app = app; } setPlaceholder(p: string) { this.placeholder = p; } open() {} }
