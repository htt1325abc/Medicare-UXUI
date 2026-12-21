import { Platform } from 'react-native'
import * as SecureStore from 'expo-secure-store'
export const API =
  process.env.EXPO_PUBLIC_API_URL ||
  (Platform.OS === 'web'
    ? !/^808[1-9]$/.test(location.port)
      ? location.origin
      : 'http://127.0.0.1:4310'
    : Platform.OS === 'android' && /sdk|emulator/i.test(Platform.constants.Model || '')
      ? 'http://10.0.2.2:4310'
      : 'http://127.0.0.1:4310')
export const save = async (key: string, v: string) =>
  Platform.OS === 'web' ? sessionStorage.setItem(key, v) : SecureStore.setItemAsync(key, v)
export const load = async (key: string) =>
  Platform.OS === 'web' ? sessionStorage.getItem(key) : SecureStore.getItemAsync(key)
export async function request(op: string, b: any = {}, token = '') {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), 15000)
  try {
    const res = await fetch(API + '/api/' + op, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify(b),
      signal: ctrl.signal,
    })
    const body = await res.json()
    if (!res.ok)
      throw Object.assign(new Error(body.error || 'Thao tác chưa thành công.'), { status: res.status })
    return body
  } catch (e: any) {
    if (e.status) throw e
    throw Error('Chưa kết nối được máy chủ. Hãy kiểm tra kết nối và thử lại.')
  } finally {
    clearTimeout(t)
  }
}
