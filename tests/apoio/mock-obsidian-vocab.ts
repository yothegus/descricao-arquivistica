export * from "./mock-obsidian";
export class Modal { app: any; titleEl: any = { setText() {} }; contentEl: any = {}; constructor(app: any) { this.app = app; } open() {} close() {} }
export class SuggestModal<T> extends Modal { static ultima: any = null; limit = 0; emptyStateText = ""; placeholder = ""; setPlaceholder(p: string) { this.placeholder = p; } open() { SuggestModal.ultima = this; } }
export class Setting { constructor(_: any) {} setName() { return this; } setDesc() { return this; } addButton() { return this; } addText() { return this; } addToggle() { return this; } }
