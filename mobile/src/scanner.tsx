import React from 'react'
import { CameraView, useCameraPermissions } from 'expo-camera'
import { Btn, Muted } from './ui'
export function Scanner({ read, failed }: { read: (value: string) => void; failed: () => void }) {
  const [permission, request] = useCameraPermissions()
  if (!permission?.granted)
    return (
      <>
        <Muted>Cho phép dùng camera để đọc mã trên phiếu. Bạn cũng có thể nhập mã bằng tay.</Muted>
        <Btn
          onPress={async () => {
            try {
              if (!(await request()).granted) failed()
            } catch {
              failed()
            }
          }}
        >
          Cho phép camera
        </Btn>
      </>
    )
  return (
    <CameraView
      style={{ height: 250, borderRadius: 16 }}
      facing="back"
      barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
      onMountError={failed}
      onBarcodeScanned={(e) => read(e.data)}
    />
  )
}
