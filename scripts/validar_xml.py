"""Valida os XML gerados pelos testes contra a DTD da EAD 2002 e o esquema EAC-CPF 2010.

Uso: python -I scripts/validar_xml.py <ead.dtd> <cpf.xsd> <pasta>
Os arquivos ead-*.xml são validados pela DTD; os demais, pelo esquema. Requer lxml.
Nada é baixado: a DTD e o esquema são lidos dos caminhos informados.
"""
import os
import sys

from lxml import etree


def main() -> int:
    if len(sys.argv) != 4:
        print(__doc__)
        return 2
    dtd = etree.DTD(sys.argv[1])
    xsd = etree.XMLSchema(etree.parse(sys.argv[2]))
    leitor = etree.XMLParser(load_dtd=False, no_network=True, resolve_entities=False)
    total = 0
    invalidos = 0
    for raiz, _, nomes in os.walk(sys.argv[3]):
        for nome in sorted(n for n in nomes if n.endswith(".xml")):
            caminho = os.path.join(raiz, nome)
            with open(caminho, "rb") as f:
                bruto = f.read()
            total += 1
            if not bruto.startswith(b'<?xml version="1.0" encoding="UTF-8"?>'):
                print("INVÁLIDO", caminho, "sem declaração XML UTF-8")
                invalidos += 1
                continue
            doc = etree.fromstring(bruto, leitor)
            validador = dtd if nome.startswith("ead") else xsd
            if validador.validate(doc):
                print("VÁLIDO  ", caminho)
            else:
                invalidos += 1
                print("INVÁLIDO", caminho)
                for erro in list(validador.error_log)[:10]:
                    print("   ", erro.line, erro.message)
    print(f"{total - invalidos} de {total} arquivos válidos.")
    return 0 if total > 0 and invalidos == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
