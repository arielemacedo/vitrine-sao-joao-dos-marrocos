interface Props {
  carregando?: boolean
  erro?: string
  onRetry?: () => void
}
export function EstadoCatalogo({ carregando, erro, onRetry }: Props) {
  if (carregando) return <p role="status" className="py-8 text-center text-sm text-[#677269]">Atualizando catálogo…</p>
  if (!erro) return null
  return <div role="alert" className="py-8 text-center"><p className="mb-3 text-sm text-[#677269]">{erro}</p><button type="button" className="button button-ghost" onClick={onRetry}>Tentar novamente</button></div>
}
