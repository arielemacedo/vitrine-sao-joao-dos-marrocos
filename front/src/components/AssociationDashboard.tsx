import { obterIniciais } from "../utils/format"

import { useEffect, useRef, useState } from "react"

import { Check, Search, X, LogOut, ArrowLeft, Users } from "lucide-react"

import { Producer } from "../types"

interface Props {
  loading?: boolean
  loadError?: string
  onRetry?: () => void

  producers: Producer[]

  onApprove: (id: string) => void | Promise<void>

  onLogout: () => void

  onViewShowcase: () => void
}

const formatarDataCadastro = (value?: string) =>
  value && Number.isFinite(Date.parse(value))
    ? new Date(value).toLocaleDateString("pt-BR", {
        timeZone: "America/Sao_Paulo",
      })
    : "Não informada"

export function AssociationDashboard({
  producers,
  loading = false, loadError = "", onRetry,
  onApprove,
  onLogout,
  onViewShowcase,
}: Props) {
  const [tab, setTab] = useState<"pending" | "approved">("pending")

  const [query, setQuery] = useState("")

  const [selectedId, setSelectedId] = useState<string | null>(null)

  const [busyId, setBusyId] = useState<string | null>(null)

  const [error, setError] = useState("")

  const [message, setMessage] = useState("")

  const dialog = useRef<HTMLDialogElement>(null)

  const approving = useRef(false)

  const pending = producers.filter(
    (producer) => !producer.admin && producer.authorized === false,
  )

  const approved = producers.filter(
    (producer) => !producer.admin && producer.authorized !== false,
  )

  const search = query.trim().toLocaleLowerCase("pt-BR")

  const visible = (loading || loadError ? [] : tab === "pending" ? pending : approved).filter((producer) =>
    [producer.name, producer.email || ""].some((value) =>
      value.toLocaleLowerCase("pt-BR").includes(search),
    ),
  )

  const selected = producers.find((producer) => producer.id === selectedId)

  useEffect(() => {
    if (selected && dialog.current && !dialog.current.open)
      dialog.current.showModal()
  }, [selected])

  const close = () => {
    if (!busyId) {
      dialog.current?.close()
      setSelectedId(null)
      setError("")
    }
  }

  const approve = async (producer: Producer) => {
    if (approving.current) return

    approving.current = true

    setBusyId(producer.id)
    setError("")
    setMessage("")

    try {
      await onApprove(producer.id)

      setMessage(`${producer.name} foi aprovado e já pode acessar o painel.`)

      dialog.current?.close()
      setSelectedId(null)
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Não foi possível aprovar. Tente novamente.",
      )
    } finally {
      approving.current = false
      setBusyId(null)
    }
  }

  return (
    <main className="shell association-dashboard">
      <div className="association-heading">
        <div>
          <span className="kicker">Gestão da associação</span>
          <h1>Produtores associados</h1>
          <p>Confira os cadastros e autorize o acesso dos produtores.</p>
        </div>
        <div className="association-heading-actions">
          <button
            className="button button-ghost"
            type="button"
            onClick={onViewShowcase}
          >
            <ArrowLeft size={15} /> Ver vitrine
          </button>
          <button
            className="button button-ghost"
            type="button"
            onClick={onLogout}
          >
            <LogOut size={15} /> Sair
          </button>
        </div>
      </div>
      {loading && <p role="status">Carregando cadastros…</p>}
      {loadError && <div role="alert" className="association-error">{loadError} <button type="button" onClick={onRetry}>Tentar novamente</button></div>}
      <section
        className="association-panel"
        aria-label="Cadastros de produtores"
      >
        <div className="association-toolbar">
          <div
            className="association-tabs"
            role="group"
            aria-label="Situação do cadastro"
          >
            <button
              type="button"
              aria-pressed={tab === "pending"}
              onClick={() => {
                setTab("pending")
                setError("")
              }}
            >
              Aguardando aprovação <span>{pending.length}</span>
            </button>
            <button
              type="button"
              aria-pressed={tab === "approved"}
              onClick={() => {
                setTab("approved")
                setError("")
              }}
            >
              Aprovados <span>{approved.length}</span>
            </button>
          </div>
          <label className="association-search">
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              aria-label="Buscar cadastro por nome ou e-mail"
              placeholder="Buscar nome ou e-mail"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
        </div>
        {message && (
          <p className="association-feedback" role="status">
            <Check size={16} />
            {message}
          </p>
        )}
        {!selected && error && (
          <p className="association-error" role="alert">
            {error}
          </p>
        )}
        {visible.length ? (
          <div className="association-table-wrap">
            <table className="association-table">
              <thead>
                <tr>
                  <th>Produtor</th>
                  <th>WhatsApp</th>
                  <th>Cadastro</th>
                  <th>
                    <span className="sr-only">Ações</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visible.map((producer) => (
                  <tr
                    key={producer.id}
                    className={
                      producer.authorized === false
                        ? "association-pending-card"
                        : "association-approved-card"
                    }
                  >
                    <td data-label="Produtor">
                      <div className="association-applicant">
                        <span className="association-avatar" aria-hidden="true">
                          {obterIniciais(producer.name)}
                        </span>
                        <div>
                          <strong>{producer.name}</strong>
                          <span>{producer.email || "Não informado"}</span>
                        </div>
                      </div>
                    </td>
                    <td data-label="WhatsApp">
                      {producer.phone || "Não informado"}
                    </td>
                    <td data-label="Cadastro">
                      {formatarDataCadastro(producer.createdAt)}
                    </td>
                    <td className="association-row-actions">
                      <button
                        className="button button-ghost"
                        type="button"
                        onClick={() => {
                          setSelectedId(producer.id)
                          setError("")
                        }}
                        aria-label={`Ver cadastro de ${producer.name}`}
                      >
                        Ver cadastro
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : !loading && !loadError ? (
          <div className="association-empty">
            <Users size={28} />
            <h2>
              {search
                ? "Nenhum cadastro encontrado"
                : tab === "pending"
                  ? "Tudo em dia"
                  : "Nenhum produtor aprovado"}
            </h2>
            <p>
              {search
                ? "Tente outro nome ou e-mail."
                : tab === "pending"
                  ? "Não há solicitações aguardando aprovação."
                  : "Os cadastros aprovados aparecerão aqui."}
            </p>
          </div>
        ) : null}
      </section>
      {selected && (
        <dialog
          ref={dialog}
          className="association-dialog"
          aria-labelledby="registration-title"
          onCancel={(event) => {
            if (busyId) event.preventDefault()
            else setSelectedId(null)
          }}
        >
          <div className="association-dialog-heading">
            <h2 id="registration-title">Dados do cadastro</h2>
            <button
              type="button"
              aria-label="Fechar cadastro"
              disabled={Boolean(busyId)}
              onClick={close}
            >
              <X size={20} />
            </button>
          </div>
          <div className="association-dialog-body">
            <strong className="association-person-name">{selected.name}</strong>
            <span
              className={`association-status ${
                selected.authorized === false ? "is-pending" : ""
              }`}
            >
              {selected.authorized === false
                ? "Aguardando aprovação"
                : "Aprovado"}
            </span>
            <dl>
              <dt>E-mail</dt>
              <dd>{selected.email || "Não informado"}</dd>
              <dt>WhatsApp</dt>
              <dd>{selected.phone || "Não informado"}</dd>
              <dt>Data do cadastro</dt>
              <dd>{formatarDataCadastro(selected.createdAt)}</dd>
              <dt>Apresentação</dt>
              <dd>{selected.bio || "Não informada"}</dd>
            </dl>
            {selected.authorized === false && (
              <p>
                Ao aprovar, este produtor poderá acessar a gestão de produtos e
                aparecer na vitrine.
              </p>
            )}
            {error && (
              <p className="association-error" role="alert">
                {error}
              </p>
            )}
          </div>
          <div className="association-dialog-actions">
            <button
              type="button"
              className="button button-ghost"
              disabled={Boolean(busyId)}
              onClick={close}
            >
              Fechar
            </button>
            {selected.authorized === false && (
              <button
                type="button"
                className="button button-primary"
                disabled={Boolean(busyId)}
                onClick={() => approve(selected)}
              >
                <Check size={16} />
                {busyId ? "Aprovando…" : "Aprovar produtor"}
              </button>
            )}
          </div>
        </dialog>
      )}
    </main>
  )
}
