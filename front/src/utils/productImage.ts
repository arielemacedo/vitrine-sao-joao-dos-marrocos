// O backend aceita até 5 MB (UPLOAD_MAX_MB); a foto reduzida costuma ficar bem abaixo disso.
const LIMITE_ENVIO_BYTES = 5 * 1024 * 1024

/** Reduz a foto para no máximo 1200 px e devolve um arquivo JPEG pronto para envio. */
export async function readProductImage(file: File): Promise<Blob> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Escolha uma foto JPG, PNG ou WebP.")
  }

  if (file.size > 10 * 1024 * 1024) {
    throw new Error("A foto deve ter até 10 MB.")
  }

  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("Não foi possível abrir essa foto. Escolha outro arquivo.")
  })

  try {
    const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height))

    const canvas = document.createElement("canvas")

    canvas.width = Math.max(1, Math.round(bitmap.width * scale))

    canvas.height = Math.max(1, Math.round(bitmap.height * scale))

    const context = canvas.getContext("2d")

    if (!context) throw new Error("Não foi possível preparar a foto.")

    context.fillStyle = "#ffffff"

    context.fillRect(0, 0, canvas.width, canvas.height)

    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)

    const imagem = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.8),
    )

    if (!imagem) throw new Error("Não foi possível preparar a foto.")

    if (imagem.size > LIMITE_ENVIO_BYTES) {
      throw new Error("A foto ficou grande demais. Escolha outra imagem.")
    }

    return imagem
  } finally {
    bitmap.close()
  }
}
