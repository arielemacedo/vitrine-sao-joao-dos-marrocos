import { DEMO_ADMIN } from "../data/adminDemo"
import React, { useState } from "react"
import { Producer } from "../types"
import { Lock, Mail, KeyRound, X, ArrowRight, UserCheck } from "lucide-react"

interface ProducerLoginModalProps {
  isOpen: boolean
  onClose: () => void
  producers: Producer[]
  onLoginSuccess: (producer: Producer) => void
}

export const ProducerLoginModal: React.FC<ProducerLoginModalProps> = ({
  isOpen,
  onClose,
  producers,
  onLoginSuccess,
}) => {
  const [emailOrUser, setEmailOrUser] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")

  if (!isOpen) return null

  const handleManualLogin = (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    const cleanInput = emailOrUser.trim().toLowerCase()
    if (!cleanInput || !password) {
      setError("Informe seu e-mail ou nome completo e a senha.")
      return
    }
    const found = [...producers, DEMO_ADMIN].find(
      (p) =>
        (p.email.toLowerCase() === cleanInput ||
          p.name.toLowerCase() === cleanInput) &&
        p.password === password,
    )

    if (found) {
      onLoginSuccess(found)
      onClose()
    } else {
      setError("Credenciais inválidas. Verifique seu e-mail e senha ou use os acessos de demonstração abaixo.")
    }
  }

  const handleQuickDemoLogin = (producer: Producer) => {
    setEmailOrUser(producer.email)
    setPassword(producer.password)
    onLoginSuccess(producer)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#091b12]/60 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Modal Dialog */}
      <div className="relative w-full max-w-md max-h-[92dvh] overflow-y-auto bg-[#fffdf8] rounded-2xl shadow-2xl border border-[#dfe4dc] overflow-hidden z-10 animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="bg-[#173f2a] text-white p-6 relative">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 text-white/80 hover:text-white hover:bg-white/10 w-8 h-8 rounded-full flex items-center justify-center transition-colors"
            aria-label="Fechar"
          >
            <X size={18} />
          </button>

          <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center mb-3">
            <Lock className="text-[#dfe9dc]" size={24} />
          </div>

          <span className="text-[11px] font-bold text-[#adc8a9] uppercase tracking-wider block">
            Área Exclusiva de Gestão
          </span>
          <h2 className="font-serif text-2xl font-bold text-white mt-1">
            Acessar minha conta
          </h2>
          <p className="text-xs text-[#dfe9dc]/80 mt-1">
            Associação São João dos Marrocos
          </p>
        </div>

        {/* Modal Body */}
        <div className="p-6">
          <form onSubmit={handleManualLogin} className="space-y-4">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg p-3 leading-relaxed">
                {error}
              </div>
            )}

            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-bold uppercase tracking-wider text-[#18231d] mb-1.5"
              >
                E-mail ou nome completo
              </label>
              <div className="relative">
                <Mail
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#677269]"
                />
                <input
                  id="login-email"
                  type="text"
                  required
                  placeholder="ex: joao@marrocos.com"
                  value={emailOrUser}
                  onChange={(e) => setEmailOrUser(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[#dfe4dc] text-sm text-[#18231d] placeholder-[#a0aba2] focus:outline-none focus:ring-2 focus:ring-[#3f7449]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-bold uppercase tracking-wider text-[#18231d] mb-1.5"
              >
                Senha
              </label>
              <div className="relative">
                <KeyRound
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#677269]"
                />
                <input
                  id="login-password"
                  type="password"
                  required
                  placeholder="Digite sua senha"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[#dfe4dc] text-sm text-[#18231d] placeholder-[#a0aba2] focus:outline-none focus:ring-2 focus:ring-[#3f7449]"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full button button-primary py-3 rounded-lg text-sm flex items-center justify-center gap-2 cursor-pointer mt-2"
            >
              <span>Entrar no Painel</span>
              <ArrowRight size={16} />
            </button>
          </form>

          {/* Quick Demo Access - Extremely helpful for test evaluators */}
          <div className="mt-6 pt-5 border-t border-[#dfe4dc]">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#677269] mb-3">
              <UserCheck size={14} className="text-[#3f7449]" />
              <span>Acesso Rápido para Avaliação (1 Clique)</span>
            </div>

            <div className="space-y-2">
              {[DEMO_ADMIN, ...producers.filter(producer => producer.authorized !== false)].map((prod) => (
                <button
                  key={prod.id}
                  type="button"
                  onClick={() => handleQuickDemoLogin(prod)}
                  className="w-full flex items-center justify-between p-2.5 rounded-lg border border-[#dfe4dc] hover:border-[#173f2a] hover:bg-[#f0f5ed] transition-colors text-left group cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <img
                      src={prod.avatar}
                      alt={prod.name}
                      className="w-8 h-8 rounded-full object-cover"
                    />
                    <div>
                      <strong className="text-xs font-semibold text-[#18231d] block">
                        {prod.name}
                      </strong>
                      <span className="text-[10px] text-[#677269]">
                        {prod.email} (senha: {prod.password})
                      </span>
                    </div>
                  </div>
                  <span className="text-xs text-[#3f7449] font-bold group-hover:translate-x-1 transition-transform flex items-center gap-0.5">
                    Acessar <ArrowRight size={12} />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
