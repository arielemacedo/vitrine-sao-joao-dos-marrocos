import { normalizarTelefone } from "../utils/validacao"

import React, { useRef, useState } from "react"

import { Producer, Product } from "../types"

import { formatUnit, formatCurrency } from "../utils/format"

import { readProductImage } from "../utils/productImage"

import {
  Plus,
  Edit3,
  Trash2,
  Phone,
  Eye,
  LogOut,
  ShoppingBag,
  CheckCircle2,
  XCircle,
  Check,
  X,
  KeyRound,
  Upload,
  Camera,
} from "lucide-react"

interface ProducerDashboardProps {
  currentProducer: Producer

  products: Product[]

  loadingProducts?: boolean

  productsError?: string

  onRetryProducts?: () => void

  onUpdateProducer: (updated: Producer) => void | Promise<void>

  onChangePhoto?: (foto: Blob) => Promise<void>

  onRemovePhoto?: () => Promise<void>

  onChangePassword?: (senhaAtual: string, novaSenha: string) => Promise<void>

  onToggleStatus: (productId: string) => void | Promise<void>

  onDeleteProduct: (productId: string) => void | Promise<void>

  onOpenCreateProduct: () => void

  onOpenEditProduct: (product: Product) => void

  onLogout: () => void

  onViewShowcase: () => void
}

export const ProducerDashboard: React.FC<ProducerDashboardProps> = ({
  currentProducer,

  products,

  loadingProducts = false,

  productsError = "",

  onRetryProducts,

  onUpdateProducer,

  onChangePhoto,

  onRemovePhoto,

  onChangePassword,

  onToggleStatus,

  onDeleteProduct,

  onOpenCreateProduct,

  onOpenEditProduct,

  onLogout,

  onViewShowcase,
}) => {
  // RN03 - Isolamento de Dados do Produtor:

  // Somente produtos pertencentes ao produtor autenticado!

  const myProducts = products.filter((p) => p.producerId === currentProducer.id)

  const activeCount = myProducts.filter((p) => p.status === "Ativo").length

  const inactiveCount = myProducts.filter((p) => p.status === "Inativo").length

  // State for Editing Producer Profile (RF10)

  const [isEditingProfile, setIsEditingProfile] = useState(false)

  const [profileName, setProfileName] = useState(currentProducer.name)

  const [profilePhone, setProfilePhone] = useState(currentProducer.phone)

  const [profileBio, setProfileBio] = useState(currentProducer.bio || "")

  const [profileError, setProfileError] = useState("")

  const [salvandoPerfil, setSalvandoPerfil] = useState(false)

  const salvamentoEmAndamento = useRef(false)

  // Foto do perfil (RF10): troca e remoção são salvas na hora, separadas dos dados.
  const [fotoEmAndamento, setFotoEmAndamento] = useState(false)

  const [photoError, setPhotoError] = useState("")

  const [menuFotoAberto, setMenuFotoAberto] = useState(false)

  // Troca de senha (RF10)
  const [isChangingPassword, setIsChangingPassword] = useState(false)

  const [senhaAtual, setSenhaAtual] = useState("")

  const [novaSenha, setNovaSenha] = useState("")

  const [confirmarSenha, setConfirmarSenha] = useState("")

  const [passwordError, setPasswordError] = useState("")

  const [salvandoSenha, setSalvandoSenha] = useState(false)

  const fecharEdicaoPerfil = () => {
    if (!salvamentoEmAndamento.current) setIsEditingProfile(false)
  }

  const executarAcaoFoto = async (acao: () => Promise<void>) => {
    if (fotoEmAndamento) return

    setMenuFotoAberto(false)

    setFotoEmAndamento(true)

    setPhotoError("")

    try {
      await acao()
    } catch (error) {
      setPhotoError(
        error instanceof Error
          ? error.message
          : "Não foi possível atualizar a foto.",
      )
    } finally {
      setFotoEmAndamento(false)
    }
  }

  const handlePhotoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]

    event.target.value = ""

    if (!file || !onChangePhoto) return

    void executarAcaoFoto(async () => onChangePhoto(await readProductImage(file)))
  }

  const handleRemovePhoto = () => {
    if (!onRemovePhoto) return

    setMenuFotoAberto(false)

    if (!window.confirm("Remover sua foto e voltar para a foto padrão?")) return

    void executarAcaoFoto(onRemovePhoto)
  }

  const openPasswordEditor = () => {
    if (salvamentoEmAndamento.current) return

    setIsEditingProfile(false)

    setSenhaAtual("")

    setNovaSenha("")

    setConfirmarSenha("")

    setPasswordError("")

    setIsChangingPassword(true)
  }

  const fecharTrocaSenha = () => {
    if (!salvandoSenha) setIsChangingPassword(false)
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()

    if (salvandoSenha || !onChangePassword) return

    if (novaSenha !== confirmarSenha) {
      setPasswordError("A confirmação não é igual à nova senha.")

      return
    }

    setSalvandoSenha(true)

    setPasswordError("")

    try {
      await onChangePassword(senhaAtual, novaSenha)
    } catch (error) {
      setPasswordError(
        error instanceof Error
          ? error.message
          : "Não foi possível alterar a senha.",
      )

      return
    } finally {
      setSalvandoSenha(false)
    }

    setIsChangingPassword(false)
  }

  const openProfileEditor = () => {
    setProfileName(currentProducer.name)

    setProfilePhone(currentProducer.phone)

    setProfileBio(currentProducer.bio || "")

    setProfileError("")

    setIsEditingProfile(true)
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()

    if (salvamentoEmAndamento.current) return

    salvamentoEmAndamento.current = true

    setSalvandoPerfil(true)

    setProfileError("")

    try {
      if (!profileName.trim()) throw new Error("Informe o nome do produtor.")

      await onUpdateProducer({
        ...currentProducer,

        name: profileName.trim(),

        phone: normalizarTelefone(profilePhone).slice(2),

        bio: profileBio.trim(),
      })
    } catch (error) {
      setProfileError(
        error instanceof Error
          ? error.message
          : "Não foi possível salvar o perfil.",
      )

      return
    } finally {
      salvamentoEmAndamento.current = false

      setSalvandoPerfil(false)
    }

    // O aviso de sucesso aparece no topo da página (onToast do App).
    setIsEditingProfile(false)
  }

  return (
    <div className="producer-dashboard animate-in fade-in duration-300 pb-20">
      {/* Top Bar for authenticated producer */}
      <div className="bg-[#173f2a] text-white py-3.5 border-b border-[#0b2d1d]">
        <div className="shell flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#25D366] animate-pulse" />
            <span className="text-xs font-semibold text-[#adc8a9] uppercase tracking-wider">
              Painel de Gestão do Produtor Rural
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onViewShowcase}
              className="inline-flex items-center gap-1.5 text-xs text-[#dfe9dc] hover:text-white bg-white/10 hover:bg-white/15 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
            >
              <Eye size={14} />
              <span>Ver Vitrine Pública</span>
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 text-xs text-red-300 hover:text-white bg-red-900/40 hover:bg-red-800/60 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
              title="Sair da conta"
            >
              <LogOut size={14} />
              <span>Sair</span>
            </button>
          </div>
        </div>
      </div>

      {/* Producer Profile Banner (RF10) */}
      <section className="bg-gradient-to-b from-[#f8f4eb] to-[#fffdf8] border-b border-[#dfe4dc] py-8">
        <div className="shell">
          <div className="producer-profile-row flex items-center justify-between gap-3 sm:gap-6">
            <div className="producer-profile-summary flex min-w-0 flex-1 items-center gap-3 text-left sm:gap-5">
              {onChangePhoto || onRemovePhoto ? (
                <div className="relative shrink-0">
                  <button
                    type="button"
                    onClick={() => setMenuFotoAberto((aberto) => !aberto)}
                    disabled={fotoEmAndamento}
                    aria-label="Alterar foto do perfil"
                    aria-haspopup="menu"
                    aria-expanded={menuFotoAberto}
                    aria-busy={fotoEmAndamento}
                    className="producer-photo-button relative block rounded-full cursor-pointer disabled:cursor-wait"
                  >
                    <img
                      src={currentProducer.avatar}
                      alt={currentProducer.name}
                      className={`h-16 w-16 shrink-0 rounded-full object-cover border-4 border-white shadow-md sm:h-20 sm:w-20 ${
                        fotoEmAndamento ? "opacity-60" : ""
                      }`}
                    />
                    <span className="absolute bottom-0 right-0 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#173f2a] text-white shadow">
                      <Camera size={14} aria-hidden="true" />
                    </span>
                  </button>

                  {menuFotoAberto && (
                    <>
                      <div
                        className="fixed inset-0 z-20"
                        onClick={() => setMenuFotoAberto(false)}
                      />
                      <div
                        role="menu"
                        className="absolute left-0 top-full z-30 mt-2 w-44 overflow-hidden rounded-lg border border-[#dfe4dc] bg-white text-sm text-[#18231d] shadow-lg"
                      >
                        {onChangePhoto && (
                          <label
                            role="menuitem"
                            className="flex w-full cursor-pointer items-center gap-2 px-3.5 py-2.5 hover:bg-[#f0f5ed] focus-within:bg-[#f0f5ed]"
                          >
                            <Upload size={15} aria-hidden="true" className="text-[#173f2a]" />
                            Trocar foto
                            <input
                              id="profile-photo"
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              onChange={handlePhotoChange}
                              className="sr-only"
                            />
                          </label>
                        )}
                        {onRemovePhoto && (
                          <button
                            type="button"
                            role="menuitem"
                            onClick={handleRemovePhoto}
                            className="producer-photo-remove flex w-full items-center gap-2 px-3.5 py-2.5 text-left text-red-600 hover:bg-red-50"
                          >
                            <Trash2 size={15} aria-hidden="true" />
                            Remover foto
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <img
                  src={currentProducer.avatar}
                  alt={currentProducer.name}
                  className="h-16 w-16 shrink-0 rounded-full object-cover border-4 border-white shadow-md sm:h-20 sm:w-20"
                />
              )}
              <div className="min-w-0">
                <h1 className="break-words font-serif text-xl font-bold leading-tight text-[#0b2d1d] [overflow-wrap:anywhere] sm:text-2xl md:text-3xl">
                  {currentProducer.name}
                </h1>
                <p className="mt-1 flex items-start gap-1.5 text-xs text-[#677269]">
                  <Phone size={13} className="mt-0.5 shrink-0 text-[#3f7449]" />
                  <span className="min-w-0 break-words">
                    WhatsApp: <strong>{currentProducer.phone}</strong>
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={openProfileEditor}
                className="producer-profile-edit button button-ghost shrink-0 text-xs px-4 py-2.5 rounded-lg flex items-center gap-2 cursor-pointer"
              >
                <Edit3 size={15} />
                <span>Editar perfil</span>
              </button>
            </div>
          </div>

          {fotoEmAndamento && (
            <p role="status" className="mt-4 text-xs text-[#677269]">
              Salvando foto…
            </p>
          )}

          {photoError && (
            <div
              role="alert"
              className="mt-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg"
            >
              {photoError}
            </div>
          )}

        </div>
      </section>

      {/* Metrics Strip */}
      <section className="py-4">
        <div className="producer-metrics shell grid grid-cols-3 gap-2 sm:gap-4">
          <div className="bg-[#eaf2fa] p-4 rounded-xl border border-[#cadced] flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#3e6488] block">
                Total de produtos
              </span>
              <strong className="text-2xl font-serif text-[#294e73]">
                {myProducts.length}
              </strong>
            </div>
            <div className="w-10 h-10 rounded-full bg-white text-[#477ba8] flex items-center justify-center shadow-xs">
              <ShoppingBag size={20} />
            </div>
          </div>

          <div className="bg-emerald-50/60 p-4 rounded-xl border border-emerald-200 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 block">
                Ativos
              </span>
              <strong className="text-2xl font-serif text-emerald-900">
                {activeCount}
              </strong>
            </div>
            <div className="w-10 h-10 rounded-full bg-white text-emerald-600 flex items-center justify-center shadow-xs">
              <CheckCircle2 size={20} />
            </div>
          </div>

          <div className="bg-[#fbe9e8] p-4 rounded-xl border border-[#efc7c4] flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#a23e38] block">
                Inativos
              </span>
              <strong className="text-2xl font-serif text-[#862f2b]">
                {inactiveCount}
              </strong>
            </div>
            <div className="w-10 h-10 rounded-full bg-white text-[#c45149] flex items-center justify-center shadow-xs">
              <XCircle size={20} />
            </div>
          </div>
        </div>
      </section>

      {/* Product List / CRUD Section (RF11, RF12, RN03) */}
      <section className="shell py-8">
        <div className="flex flex-col sm:flex-row items-baseline justify-between gap-4 mb-6">
          <div>
            <span className="kicker">Gestão do Seu Cardápio</span>
            <h2 className="font-serif text-2xl font-bold text-[#173f2a]">
              Seus Produtos Cadastrados ({myProducts.length})
            </h2>
            <p className="text-xs text-[#677269] mt-0.5">
              Alterne o botão para ativar ou inativar o produto imediatamente na
              vitrine pública.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenCreateProduct}
            className="button button-primary text-xs px-4 py-2.5 rounded-lg flex items-center gap-1.5 cursor-pointer"
          >
            <Plus size={15} />
            <span>Cadastrar Outro Produto</span>
          </button>
        </div>

        {loadingProducts ? (
          <p role="status" className="text-sm text-[#677269] py-8 text-center">
            Carregando seus produtos…
          </p>
        ) : productsError ? (
          <div role="alert" className="association-error">
            {productsError}{" "}
            <button type="button" onClick={onRetryProducts}>
              Tentar novamente
            </button>
          </div>
        ) : myProducts.length === 0 ? (
          <div className="bg-[#f8f4eb] rounded-2xl p-12 text-center border-2 border-dashed border-[#dfe4dc]">
            <ShoppingBag size={48} className="mx-auto text-[#677269] mb-3" />
            <h3 className="font-serif text-xl font-bold text-[#18231d] mb-1">
              Você ainda não tem produtos cadastrados
            </h3>
            <p className="text-xs text-[#677269] max-w-md mx-auto mb-5">
              Cadastre suas colheitas, doces, verduras ou cereais para que os
              clientes da Associação possam fazer pedidos pelo WhatsApp.
            </p>
            <button
              type="button"
              onClick={onOpenCreateProduct}
              className="button button-primary text-xs px-5 py-2.5 rounded-lg inline-flex items-center gap-2"
            >
              <Plus size={16} />
              <span>Cadastrar Primeiro Produto</span>
            </button>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-[#dfe4dc] shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#f8f4eb] text-[#677269] text-xs font-bold uppercase tracking-wider border-b border-[#dfe4dc]">
                  <tr>
                    <th className="py-4 px-4">Produto</th>
                    <th className="py-4 px-4">Tipo / Categoria</th>
                    <th className="py-4 px-4">Preço / Unidade</th>
                    <th className="py-4 px-4">Situação (Vitrine)</th>
                    <th className="py-4 px-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#dfe4dc]/60">
                  {myProducts.map((product) => {
                    const isActive = product.status === "Ativo"

                    return (
                      <tr
                        key={product.id}
                        className={`hover:bg-[#faf7f2] transition-colors ${
                          !isActive ? "opacity-75 bg-gray-50/50" : ""
                        }`}
                      >
                        {/* Imagem + Nome */}
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={product.image}
                              alt={product.name}
                              className="w-14 h-14 rounded-lg object-cover border border-[#dfe4dc] shrink-0"
                            />
                            <div>
                              <strong className="text-[15px] font-semibold text-[#18231d] block">
                                {product.name}
                              </strong>
                            </div>
                          </div>
                        </td>

                        {/* Tipo / Categoria */}
                        <td className="py-4 px-4">
                          <span className="text-[15px] font-semibold text-[#18231d] block">
                            {product.type}
                          </span>
                          <span className="text-xs text-[#677269]">
                            {product.category}
                          </span>
                        </td>

                        {/* Preço / Unidade */}
                        <td className="py-4 px-4">
                          <strong className="text-base font-serif font-bold text-[#173f2a] block">
                            {formatCurrency(product.price)}
                          </strong>
                          <span className="text-xs text-[#677269]">
                            Por {formatUnit(product.unit)}
                          </span>
                        </td>

                        {/* Toggle Situação (RF12) */}
                        <td className="py-4 px-4">
                          <button
                            type="button"
                            onClick={() => onToggleStatus(product.id)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-bold transition-all cursor-pointer ${
                              isActive
                                ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                                : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                            }`}
                            title="Clique para alternar situação"
                          >
                            <span
                              className={`w-2 h-2 rounded-full ${
                                isActive ? "bg-emerald-600" : "bg-gray-500"
                              }`}
                            />
                            <span>{isActive ? "Ativo" : "Inativo"}</span>
                          </button>
                        </td>

                        {/* Ações (RF11) */}
                        <td className="py-4 px-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onOpenEditProduct(product)}
                              className="p-2 rounded-md border border-[#dfe4dc] text-[#173f2a] hover:bg-[#f0f5ed] transition-colors"
                              title="Editar dados do produto"
                            >
                              <Edit3 size={17} />
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                if (
                                  window.confirm(
                                    `Tem certeza de que deseja remover permanentemente o produto "${product.name}"?`,
                                  )
                                ) {
                                  onDeleteProduct(product.id)
                                }
                              }}
                              className="p-2 rounded-md border border-red-200 text-red-600 hover:bg-red-50 transition-colors"
                              title="Excluir produto"
                            >
                              <Trash2 size={17} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* Modal to edit Producer Profile (RF10) */}
      {isEditingProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#091b12]/60 backdrop-blur-xs"
            onClick={fecharEdicaoPerfil}
          />
          <div className="relative w-full max-w-md bg-[#fffdf8] rounded-2xl shadow-2xl border border-[#dfe4dc] overflow-hidden z-10 animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-[#173f2a] text-white px-6 py-4 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-[#adc8a9] uppercase tracking-wider block">
                  RF10 - Perfil do Produtor
                </span>
                <h3 className="font-serif text-xl font-bold">
                  Atualizar Dados do Produtor
                </h3>
              </div>
              <button
                type="button"
                onClick={fecharEdicaoPerfil}
                className="text-white/80 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="p-6 space-y-4">
              {profileError && (
                <p role="alert" className="text-sm text-red-600">
                  {profileError}
                </p>
              )}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#18231d] mb-1.5">
                  Nome do Produtor
                </label>
                <input
                  type="text"
                  required
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#dfe4dc] text-sm focus:outline-none focus:ring-2 focus:ring-[#3f7449]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#18231d] mb-1.5">
                  Número do WhatsApp com DDD (p/ Receber Pedidos)
                </label>
                <input
                  type="tel"
                  required
                  placeholder="ex: 89999123456"
                  value={profilePhone}
                  onChange={(e) => setProfilePhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#dfe4dc] text-sm focus:outline-none focus:ring-2 focus:ring-[#3f7449]"
                />
                <p className="text-[11px] text-[#677269] mt-1">
                  Este é o número que os clientes acionam ao finalizar a cesta
                  com seus produtos.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#18231d] mb-1.5">
                  Breve Apresentação / Bio
                </label>
                <textarea
                  rows={3}
                  value={profileBio}
                  onChange={(e) => setProfileBio(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-[#dfe4dc] text-sm focus:outline-none focus:ring-2 focus:ring-[#3f7449]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#dfe4dc]">
                <button
                  type="button"
                  onClick={fecharEdicaoPerfil}
                  className="px-4 py-2 rounded-lg border border-[#dfe4dc] text-xs font-semibold text-[#677269]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvandoPerfil}
                  className="button button-primary text-xs px-5 py-2 rounded-lg flex items-center gap-1.5"
                >
                  <Check size={14} />
                  <span>Salvar Dados</span>
                </button>
              </div>
            </form>

            {onChangePassword && (
              <div className="mx-6 mb-6 border-t border-[#dfe4dc] pt-4">
                <button
                  type="button"
                  onClick={openPasswordEditor}
                  disabled={salvandoPerfil}
                  className="producer-password-edit button button-ghost button-sm w-full"
                >
                  <KeyRound size={15} aria-hidden="true" />
                  Alterar senha
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal para trocar a senha (RF10) */}
      {isChangingPassword && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#091b12]/60 backdrop-blur-xs"
            onClick={fecharTrocaSenha}
          />
          <div className="relative w-full max-w-md bg-[#fffdf8] rounded-2xl shadow-2xl border border-[#dfe4dc] overflow-hidden z-10 animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-[#173f2a] text-white px-6 py-4 flex items-center justify-between">
              <h3 className="font-serif text-xl font-bold">Alterar senha</h3>
              <button
                type="button"
                onClick={fecharTrocaSenha}
                aria-label="Fechar troca de senha"
                className="text-white/80 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleChangePassword} className="p-6 space-y-4">
              {passwordError && (
                <p role="alert" className="text-sm text-red-600">
                  {passwordError}
                </p>
              )}
              <div>
                <label htmlFor="senha-atual" className="block text-xs font-bold uppercase tracking-wider text-[#18231d] mb-1.5">
                  Senha atual
                </label>
                <input
                  id="senha-atual"
                  type="password"
                  required
                  autoComplete="current-password"
                  maxLength={72}
                  value={senhaAtual}
                  onChange={(e) => setSenhaAtual(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#dfe4dc] text-sm focus:outline-none focus:ring-2 focus:ring-[#3f7449]"
                />
              </div>

              <div>
                <label htmlFor="senha-nova" className="block text-xs font-bold uppercase tracking-wider text-[#18231d] mb-1.5">
                  Nova senha
                </label>
                <input
                  id="senha-nova"
                  type="password"
                  required
                  autoComplete="new-password" minLength={8}
                  maxLength={72}
                  value={novaSenha}
                  onChange={(e) => setNovaSenha(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#dfe4dc] text-sm focus:outline-none focus:ring-2 focus:ring-[#3f7449]"
                />
              </div>

              <div>
                <label htmlFor="senha-confirmar" className="block text-xs font-bold uppercase tracking-wider text-[#18231d] mb-1.5">
                  Confirmar nova senha
                </label>
                <input
                  id="senha-confirmar"
                  type="password"
                  required
                  autoComplete="new-password" minLength={8}
                  maxLength={72}
                  value={confirmarSenha}
                  onChange={(e) => setConfirmarSenha(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#dfe4dc] text-sm focus:outline-none focus:ring-2 focus:ring-[#3f7449]"
                />
              </div>
              <p className="text-[11px] text-[#677269]">
                Use de 8 a 72 caracteres.
              </p>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#dfe4dc]">
                <button
                  type="button"
                  onClick={fecharTrocaSenha}
                  className="px-4 py-2 rounded-lg border border-[#dfe4dc] text-xs font-semibold text-[#677269]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvandoSenha}
                  className="button button-primary text-xs px-5 py-2 rounded-lg flex items-center gap-1.5"
                >
                  <Check size={14} />
                  <span>{salvandoSenha ? "Salvando…" : "Salvar senha"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
