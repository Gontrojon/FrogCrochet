// Reduce una foto a JPEG de como mucho `max` px de lado, como texto data: para guardarla y exportarla.
export async function reducirFoto(archivo, max = 1600) {
  const img = await createImageBitmap(archivo)
  const k = Math.min(1, max / Math.max(img.width, img.height))
  const c = document.createElement('canvas')
  c.width = Math.round(img.width * k)
  c.height = Math.round(img.height * k)
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
  img.close()
  return c.toDataURL('image/jpeg', 0.85)
}
