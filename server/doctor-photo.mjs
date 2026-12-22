import { randomUUID } from 'node:crypto'
import sharp from 'sharp'
import { rows } from './db.mjs'

const maxBytes = 5 * 1024 * 1024
function invalid(message) {
  throw Object.assign(Error(message), { status: 400 })
}

// Omission keeps the existing portrait. Only an explicit null removes it.
export async function saveDoctorPhoto(id, upload) {
  if (upload === undefined) return
  if (upload === null) {
    await rows('delete from doctor_photos where doctor=$1', id)
    await rows('update doctors set photo=null where id=$1', id)
    return
  }
  if (typeof upload !== 'string' || !upload) invalid('Ảnh không hợp lệ.')
  if (upload.length > Math.ceil(maxBytes / 3) * 4) invalid('Ảnh không được vượt quá 5 MB.')
  const input = Buffer.from(upload, 'base64')
  if (input.length > maxBytes || input.toString('base64') !== upload) invalid('Dữ liệu ảnh không hợp lệ.')
  const signature = input.subarray(0, 3).toString('hex')
  const webp = input.toString('latin1', 0, 4) === 'RIFF' && input.toString('latin1', 8, 12) === 'WEBP'
  if (!webp && signature !== 'ffd8ff' && signature !== '89504e') invalid('Chọn ảnh JPG, PNG hoặc WebP.')
  let jpeg
  try {
    jpeg = await sharp(input, { limitInputPixels: 32000000, failOn: 'warning' })
      .autoOrient()
      .resize(360, 360, { fit: 'cover', position: 'centre' })
      .flatten({ background: '#ffffff' })
      .jpeg({ quality: 85 })
      .toBuffer()
  } catch {
    invalid('Không đọc được ảnh. Chọn ảnh khác có độ phân giải tối đa 32 MP.')
  }
  await rows(
    `insert into doctor_photos (doctor,version,jpeg) values ($1,$2,$3)
     on conflict(doctor) do update set version=excluded.version, jpeg=excluded.jpeg`,
    id,
    randomUUID(),
    jpeg,
  )
}
