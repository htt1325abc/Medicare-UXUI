import React from 'react'
import { Image, Platform, View } from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import { File } from 'expo-file-system'
import { Camera, ImagePlus, RotateCcw, Trash2 } from 'lucide-react-native'
import { Avatar, Card, Hit, Muted, T, c, flex, row, useApp } from './ui'

// Undefined leaves the server value untouched, null explicitly removes it.
export type PortraitDraft = { base64: string; uri: string } | null | undefined

async function readPortrait(asset: ImagePicker.ImagePickerAsset) {
  const max = 5 * 1024 * 1024
  if ((asset.fileSize ?? 0) > max) throw Error('Ảnh vượt quá 5 MB. Hãy chọn ảnh nhỏ hơn.')
  if (!asset.width || !asset.height || asset.width * asset.height > 32000000)
    throw Error('Chọn ảnh có độ phân giải tối đa 32 MP.')
  const base64 =
    Platform.OS === 'web'
      ? await new Promise<string>((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = () => resolve(String(reader.result).split(',')[1])
          reader.onerror = () => reject(Error('Không đọc được ảnh. Hãy thử ảnh khác.'))
          reader.readAsDataURL(asset.file!)
        })
      : await new File(asset.uri).base64()
  if (base64.length > Math.ceil(max / 3) * 4) throw Error('Ảnh vượt quá 5 MB. Hãy chọn ảnh nhỏ hơn.')
  const mime = base64.startsWith('/9j/')
    ? 'jpeg'
    : base64.startsWith('iVBORw0KGgo')
      ? 'png'
      : base64.startsWith('UklGR')
        ? 'webp'
        : null
  if (!mime) throw Error('Hãy chọn ảnh JPG, PNG hoặc WebP.')
  return { base64, uri: 'data:image/' + mime + ';base64,' + base64 }
}

type Props = {
  name: string
  photo?: string | number | null
  draft: PortraitDraft
  onChange: (value: PortraitDraft) => void
  picking: boolean
  onPicking: (value: boolean) => void
}

export function DoctorPortrait({ name, photo, draft, onChange, picking, onPicking }: Props) {
  const { toast, busy } = useApp()
  const hasPhoto = draft === undefined ? photo != null : !!draft
  const label = hasPhoto ? 'Đổi ảnh' : 'Chọn ảnh'
  async function pick() {
    if (picking || busy) return
    onPicking(true)
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: Platform.OS !== 'web',
        aspect: [1, 1],
        quality: 0.88,
      })
      if (result.canceled) return
      const asset = result.assets[0]
      try {
        onChange(await readPortrait(asset))
      } catch (error) {
        toast(
          error instanceof Error && !(error instanceof TypeError)
            ? error.message
            : 'Không đọc được ảnh. Hãy thử ảnh khác.',
        )
      } finally {
        if (Platform.OS === 'web') URL.revokeObjectURL(asset.uri)
      }
    } catch {
      toast('Không mở được ảnh. Hãy kiểm tra quyền truy cập thư viện và thử lại.')
    } finally {
      onPicking(false)
    }
  }
  const locked = picking || busy
  return (
    <Card style={[row, { gap: 16, paddingVertical: 12 }]}>
      <Hit label={label + ' đại diện bác sĩ'} onPress={pick} disabled={locked}>
        <View
          style={{ padding: 3, borderRadius: 48, borderWidth: 1.5, borderColor: draft ? c.aqua : c.line }}
        >
          {draft ? (
            <Image
              accessibilityLabel="Xem trước ảnh bác sĩ"
              source={{ uri: draft.uri }}
              resizeMode="cover"
              style={{ width: 76, height: 76, borderRadius: 38, backgroundColor: c.white }}
            />
          ) : (
            <Avatar photo={draft === null ? null : photo} name={name.trim()} size={76} />
          )}
        </View>
        <View
          style={{
            position: 'absolute',
            right: 0,
            bottom: 0,
            padding: 6,
            borderRadius: 18,
            backgroundColor: c.blue,
            borderColor: c.white,
            borderWidth: 2,
          }}
        >
          <Camera size={15} color={c.white} />
        </View>
      </Hit>
      <View style={[flex, { gap: 3 }]}>
        <T w={700} s={16}>
          Ảnh đại diện
        </T>
        <Muted s={12}>
          {picking
            ? 'Đang chọn ảnh…'
            : draft === null
              ? 'Ảnh sẽ được gỡ khi lưu.'
              : draft
                ? 'Ảnh mới chưa được lưu.'
                : 'JPG, PNG, WebP · Tối đa 5 MB'}
        </Muted>
        <View style={[row, { flexWrap: 'wrap', columnGap: 16, rowGap: 0 }]}>
          <Hit onPress={pick} disabled={locked} style={[row, { minHeight: 42, gap: 5 }]}>
            <ImagePlus size={16} color={c.blue} />
            <T color={c.blue} w={700} s={14}>
              {label}
            </T>
          </Hit>
          {draft !== undefined ? (
            <Hit
              onPress={() => onChange(undefined)}
              disabled={locked}
              style={[row, { minHeight: 42, gap: 4 }]}
            >
              <RotateCcw size={15} color={c.muted} />
              <T color={c.muted} w={600} s={13}>
                Hoàn tác
              </T>
            </Hit>
          ) : hasPhoto ? (
            <Hit onPress={() => onChange(null)} disabled={locked} style={[row, { minHeight: 42, gap: 4 }]}>
              <Trash2 size={15} color={c.red} />
              <T color={c.red} w={600} s={13}>
                Gỡ ảnh
              </T>
            </Hit>
          ) : null}
        </View>
      </View>
    </Card>
  )
}
