import { cadastrarProdutor, entrar, converterPerfil } from "../services/autenticacao"
import React, { useEffect, useRef, useState } from "react"
import { Producer } from "../types"
import { Lock, X, ArrowRight } from "lucide-react"

interface ProducerLoginModalProps {
  isOpen: boolean
  onClose: () => void
  onLoginSuccess: (producer: Producer) => void
}

export function ProducerLoginModal({ isOpen, onClose, onLoginSuccess }: ProducerLoginModalProps) {
  const [modo, setModo] = useState<"login" | "cadastro">("login")
  const [email, setEmail] = useState("")
  const [senha, setSenha] = useState("")
  const [nome, setNome] = useState("")
  const [telefone, setTelefone] = useState("")
  const [bio, setBio] = useState("")
  const [erro, setErro] = useState("")
  const [mensagem, setMensagem] = useState("")
  const [enviando, setEnviando] = useState(false)
  const emAndamento = useRef(false)

  useEffect(() => {
    if (!isOpen) { setSenha(""); setErro(""); setMensagem(""); setModo("login") }
  }, [isOpen])

  if (!isOpen) return null

  const fechar = () => { if (!emAndamento.current) onClose() }
  const trocarModo = () => {
    if (emAndamento.current) return
    setModo(modo === "login" ? "cadastro" : "login")
    setSenha(""); setErro(""); setMensagem("")
  }

  const enviar = async (evento: React.FormEvent) => {
    evento.preventDefault()
    if (emAndamento.current) return
    emAndamento.current = true
    setEnviando(true); setErro(""); setMensagem("")
    try {
      if (modo === "cadastro") {
        const resposta = await cadastrarProdutor({ nome, email, telefone, senha, bio })
        setMensagem(resposta.mensagem)
        setModo("login")
      } else {
        const resposta = await entrar(email, senha)
        onLoginSuccess(converterPerfil(resposta.produtor))
        onClose()
      }
      setSenha("")
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível concluir. Tente novamente.")
    } finally {
      emAndamento.current = false
      setEnviando(false)
    }
  }

  const classeInput = "w-full px-3 py-2.5 rounded-lg border border-[#dfe4dc] text-sm text-[#18231d] focus:outline-none focus:ring-2 focus:ring-[#3f7449]"
  const classeLabel = "block text-xs font-bold text-[#18231d] mb-1.5"
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-[#091b12]/60 backdrop-blur-xs" onClick={fechar} />
      <div role="dialog" aria-modal="true" aria-labelledby="titulo-acesso" aria-busy={enviando} className="relative w-full max-w-md max-h-[92dvh] overflow-y-auto bg-[#fffdf8] rounded-2xl shadow-2xl border border-[#dfe4dc] z-10">
        <div className="bg-[#173f2a] text-white p-6 relative">
          <button type="button" onClick={fechar} disabled={enviando} className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center" aria-label="Fechar"><X size={18} /></button>
          <Lock className="mb-3" size={24} />
          <h2 id="titulo-acesso" className="text-2xl font-bold">{modo === "cadastro" ? "Cadastrar como produtor" : "Acessar minha conta"}</h2>
          <p className="text-xs text-[#dfe9dc] mt-1">Associação São João dos Marrocos</p>
        </div>
        <div className="p-6">
          {mensagem && <p role="status" className="mb-4 p-3 rounded-lg bg-[#e8f3e9] text-sm text-[#173f2a]">{mensagem}</p>}
          {erro && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-sm text-red-700">{erro}</p>}
          <form onSubmit={enviar}>
            <fieldset disabled={enviando} className="space-y-4 border-0 p-0 m-0 min-w-0">
              {modo === "cadastro" && <>
                <div><label htmlFor="acesso-nome" className={classeLabel}>Nome completo</label><input id="acesso-nome" autoComplete="name" required minLength={2} maxLength={100} value={nome} onChange={e => setNome(e.target.value)} className={classeInput} /></div>
                <div><label htmlFor="acesso-telefone" className={classeLabel}>WhatsApp com DDD</label><input id="acesso-telefone" type="tel" autoComplete="tel" required maxLength={25} placeholder="(86) 99999-9999" value={telefone} onChange={e => setTelefone(e.target.value)} className={classeInput} /></div>
              </>}
              <div><label htmlFor="login-email" className={classeLabel}>E-mail</label><input id="login-email" type="email" autoComplete="username" required maxLength={254} value={email} onChange={e => setEmail(e.target.value)} className={classeInput} /></div>
              <div><label htmlFor="login-password" className={classeLabel}>Senha</label><input id="login-password" type="password" autoComplete={modo === "cadastro" ? "new-password" : "current-password"} required minLength={modo === "cadastro" ? 8 : undefined} maxLength={72} value={senha} onChange={e => setSenha(e.target.value)} className={classeInput} />{modo === "cadastro" && <p className="text-xs text-[#677269] mt-1">Use de 8 a 72 caracteres.</p>}</div>
              {modo === "cadastro" && <div><label htmlFor="acesso-bio" className={classeLabel}>Sobre sua produção (opcional)</label><textarea id="acesso-bio" maxLength={500} value={bio} onChange={e => setBio(e.target.value)} className={classeInput} /><p className="text-xs text-[#677269] mt-1">Seu cadastro será analisado pela associação.</p></div>}
              <button type="submit" disabled={enviando} className="w-full button button-primary py-3 text-sm disabled:opacity-60"><span>{enviando ? "Aguarde…" : modo === "cadastro" ? "Solicitar cadastro" : "Entrar no Painel"}</span><ArrowRight size={16} /></button>
            </fieldset>
          </form>
          <button type="button" disabled={enviando} onClick={trocarModo} className="mt-4 w-full text-sm text-[#173f2a] underline">{modo === "cadastro" ? "Já tenho conta" : "Quero me cadastrar como produtor"}</button>
        </div>
      </div>
    </div>
  )
}
