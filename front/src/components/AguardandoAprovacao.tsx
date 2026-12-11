import { ShoppingBasket, Sprout, Users } from "lucide-react"
import type { Producer } from "../types"
import { primeiroNome } from "../utils/produtor"

const INSTAGRAM_ASSOCIACAO = "https://www.instagram.com/povsaojoaodosmarrocos/"

interface AguardandoAprovacaoProps {
  producer: Producer
  onSair: () => void
  onAbrirProdutos: () => void
  onAbrirProdutores: () => void
}

/** Mostrada enquanto o cadastro não é aprovado; o App libera o painel sozinho após a aprovação. */
export function AguardandoAprovacao({
  producer,
  onSair,
  onAbrirProdutos,
  onAbrirProdutores,
}: AguardandoAprovacaoProps) {
  const nome = primeiroNome(producer.name)

  return (
    <main className="aprovacao">
      <section className="aprovacao-card" aria-labelledby="aprovacao-titulo">
        <div className="aprovacao-icone" aria-hidden="true">
          <Sprout size={24} strokeWidth={1.9} />
        </div>

        <h1 id="aprovacao-titulo">Cadastro em análise</h1>

        {nome && <p className="aprovacao-saudacao">Olá, {nome}!</p>}

        <p className="aprovacao-texto">
          A associação vai analisar seu cadastro. Volte depois e entre com o{" "}
          <strong>mesmo e-mail e senha</strong> para ver se foi aprovado.
        </p>

        <nav className="aprovacao-links" aria-labelledby="aprovacao-links-titulo">
          <p id="aprovacao-links-titulo">Enquanto isso, conheça:</p>
          <ul>
            <li>
              <button type="button" onClick={onAbrirProdutos}>
                <ShoppingBasket size={16} aria-hidden="true" />
                Produtos
              </button>
            </li>
            <li>
              <button type="button" onClick={onAbrirProdutores}>
                <Users size={16} aria-hidden="true" />
                Produtores
              </button>
            </li>
            <li>
              <a href={INSTAGRAM_ASSOCIACAO} target="_blank" rel="noopener noreferrer">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                </svg>
                Instagram
                <span className="sr-only"> da associação (abre em nova aba)</span>
              </a>
            </li>
          </ul>
        </nav>

        <button type="button" className="aprovacao-sair" onClick={onSair}>
          Sair
        </button>
      </section>
    </main>
  )
}
