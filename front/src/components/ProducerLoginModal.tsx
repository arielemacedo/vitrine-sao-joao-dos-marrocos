import { cadastrarProdutor, entrar, converterPerfil } from "../services/autenticacao"
import React, { useEffect, useRef, useState } from "react"
import { Producer } from "../types"
import { Store, X, Eye, EyeOff } from "lucide-react"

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
  const [mostrarSenha, setMostrarSenha] = useState(false)
  const emAndamento = useRef(false)

  useEffect(() => {
    if (!isOpen) { setSenha(""); setErro(""); setMensagem(""); setModo("login"); setMostrarSenha(false) }
  }, [isOpen])

  if (!isOpen) return null

  const fechar = () => { if (!emAndamento.current) onClose() }
  const trocarModo = () => {
    if (emAndamento.current) return
    setModo(modo === "login" ? "cadastro" : "login")
    setMostrarSenha(false)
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
      <div className="fixed inset-0 bg-[#18231d]/35 backdrop-blur-sm" onClick={fechar} />
      <div role="dialog" aria-modal="true" aria-labelledby="titulo-acesso" aria-busy={enviando} className="producer-access relative w-full max-w-[480px] max-h-[92dvh] overflow-y-auto bg-[#fffdf8] rounded-2xl shadow-2xl z-10">
        <div className="px-6 py-7 sm:px-9 sm:py-8 relative bg-[#173f2a]">
          <button type="button" onClick={fechar} disabled={enviando} className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center text-white" aria-label="Fechar"><X size={18} /></button>
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-[#dfe9dc]"><Store size={24} aria-hidden="true" /></div>
          <h2 id="titulo-acesso" className="text-[28px] sm:text-[30px] leading-tight font-bold text-white">{modo === "cadastro" ? "Cadastre-se como produtor" : "Área do produtor"}</h2>
          <p className="text-sm text-[#dfe9dc] mt-2">{modo === "cadastro" ? "Faça parte da nossa vitrine rural." : "Entre para gerenciar seus produtos."}</p>
        </div>
        <div className="px-6 py-7 sm:px-9 sm:py-8">
          {mensagem && <p role="status" className="mb-4 p-3 rounded-lg bg-[#e8f3e9] text-sm text-[#173f2a]">{mensagem}</p>}
          {erro && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-sm text-red-700">{erro}</p>}
          <form onSubmit={enviar}>
            <fieldset disabled={enviando} className="space-y-4 border-0 p-0 m-0 min-w-0">
              {modo === "cadastro" && <>
                <div><label htmlFor="acesso-nome" className={classeLabel}>Nome completo</label><input id="acesso-nome" autoComplete="name" required minLength={2} maxLength={100} value={nome} onChange={e => setNome(e.target.value)} className={classeInput} /></div>
                <div><label htmlFor="acesso-telefone" className={classeLabel}>WhatsApp com DDD</label><input id="acesso-telefone" type="tel" autoComplete="tel" required maxLength={25} placeholder="(86) 99999-9999" value={telefone} onChange={e => setTelefone(e.target.value)} className={classeInput} /></div>
              </>}
              <div><label htmlFor="login-email" className={classeLabel}>E-mail</label><input id="login-email" type="email" placeholder="voce@email.com" autoComplete="username" required maxLength={254} value={email} onChange={e => setEmail(e.target.value)} className={classeInput} /></div>
              <div>
                <label htmlFor="login-password" className={classeLabel}>Senha</label>
                <div className="relative">
                  <input id="login-password" type={mostrarSenha ? "text" : "password"} placeholder="Sua senha" autoComplete={modo === "cadastro" ? "new-password" : "current-password"} required minLength={modo === "cadastro" ? 8 : undefined} maxLength={72} value={senha} onChange={e => setSenha(e.target.value)} className={`${classeInput} pr-11`} />
                  <button type="button" onClick={() => setMostrarSenha(valor => !valor)} aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"} aria-pressed={mostrarSenha} className="absolute right-1 top-0 h-full w-9 flex items-center justify-center text-[#677269]">{mostrarSenha ? <EyeOff size={17} /> : <Eye size={17} />}</button>
                </div>
                {modo === "cadastro" ? <p className="text-xs text-[#677269] mt-1">Use de 8 a 72 caracteres.</p> : <button type="button" className="mt-2 block ml-auto text-xs text-[#173f2a] hover:underline" onClick={() => setMensagem("Para recuperar o acesso, entre em contato com a administração da associação. A recuperação por e-mail ainda não está disponível.")}>Esqueci minha senha</button>}
              </div>
              {modo === "cadastro" && <div><label htmlFor="acesso-bio" className={classeLabel}>Sobre sua produção (opcional)</label><textarea id="acesso-bio" maxLength={500} value={bio} onChange={e => setBio(e.target.value)} className={classeInput} /><p className="text-xs text-[#677269] mt-1">Seu cadastro será analisado pela associação.</p></div>}
              <button type="submit" disabled={enviando} className="w-full button button-primary py-3 text-sm disabled:opacity-60"><span>{enviando ? "Aguarde…" : modo === "cadastro" ? "Solicitar cadastro" : "Entrar"}</span></button>
            </fieldset>
          </form>
          <div className="mt-5 pt-4 border-t border-[#e8ebe5] text-center text-sm text-[#677269]">
            {modo === "login" && <span>Ainda não tem conta? </span>}
            <button type="button" disabled={enviando} onClick={trocarModo} className="text-base font-semibold text-[#173f2a] hover:underline">{modo === "cadastro" ? "Já tenho conta" : "Cadastre-se como produtor"}</button>
          </div>
        </div>
      </div>
    </div>
  )
}
