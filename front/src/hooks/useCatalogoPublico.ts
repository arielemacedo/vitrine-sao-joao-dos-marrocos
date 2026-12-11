import { useEffect, useMemo, useState } from "react"
import { Product, Producer } from "../types"
import { carregarCatalogo } from "../services/catalogo"

interface EstadoCatalogo {
  activeProducts: Product[]
  publicProducers: Producer[]
  carregando: boolean
  carregado: boolean
  erro: string
}
export function useCatalogoPublico() {
  const [estado, setEstado] = useState<EstadoCatalogo>({ activeProducts: [], publicProducers: [], carregando: true, carregado: false, erro: "" })
  const [revisao, setRevisao] = useState(0)
  /**
   * Com o catálogo já na tela, a atualização é silenciosa: os cards continuam
   * visíveis e só são trocados quando a nova lista chega. O aviso de
   * carregamento aparece apenas na primeira carga ou ao tentar de novo após erro.
   * Preço e disponibilidade são revalidados pelo backend no envio do pedido.
   */
  const recarregar = () => {
    setEstado(atual => atual.carregado ? atual : { ...atual, carregando: true, erro: "" })
    setRevisao(atual => atual + 1)
  }
  useEffect(() => {
    let ativo = true
    carregarCatalogo()
      .then(catalogo => { if (ativo) setEstado({ ...catalogo, carregando: false, carregado: true, erro: "" }) })
      .catch((erro: unknown) => {
        // Falha numa atualização em segundo plano mantém a última lista sem aviso; a próxima tentativa é automática.
        if (ativo) setEstado(atual => atual.carregado ? atual : { ...atual, carregando: false, erro: erro instanceof Error ? erro.message : "Não foi possível carregar o catálogo." })
      })
    return () => { ativo = false }
  }, [revisao])
  useEffect(() => {
    const atualizar = () => { if (document.visibilityState === "visible") recarregar() }
    window.addEventListener("focus", atualizar)
    document.addEventListener("visibilitychange", atualizar)
    const timer = setInterval(atualizar, 60000)
    return () => {
      window.removeEventListener("focus", atualizar)
      document.removeEventListener("visibilitychange", atualizar)
      clearInterval(timer)
    }
  }, [])
  const producerById = useMemo(() => new Map(estado.publicProducers.map(produtor => [produtor.id, produtor])), [estado.publicProducers])
  return { ...estado, producerById, recarregar, confirmado: estado.carregado && !estado.carregando && !estado.erro }
}
