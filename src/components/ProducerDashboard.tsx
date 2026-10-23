import React, { useState } from "react"
import { Producer, Product } from "../types"
import { formatCurrency } from "../utils/whatsapp"
import {
  Plus,
  Edit3,
  Trash2,
  Power,
  User,
  Phone,
  Eye,
  LogOut,
  Sparkles,
  ShoppingBag,
  CheckCircle2,
  XCircle,
  Check,
  X,
  ExternalLink,
} from "lucide-react"

interface ProducerDashboardProps {
  currentProducer: Producer
  products: Product[]
  onUpdateProducer: (updated: Producer) => void
  onToggleStatus: (productId: string) => void
  onDeleteProduct: (productId: string) => void
  onOpenCreateProduct: () => void
  onOpenEditProduct: (product: Product) => void
  onLogout: () => void
  onViewShowcase: () => void
}

export const ProducerDashboard: React.FC<ProducerDashboardProps> = ({
  currentProducer,
  products,
  onUpdateProducer,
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
  const [profileSavedToast, setProfileSavedToast] = useState(false)

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault()
    onUpdateProducer({
      ...currentProducer,
      name: profileName.trim(),
      phone: profilePhone.trim(),
      bio: profileBio.trim(),
    })
    setIsEditingProfile(false)
    setProfileSavedToast(true)
    setTimeout(() => setProfileSavedToast(false), 3000)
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
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
              <img
                src={currentProducer.avatar}
                alt={currentProducer.name}
                className="w-20 h-20 rounded-full object-cover border-4 border-white shadow-md"
              />
              <div>
                <span className="text-[11px] font-bold text-[#c96742] uppercase tracking-wider block">
                  Associação São João dos Marrocos
                </span>
                <h1 className="font-serif text-2xl md:text-3xl font-bold text-[#0b2d1d]">
                  {currentProducer.name}
                </h1>
                <p className="text-xs text-[#677269] flex items-center justify-center sm:justify-start gap-1.5 mt-1">
                  <Phone size={13} className="text-[#3f7449]" />
                  <span>WhatsApp cadastrado: <strong>{currentProducer.phone}</strong></span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsEditingProfile(true)}
                className="button button-ghost text-xs px-4 py-2.5 rounded-lg flex items-center gap-2 cursor-pointer"
              >
                <Edit3 size={15} />
                <span>Editar Meu Perfil / WhatsApp</span>
              </button>

              <button
                type="button"
                onClick={onOpenCreateProduct}
                className="button button-primary text-xs px-5 py-2.5 rounded-lg flex items-center gap-2 cursor-pointer shadow-md"
              >
                <Plus size={16} />
                <span>+ Novo Produto</span>
              </button>
            </div>
          </div>

          {profileSavedToast && (
            <div className="mt-4 p-3 bg-green-50 border border-green-200 text-green-800 text-xs rounded-lg flex items-center gap-2">
              <CheckCircle2 size={16} className="text-green-600" />
              <span>Seus dados de perfil e WhatsApp foram atualizados com sucesso!</span>
            </div>
          )}
        </div>
      </section>

      {/* Metrics Strip */}
      <section className="bg-white border-b border-[#dfe4dc] py-4">
        <div className="shell grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-[#f8f4eb] p-4 rounded-xl border border-[#dfe4dc] flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#677269] block">
                Total de Produtos
              </span>
              <strong className="text-2xl font-serif text-[#18231d]">
                {myProducts.length}
              </strong>
            </div>
            <div className="w-10 h-10 rounded-full bg-white text-[#173f2a] flex items-center justify-center shadow-xs">
              <ShoppingBag size={20} />
            </div>
          </div>

          <div className="bg-emerald-50/60 p-4 rounded-xl border border-emerald-200 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 block">
                Produtos Ativos (Na Vitrine)
              </span>
              <strong className="text-2xl font-serif text-emerald-900">
                {activeCount}
              </strong>
            </div>
            <div className="w-10 h-10 rounded-full bg-white text-emerald-600 flex items-center justify-center shadow-xs">
              <CheckCircle2 size={20} />
            </div>
          </div>

          <div className="bg-amber-50/60 p-4 rounded-xl border border-amber-200 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800 block">
                Produtos Inativos (Ocultos)
              </span>
              <strong className="text-2xl font-serif text-amber-900">
                {inactiveCount}
              </strong>
            </div>
            <div className="w-10 h-10 rounded-full bg-white text-amber-600 flex items-center justify-center shadow-xs">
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
              Alterne o botão para ativar ou inativar o produto imediatamente na vitrine pública.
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

        {myProducts.length === 0 ? (
          <div className="bg-[#f8f4eb] rounded-2xl p-12 text-center border-2 border-dashed border-[#dfe4dc]">
            <ShoppingBag size={48} className="mx-auto text-[#677269] mb-3" />
            <h3 className="font-serif text-xl font-bold text-[#18231d] mb-1">
              Você ainda não tem produtos cadastrados
            </h3>
            <p className="text-xs text-[#677269] max-w-md mx-auto mb-5">
              Cadastre suas colheitas, doces, verduras ou cereais para que os clientes da Associação possam fazer pedidos pelo WhatsApp.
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
                <thead className="bg-[#f8f4eb] text-[#677269] text-[11px] font-bold uppercase tracking-wider border-b border-[#dfe4dc]">
                  <tr>
                    <th className="py-3 px-4">Produto</th>
                    <th className="py-3 px-4">Tipo / Categoria</th>
                    <th className="py-3 px-4">Preço / Unidade</th>
                    <th className="py-3 px-4">Situação (Vitrine)</th>
                    <th className="py-3 px-4 text-right">Ações</th>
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
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={product.image}
                              alt={product.name}
                              className="w-12 h-12 rounded-lg object-cover border border-[#dfe4dc] shrink-0"
                            />
                            <div>
                              <strong className="text-sm font-semibold text-[#18231d] block">
                                {product.name}
                              </strong>
                              {product.tag && (
                                <span className="inline-block bg-[#dfe9dc] text-[#173f2a] text-[10px] font-bold px-1.5 py-0.5 rounded">
                                  {product.tag}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Tipo / Categoria */}
                        <td className="py-3 px-4">
                          <span className="text-xs font-semibold text-[#18231d] block">
                            {product.type}
                          </span>
                          <span className="text-[11px] text-[#677269]">
                            {product.category}
                          </span>
                        </td>

                        {/* Preço / Unidade */}
                        <td className="py-3 px-4">
                          <strong className="text-sm font-serif font-bold text-[#173f2a] block">
                            {formatCurrency(product.price)}
                          </strong>
                          <span className="text-[11px] text-[#677269]">
                            por {product.unit}
                          </span>
                        </td>

                        {/* Toggle Situação (RF12) */}
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => onToggleStatus(product.id)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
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
                            <span>{isActive ? "Ativo (Visível)" : "Inativo (Oculto)"}</span>
                          </button>
                        </td>

                        {/* Ações (RF11) */}
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onOpenEditProduct(product)}
                              className="p-1.5 rounded-md border border-[#dfe4dc] text-[#173f2a] hover:bg-[#f0f5ed] transition-colors"
                              title="Editar dados do produto"
                            >
                              <Edit3 size={15} />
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
                              className="p-1.5 rounded-md border border-red-200 text-red-600 hover:bg-red-50 transition-colors"
                              title="Excluir produto"
                            >
                              <Trash2 size={15} />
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
            onClick={() => setIsEditingProfile(false)}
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
                onClick={() => setIsEditingProfile(false)}
                className="text-white/80 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="p-6 space-y-4">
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
                  Este é o número que os clientes acionam ao finalizar a cesta com seus produtos.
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
                  onClick={() => setIsEditingProfile(false)}
                  className="px-4 py-2 rounded-lg border border-[#dfe4dc] text-xs font-semibold text-[#677269]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="button button-primary text-xs px-5 py-2 rounded-lg flex items-center gap-1.5"
                >
                  <Check size={14} />
                  <span>Salvar Dados</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
