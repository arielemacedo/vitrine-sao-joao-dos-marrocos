import { Product, Producer } from "../types"

// Regras locais da demonstração; autorização real continua sendo responsabilidade da API.
export function contaProdutoraAutorizada(
  conta: Producer | null,
): conta is Producer {
  return Boolean(conta && !conta.admin && conta.authorized !== false)
}
export function produtoPertenceAConta(
  produto: Product | undefined,
  conta: Producer | null,
): boolean {
  return contaProdutoraAutorizada(conta) && produto?.producerId === conta.id
}
