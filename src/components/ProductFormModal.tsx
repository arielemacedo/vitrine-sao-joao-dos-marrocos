import React, { useState } from "react"
import {
  Product,
  ProductCategory,
  ProductImageAttribution,
  ProductUnit,
  ProductStatus,
} from "../types"
import { PRESET_IMAGES } from "../data/mockData"
import { formatCurrency } from "../utils/whatsapp"
import {
  X,
  Check,
  Image as ImageIcon,
  Sparkles,
  Tag,
  DollarSign,
  Info,
} from "lucide-react"

interface ProductFormModalProps {
  isOpen: boolean
  onClose: () => void
  producerId: string
  editingProduct?: Product | null
  onSaveProduct: (product: Product) => void
}

const CATEGORIES: ProductCategory[] = [
  "Verdura",
  "Fruta",
  "Doces",
  "Hortaliças",
  "Polpas",
  "Cereais",
]

const UNITS: ProductUnit[] = ["KG", "UN"]

export const ProductFormModal: React.FC<ProductFormModalProps> = ({
  isOpen,
  onClose,
  producerId,
  editingProduct,
  onSaveProduct,
}) => {
  if (!isOpen) return null

  const isEditing = Boolean(editingProduct)

  // Form states based on RN02
  const [name, setName] = useState(editingProduct?.name || "")
  const [type, setType] = useState(editingProduct?.type || "")
  const [category, setCategory] = useState<ProductCategory>(
    editingProduct?.category || "Hortaliças",
  )
  const [priceStr, setPriceStr] = useState(
    editingProduct?.price ? String(editingProduct.price) : "",
  )
  const [unit, setUnit] = useState<ProductUnit>(editingProduct?.unit || "KG")
  const [description, setDescription] = useState(
    editingProduct?.description || "",
  )
  const [image, setImage] = useState(
    editingProduct?.image || PRESET_IMAGES[0].url,
  )
  const [imageAttribution, setImageAttribution] =
    useState<ProductImageAttribution | undefined>(
      editingProduct?.imageAttribution,
    )
  const [status, setStatus] = useState<ProductStatus>(
    editingProduct?.status || "Ativo",
  )
  const [tag, setTag] = useState(editingProduct?.tag || "")
  const [errors, setErrors] = useState<Record<string, string>>({})

  const validate = () => {
    const errs: Record<string, string> = {}
    if (!name.trim()) errs.name = "Nome do produto é obrigatório."
    if (!type.trim())
      errs.type =
        "Tipo do produto é obrigatório (ex: Banana Prata, Couve Manteiga)."
    if (!category) errs.category = "Categoria é obrigatória."
    if (!unit) errs.unit = "Unidade de medida é obrigatória (KG ou UN)."
    if (!image.trim()) errs.image = "Foto é obrigatória."

    const numericPrice = parseFloat(priceStr.replace(",", "."))
    if (isNaN(numericPrice) || numericPrice <= 0) {
      errs.price = "Preço deve ser um valor numérico positivo."
    }

    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return

    const numericPrice = parseFloat(priceStr.replace(",", "."))

    const productData: Product = {
      id: editingProduct?.id || `p-${Date.now()}`,
      producerId: editingProduct?.producerId || producerId,
      name: name.trim(),
      type: type.trim(),
      category,
      price: numericPrice,
      unit,
      description: description.trim() || undefined,
      image: image.trim(),
      imageAttribution,
      status, // RN02: Padrão Ativo na criação
      tag: tag.trim() || undefined,
    }

    onSaveProduct(productData)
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
      <div className="relative w-full max-w-3xl max-h-[92vh] flex flex-col bg-[#fffdf8] rounded-2xl shadow-2xl border border-[#dfe4dc] overflow-hidden z-10 animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="bg-[#173f2a] text-white px-6 py-4 flex items-center justify-between shrink-0">
          <div>
            <span className="text-[11px] font-bold text-[#adc8a9] uppercase tracking-wider block">
              {isEditing ? "Gestão de Produtos" : "Novo Cadastro"}
            </span>
            <h2 className="font-serif text-2xl font-bold text-white">
              {isEditing ? "Editar Produto" : "Cadastrar Novo Produto Rural"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-white/80 hover:text-white hover:bg-white/10 w-9 h-9 rounded-full flex items-center justify-center transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Modal Body with Scroll */}
        <div className="p-6 overflow-y-auto flex-1">
          <form id="product-form" onSubmit={handleSubmit} className="space-y-6">
            {/* Foto (Obrigatória - RN02) */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#18231d] mb-1.5">
                Foto do Produto{" "}
                <span className="text-red-500">* (Obrigatória)</span>
              </label>
              <div className="flex flex-col sm:flex-row gap-4 items-start">
                <div className="relative w-32 h-32 rounded-xl overflow-hidden border-2 border-[#dfe4dc] bg-[#f0f5ed] shrink-0">
                  {image ? (
                    <img
                      src={image}
                      alt="Preview"
                      className="w-full h-full object-cover"
                      onError={() =>
                        setErrors((e) => ({
                          ...e,
                          image: "URL da foto inválida.",
                        }))
                      }
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#677269]">
                      <ImageIcon size={32} />
                    </div>
                  )}
                </div>

                <div className="flex-1 w-full space-y-2">
                  <input
                    type="url"
                    placeholder="URL direta da imagem (ex: https://...)"
                    value={image}
                    onChange={(e) => {
                      setImage(e.target.value)
                      setImageAttribution(undefined)
                      if (errors.image) setErrors((e) => ({ ...e, image: "" }))
                    }}
                    className={`w-full px-3.5 py-2.5 rounded-lg border text-sm text-[#18231d] ${
                      errors.image
                        ? "border-red-400 bg-red-50"
                        : "border-[#dfe4dc] bg-white"
                    } focus:outline-none focus:ring-2 focus:ring-[#3f7449]`}
                  />
                  {errors.image && (
                    <p className="text-xs text-red-600">{errors.image}</p>
                  )}

                  {/* Preset quick image picker */}
                  <div>
                    <span className="text-[11px] font-semibold text-[#677269] block mb-1">
                      Ou escolha uma foto de referência rural:
                    </span>
                    <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-1 bg-[#f8f4eb] rounded-lg border border-[#dfe4dc]">
                      {PRESET_IMAGES.map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            setImage(preset.url)
                            setImageAttribution(preset.attribution)
                            setErrors((e) => ({ ...e, image: "" }))
                          }}
                          className={`text-[11px] px-2.5 py-1 rounded-md border transition-all ${
                            image === preset.url
                              ? "bg-[#173f2a] text-white border-[#173f2a] font-bold"
                              : "bg-white text-[#18231d] border-[#dfe4dc] hover:border-[#3f7449]"
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Nome do Produto & Tipo do Produto (RN02) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#18231d] mb-1.5">
                  Nome do Produto <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="ex: Couve Manteiga Orgânica"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value)
                    if (errors.name) setErrors((e) => ({ ...e, name: "" }))
                  }}
                  className={`w-full px-3.5 py-2.5 rounded-lg border text-sm text-[#18231d] ${
                    errors.name
                      ? "border-red-400 bg-red-50"
                      : "border-[#dfe4dc] bg-white"
                  } focus:outline-none focus:ring-2 focus:ring-[#3f7449]`}
                />
                {errors.name && (
                  <p className="text-xs text-red-600 mt-1">{errors.name}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#18231d] mb-1.5">
                  Tipo do Produto <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="ex: Couve Manteiga, Banana Prata, etc."
                  value={type}
                  onChange={(e) => {
                    setType(e.target.value)
                    if (errors.type) setErrors((e) => ({ ...e, type: "" }))
                  }}
                  className={`w-full px-3.5 py-2.5 rounded-lg border text-sm text-[#18231d] ${
                    errors.type
                      ? "border-red-400 bg-red-50"
                      : "border-[#dfe4dc] bg-white"
                  } focus:outline-none focus:ring-2 focus:ring-[#3f7449]`}
                />
                {errors.type && (
                  <p className="text-xs text-red-600 mt-1">{errors.type}</p>
                )}
              </div>
            </div>

            {/* Categoria, Unidade & Preço (RN02) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#18231d] mb-1.5">
                  Categoria / Filtro <span className="text-red-500">*</span>
                </label>
                <select
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as ProductCategory)
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#dfe4dc] bg-white text-sm text-[#18231d] focus:outline-none focus:ring-2 focus:ring-[#3f7449]"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#18231d] mb-1.5">
                  Unidade de Medida <span className="text-red-500">*</span>
                </label>
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value as ProductUnit)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#dfe4dc] bg-white text-sm text-[#18231d] focus:outline-none focus:ring-2 focus:ring-[#3f7449]"
                >
                  <option value="KG">KG (Quilograma)</option>
                  <option value="UN">UN (Unidade / Maço / Pote)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#18231d] mb-1.5">
                  Preço por {unit} (R$) <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-[#677269]">
                    R$
                  </span>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="0,00"
                    value={priceStr}
                    onChange={(e) => {
                      setPriceStr(e.target.value)
                      if (errors.price)
                        setErrors((err) => ({ ...err, price: "" }))
                    }}
                    className={`w-full pl-9 pr-3.5 py-2.5 rounded-lg border text-sm text-[#18231d] ${
                      errors.price
                        ? "border-red-400 bg-red-50"
                        : "border-[#dfe4dc] bg-white"
                    } focus:outline-none focus:ring-2 focus:ring-[#3f7449]`}
                  />
                </div>
                {errors.price && (
                  <p className="text-xs text-red-600 mt-1">{errors.price}</p>
                )}
              </div>
            </div>

            {/* Descrição (Opcional - RN02) & Selo/Tag */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#18231d] mb-1.5">
                  Descrição do Produto{" "}
                  <span className="text-[#677269] font-normal">(Opcional)</span>
                </label>
                <textarea
                  rows={2}
                  placeholder="ex: Colhido fresco no início da manhã, sem adubação química..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-[#dfe4dc] bg-white text-sm text-[#18231d] placeholder-[#a0aba2] focus:outline-none focus:ring-2 focus:ring-[#3f7449]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#18231d] mb-1.5">
                  Destaque / Selo{" "}
                  <span className="text-[#677269] font-normal">(Opcional)</span>
                </label>
                <input
                  type="text"
                  placeholder="ex: Orgânico, Safra Nova..."
                  value={tag}
                  onChange={(e) => setTag(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-[#dfe4dc] bg-white text-sm text-[#18231d] placeholder-[#a0aba2] focus:outline-none focus:ring-2 focus:ring-[#3f7449]"
                />
              </div>
            </div>

            {/* Situação (RN01, RN02, RF12) */}
            <div className="p-4 rounded-xl bg-[#f8f4eb] border border-[#dfe4dc] flex items-center justify-between">
              <div>
                <strong className="text-sm font-semibold text-[#18231d] block">
                  Situação do Produto na Vitrine
                </strong>
                <p className="text-xs text-[#677269]">
                  {status === "Ativo"
                    ? "✓ O produto está ATIVO e visível para todos os clientes na vitrine pública."
                    : "✕ O produto está INATIVO e oculto da vitrine pública."}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStatus("Ativo")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    status === "Ativo"
                      ? "bg-[#173f2a] text-white shadow-xs"
                      : "bg-white text-[#677269] border border-[#dfe4dc]"
                  }`}
                >
                  Ativo
                </button>
                <button
                  type="button"
                  onClick={() => setStatus("Inativo")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    status === "Inativo"
                      ? "bg-red-600 text-white shadow-xs"
                      : "bg-white text-[#677269] border border-[#dfe4dc]"
                  }`}
                >
                  Inativo
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* Modal Footer */}
        <div className="bg-[#fffdf8] border-t border-[#dfe4dc] px-6 py-4 flex items-center justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-lg border border-[#dfe4dc] text-sm font-semibold text-[#677269] hover:bg-gray-100 transition-colors"
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="product-form"
            className="button button-primary text-sm px-6 py-2.5 rounded-lg flex items-center gap-2 cursor-pointer"
          >
            <Check size={16} />
            <span>{isEditing ? "Salvar Alterações" : "Cadastrar Produto"}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
