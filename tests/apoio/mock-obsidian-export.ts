export * from "./mock-obsidian";
export class FuzzySuggestModal<T> {
  static ultima: any = null;
  app: any; placeholder = "";
  constructor(app: any) { this.app = app; }
  setPlaceholder(p: string) { this.placeholder = p; }
  open() { FuzzySuggestModal.ultima = this; }
}
