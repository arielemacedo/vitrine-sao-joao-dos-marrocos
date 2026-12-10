import { useEffect, useMemo, useState } from "react"

import { Product } from "../types"

import {
  carregarSacola,
  carregarNomeCliente,
  chaveDaSacola,
  chaveNomeCliente,
  definirQuantidadeNaSacola,
  alterarQuantidadeNaSacola,
  removerItensIndisponiveis,
  obterItensDisponiveis,
  ItensSacola,
} from "../utils/sacola"

import { calcularSubtotal, somarValoresMonetarios } from "../utils/quantidades"

interface EstadoSacola {
  contaId: string | null

  itens: ItensSacola

  nomeCliente: string
}

export function useSacola(
  produtos: Product[],

  aoFalhar: (mensagem: string) => void,
  catalogoConfirmado = true,
) {
  const [estado, setEstado] = useState<EstadoSacola>(() => ({
    contaId: null,

    itens: carregarSacola(null),

    nomeCliente: carregarNomeCliente(null),
  }))

  const porId = useMemo(
    () => new Map(produtos.map((produto) => [produto.id, produto])),

    [produtos],
  )

  const sacola = useMemo(
    () => catalogoConfirmado ? removerItensIndisponiveis(estado.itens, produtos) : estado.itens,

    [estado.itens, produtos, catalogoConfirmado],
  )

  const itens = useMemo(
    () => obterItensDisponiveis(sacola, produtos),

    [sacola, produtos],
  )

  useEffect(() => {
    if (!catalogoConfirmado || sacola === estado.itens) return
    setEstado(atual => atual.contaId === estado.contaId && atual.itens === estado.itens
      ? { ...atual, itens: sacola } : atual)
    aoFalhar("Itens indisponíveis ou de demonstração foram removidos da sacola.")
  }, [catalogoConfirmado, sacola, estado.itens, aoFalhar])

  useEffect(() => {
    try {
      localStorage.setItem(
        chaveDaSacola(estado.contaId),

        JSON.stringify(sacola),
      )
    } catch {
      aoFalhar("Não foi possível salvar a sacola neste navegador.")
    }
  }, [estado.contaId, sacola, aoFalhar])

  useEffect(() => {
    try {
      localStorage.setItem(
        chaveNomeCliente(estado.contaId),

        estado.nomeCliente,
      )
    } catch {
      aoFalhar("Não foi possível salvar seu nome neste navegador.")
    }
  }, [estado.contaId, estado.nomeCliente, aoFalhar])

  const atualizarItens = (atualizar: (itens: ItensSacola) => ItensSacola) =>
    setEstado((atual) => {
      const itens = atualizar(atual.itens)

      return itens === atual.itens ? atual : { ...atual, itens }
    })

  const definirQuantidade = (produtoId: string, quantidade: number) => {
    const produto = porId.get(produtoId)

    if (catalogoConfirmado && produto)
      atualizarItens((itens) =>
        definirQuantidadeNaSacola(itens, produto, quantidade),
      )
  }

  const alterarQuantidade = (produtoId: string, variacao: number) => {
    const produto = porId.get(produtoId)

    if (catalogoConfirmado && produto)
      atualizarItens((itens) =>
        alterarQuantidadeNaSacola(itens, produto, variacao),
      )
  }

  const removerItem = (produtoId: string) =>
    atualizarItens((itens) => {
      if (!(produtoId in itens)) return itens

      const atualizados = { ...itens }

      delete atualizados[produtoId]

      return atualizados
    })

  return {
    sacola,

    nomeCliente: estado.nomeCliente,

    quantidadeItens: itens.length,

    total: somarValoresMonetarios(
      itens.map((item) => calcularSubtotal(item.product.price, item.quantity)),
    ),

    definirQuantidade,

    alterarQuantidade,

    removerItem,

    adicionarItem(produtoId: string) {
      const produto = porId.get(produtoId)

      if (!catalogoConfirmado || !produto || produto.status !== "Ativo") return false

      atualizarItens((itens) =>
        definirQuantidadeNaSacola(
          itens,

          produto,

          Math.min(999, (itens[produtoId] || 0) + 1),
        ),
      )

      return true
    },

    limparSacola() {
      atualizarItens(() => ({}))
    },

    setNomeCliente(nomeCliente: string) {
      setEstado((atual) => ({ ...atual, nomeCliente }))
    },

    trocarConta(contaId: string | null) {
      setEstado({
        contaId,

        itens: carregarSacola(contaId),

        nomeCliente: carregarNomeCliente(contaId),
      })
    },
  }
}
