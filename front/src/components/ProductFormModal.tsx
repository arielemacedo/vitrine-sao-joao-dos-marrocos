import { obterCategoriaDoTipo, TIPOS_PRODUTO } from "../data/tiposProduto"

import { interpretarPrecoProduto } from "../utils/validacao"

import { formatUnit } from "../utils/format"

import React, { useEffect, useRef, useState } from "react"

import { Product, ProductUnit, ProductStatus } from "../types"

import { readProductImage } from "../utils/productImage"

import { X, Check, Image as ImageIcon, Upload } from "lucide-react"

interface ProductFormModalProps {
  isOpen: boolean

  onClose: () => void

  producerId: string

  editingProduct?: Product | null

  /** `imagem` só vem quando o produtor escolheu uma foto nova. */
  onSaveProduct: (product: Product, imagem?: Blob) => void | Promise<void>
}

export const ProductFormModal: React.FC<ProductFormModalProps> = ({
  isOpen,

  onClose,

  producerId,

  editingProduct,

  onSaveProduct,
}) => {
  const isEditing = Boolean(editingProduct)

  // Form states based on RN02

  const [name, setName] = useState(editingProduct?.name || "")

  const [type, setType] = useState(
    obterCategoriaDoTipo(editingProduct?.type || "")
      ? editingProduct!.type
      : "",
  )

  const category = obterCategoriaDoTipo(type)

  const [priceStr, setPriceStr] = useState(
    editingProduct?.price ? String(editingProduct.price) : "",
  )

  const [unit, setUnit] = useState<ProductUnit>(editingProduct?.unit || "KG")

  const [description, setDescription] = useState(
    editingProduct?.description || "",
  )

  // `image` é o que aparece na prévia: a URL atual do produto ou a foto nova escolhida.
  const [image, setImage] = useState(
    editingProduct?.image || "",
  )

  const [imageFile, setImageFile] = useState<Blob | null>(null)

  const previewUrl = useRef<string | null>(null)

  const liberarPrevia = () => {
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current)
    previewUrl.current = null
  }

  useEffect(() => liberarPrevia, [])

  const [status, setStatus] = useState<ProductStatus>(
    editingProduct?.status || "Ativo",
  )

  const [errors, setErrors] = useState<Record<string, string>>({})

  const [imageLoading, setImageLoading] = useState(false)

  const [salvando, setSalvando] = useState(false)

  const salvamentoEmAndamento = useRef(false)

  const fecharFormulario = () => {
    if (!salvamentoEmAndamento.current) onClose()
  }

  if (!isOpen) return null

  const handleImageUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0]

    event.target.value = ""

    if (!file) return

    setImageLoading(true)

    setErrors((current) => ({ ...current, image: "" }))

    try {
      const uploadedImage = await readProductImage(file)

      liberarPrevia()

      previewUrl.current = URL.createObjectURL(uploadedImage)

      setImage(previewUrl.current)

      setImageFile(uploadedImage)
    } catch (error) {
      setErrors((current) => ({
        ...current,
        image:
          error instanceof Error
            ? error.message
            : "Não foi possível carregar a foto.",
      }))
    } finally {
      setImageLoading(false)
    }
  }

  const validate = () => {
    const errs: Record<string, string> = {}

    if (!name.trim()) errs.name = "Nome do produto é obrigatório."

    if (!category) errs.type = "Selecione um tipo da lista."

    if (!unit) errs.unit = "Unidade de medida é obrigatória (kg ou un.)."

    if (!image.trim() || (!isEditing && !imageFile)) errs.image = "Foto é obrigatória."

    const numericPrice = interpretarPrecoProduto(priceStr)

    if (!Number.isFinite(numericPrice)) {
      errs.price =
        "Informe um preço maior que zero, com até duas casas decimais."
    }

    setErrors(errs)

    return Object.keys(errs).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (
      salvamentoEmAndamento.current ||
      imageLoading ||
      !validate() ||
      !category
    )
      return

    const numericPrice = interpretarPrecoProduto(priceStr)

    const productData: Product = {
      id: editingProduct?.id || `p-${crypto.randomUUID()}`,

      producerId: editingProduct?.producerId || producerId,

      name: name.trim(),

      type: type.trim(),

      category,

      price: numericPrice,

      unit,

      description: description.trim() || undefined,

      image: image.trim(),

      status: isEditing ? status : "Ativo",
    }

    salvamentoEmAndamento.current = true

    setSalvando(true)

    try {
      await onSaveProduct(productData, imageFile ?? undefined)

      onClose()
    } catch (error) {
      setErrors((current) => ({
        ...current,
        save:
          error instanceof Error
            ? error.message
            : "Não foi possível salvar o produto.",
      }))
    } finally {
      salvamentoEmAndamento.current = false

      setSalvando(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#091b12]/60 backdrop-blur-xs transition-opacity"
        onClick={fecharFormulario}
      />

      {/* Modal Dialog */}
      <div className="relative w-full max-w-3xl max-h-[92vh] flex flex-col bg-[#fffdf8] rounded-2xl shadow-2xl border border-[#dfe4dc] overflow-hidden z-10 animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="bg-[#173f2a] text-white px-6 py-4 flex items-center justify-between shrink-0">
          <div>
            <h2 className="font-serif text-2xl font-bold text-white">
              {isEditing ? "Editar produto" : "Cadastrar produto"}
            </h2>
          </div>
          <button
            type="button"
            onClick={fecharFormulario}
            aria-label="Fechar cadastro de produto"
            className="text-white/80 hover:text-white hover:bg-white/10 w-9 h-9 rounded-full flex items-center justify-center transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Modal Body with Scroll */}
        <div className="p-6 overflow-y-auto flex-1">
          <form id="product-form" onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="product-photo"
                className="block text-sm font-semibold text-[#18231d] mb-2"
              >
                Foto do produto <span className="text-red-500">*</span>
              </label>
              <div className="flex items-center gap-4 rounded-xl border border-[#dfe4dc] bg-white p-3">
                <div className="h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-[#f0f5ed]">
                  {image ? (
                    <img
                      src={image}
                      alt="Prévia da foto do produto"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-[#677269]">
                      <ImageIcon size={28} aria-hidden="true" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <label
                    className={`inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#dfe4dc] px-3 py-2 text-sm font-semibold text-[#173f2a] hover:bg-[#f0f5ed] focus-within:outline-2 focus-within:outline-[#3f7449] ${
                      imageLoading ? "opacity-60" : "cursor-pointer"
                    }`}
                  >
                    <Upload size={16} aria-hidden="true" />
                    {imageLoading
                      ? "Preparando foto…"
                      : image
                        ? "Trocar foto"
                        : "Escolher foto"}
                    <input
                      id="product-photo"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      disabled={imageLoading || salvando}
                      onChange={handleImageUpload}
                      aria-describedby="product-photo-help product-photo-error"
                      aria-invalid={Boolean(errors.image)}
                      className="sr-only"
                    />
                  </label>
                  <p
                    id="product-photo-help"
                    className="mt-2 text-xs text-[#677269]"
                  >
                    JPG, PNG ou WebP, até 10 MB.
                  </p>
                  <p role="status" className="sr-only">
                    {imageLoading
                      ? "Preparando foto"
                      : image
                        ? "Foto pronta"
                        : "Nenhuma foto selecionada"}
                  </p>
                </div>
              </div>
              <p
                id="product-photo-error"
                role="alert"
                className="mt-1 text-xs text-red-600"
              >
                {errors.image}
              </p>
            </div>

            {/* Nome do Produto & Tipo do Produto (RN02) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-[#18231d] mb-1.5">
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
                <label
                  htmlFor="product-type"
                  className="block text-sm font-semibold text-[#18231d] mb-1.5"
                >
                  Tipo do Produto <span className="text-red-500">*</span>
                </label>
                <select
                  id="product-type"
                  aria-invalid={Boolean(errors.type)}
                  aria-describedby="product-type-help"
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
                >
                  <option value="">Selecione o tipo</option>
                  {TIPOS_PRODUTO.map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
                <p
                  id="product-type-help"
                  className="mt-1 text-xs text-[#677269]"
                >
                  {editingProduct && !obterCategoriaDoTipo(editingProduct.type)
                    ? `Tipo anterior: ${editingProduct.type}. Escolha um tipo da lista atual para salvar.`
                    : "A categoria é definida automaticamente pelo tipo."}
                </p>
                {errors.type && (
                  <p className="text-xs text-red-600 mt-1">{errors.type}</p>
                )}
              </div>
            </div>

            {/* Categoria, Unidade & Preço (RN02) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="product-category"
                  className="block text-sm font-semibold text-[#18231d] mb-1.5"
                >
                  Categoria
                </label>
                <input
                  id="product-category"
                  readOnly
                  value={category || ""}
                  placeholder="Definida pelo tipo"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#dfe4dc] bg-[#f8f4eb] text-sm text-[#677269]"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#18231d] mb-1.5">
                  Unidade de Medida <span className="text-red-500">*</span>
                </label>
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value as ProductUnit)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#dfe4dc] bg-white text-sm text-[#18231d] focus:outline-none focus:ring-2 focus:ring-[#3f7449]"
                >
                  <option value="KG">kg (quilograma)</option>
                  <option value="UN">un. (unidade / maço / pote)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#18231d] mb-1.5">
                  Preço por {formatUnit(unit)} (R$){" "}
                  <span className="text-red-500">*</span>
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

            <div>
              <label className="block text-sm font-semibold text-[#18231d] mb-1.5">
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

            {errors.save && (
              <p role="alert" className="text-sm text-red-600">
                {errors.save}
              </p>
            )}

            {/* Situação disponível apenas na edição */}
            {isEditing && (
              <div className="p-3 rounded-xl bg-[#f8f4eb] border border-[#dfe4dc] flex flex-wrap gap-3 items-center justify-between">
                <div>
                  <strong className="text-sm font-semibold text-[#18231d] block">
                    Visibilidade na vitrine
                  </strong>
                  <p className="text-xs text-[#677269]">
                    {status === "Ativo"
                      ? "Visível para os clientes."
                      : "Oculto para os clientes."}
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
            )}
          </form>
        </div>

        {/* Modal Footer */}
        <div className="bg-[#fffdf8] border-t border-[#dfe4dc] px-6 py-4 flex items-center justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={fecharFormulario}
            className="px-5 py-2.5 rounded-lg border border-[#dfe4dc] text-sm font-semibold text-[#677269] hover:bg-gray-100 transition-colors"
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="product-form"
            disabled={imageLoading || salvando}
            className="button button-primary disabled:opacity-50 disabled:cursor-wait text-sm px-6 py-2.5 rounded-lg flex items-center gap-2 cursor-pointer"
          >
            <Check size={16} />
            <span>
              {salvando
                ? "Salvando…"
                : isEditing
                  ? "Salvar Alterações"
                  : "Cadastrar Produto"}
            </span>
          </button>
        </div>
      </div>
    </div>
  )
}
