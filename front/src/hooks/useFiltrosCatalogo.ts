import { useEffect, useMemo, useRef, useState } from "react"
import { Product, Producer, ProductCategory } from "../types"
import {
  filtrarProdutos,
  ordenarProdutos,
  OrdemProdutos,
} from "../utils/catalogo"

export function useFiltrosCatalogo(
  produtos: Product[],
  produtores: Producer[],
) {
  const [categorias, setCategorias] = useState<ProductCategory[]>([])
  const [busca, setBusca] = useState("")
  const [precoMinimo, setPrecoMinimo] = useState("")
  const [precoMaximo, setPrecoMaximo] = useState("")
  const [ordem, setOrdem] = useState<OrdemProdutos>("recent")
  const [aberto, setAberto] = useState(false)
  const refPainel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!aberto) return
    const fecharAoClicarFora = (evento: PointerEvent) => {
      if (!refPainel.current?.contains(evento.target as Node)) setAberto(false)
    }
    const fecharComEscape = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") {
        setAberto(false)
        refPainel.current
          ?.querySelector<HTMLButtonElement>(".filter-toggle")
          ?.focus()
      }
    }
    document.addEventListener("pointerdown", fecharAoClicarFora)
    document.addEventListener("keydown", fecharComEscape)
    return () => {
      document.removeEventListener("pointerdown", fecharAoClicarFora)
      document.removeEventListener("keydown", fecharComEscape)
    }
  }, [aberto])
  const filtrados = useMemo(
    () =>
      filtrarProdutos(produtos, produtores, {
        categorias,
        busca,
        precoMinimo,
        precoMaximo,
      }),
    [produtos, produtores, categorias, busca, precoMinimo, precoMaximo],
  )
  const produtosOrdenados = useMemo(
    () => ordenarProdutos(filtrados, ordem),
    [filtrados, ordem],
  )
  const limparPreco = () => {
    setPrecoMinimo("")
    setPrecoMaximo("")
  }
  return {
    categorias,
    busca,
    setBusca,
    precoMinimo,
    setPrecoMinimo,
    precoMaximo,
    setPrecoMaximo,
    ordem,
    setOrdem,
    aberto,
    setAberto,
    refPainel,
    produtosOrdenados,
    limparPreco,
    alternarCategoria(categoria: "Todos" | ProductCategory) {
      setCategorias((atuais) =>
        categoria === "Todos"
          ? []
          : atuais.includes(categoria)
            ? atuais.filter((item) => item !== categoria)
            : [...atuais, categoria],
      )
    },
    limparFiltros() {
      setCategorias([])
      setBusca("")
      limparPreco()
    },
  }
}
