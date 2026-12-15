// tests/apoio/data-fixa.cjs
// Relógio fixo (15/12/2026, 12h UTC): as saídas de referência não mudam com o dia em que os testes rodam.
const Real = Date;
const FIXO = Real.UTC(2026, 11, 15, 12, 0, 0);
class DataFixa extends Real {
	constructor(...args) {
		if (args.length === 0) super(FIXO);
		else super(...args);
	}
	static now() {
		return FIXO;
	}
}
globalThis.Date = DataFixa;
