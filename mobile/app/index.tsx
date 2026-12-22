import React, { useState, useEffect, useRef } from 'react'
import { View, BackHandler, ActivityIndicator, Platform, AppState, Animated, StatusBar } from 'react-native'
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import { useFonts } from 'expo-font'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import {
  House,
  CalendarDays,
  MessageCircle,
  FolderHeart,
  UserRound,
  Users,
  Settings,
  LayoutDashboard,
  Stethoscope,
} from 'lucide-react-native'
import { Context, c, flex, Hit, T, Btn, Brand, row, Nav, State, Row } from '../src/ui'
import { API, load, save, request } from '../src/net'
import { Home, Directory } from '../src/home'
import { Auth } from '../src/auth'
import { Visits } from '../src/visits'
import { Clinic } from '../src/clinic'
import { Shifts } from '../src/shifts'
import { Aftercare, ReminderForm } from '../src/aftercare'
import { Care } from '../src/care'
import { Office } from '../src/office'
import { Queue } from '../src/queue'
import { Account } from '../src/account'
const client = new QueryClient()
const fonts = {
  Be400: require('@expo-google-fonts/be-vietnam-pro/400Regular/BeVietnamPro_400Regular.ttf'),
  Be500: require('@expo-google-fonts/be-vietnam-pro/500Medium/BeVietnamPro_500Medium.ttf'),
  Be600: require('@expo-google-fonts/be-vietnam-pro/600SemiBold/BeVietnamPro_600SemiBold.ttf'),
  Be700: require('@expo-google-fonts/be-vietnam-pro/700Bold/BeVietnamPro_700Bold.ttf'),
  Be800: require('@expo-google-fonts/be-vietnam-pro/800ExtraBold/BeVietnamPro_800ExtraBold.ttf'),
}
const tabs: Record<string, any[]> = {
  patient: [
    ['home', 'Trang chủ', House],
    ['visits', 'Lịch hẹn', CalendarDays],
    ['consult', 'Tư vấn', MessageCircle],
    ['health', 'Hồ sơ', FolderHeart],
    ['account', 'Tài khoản', UserRound],
  ],
  doctor: [
    ['home', 'Trang chủ', House],
    ['visits', 'Lịch hẹn', CalendarDays],
    ['patients', 'Bệnh nhân', Users],
    ['consult', 'Tư vấn', MessageCircle],
    ['account', 'Cá nhân', UserRound],
  ],
  admin: [
    ['home', 'Tổng quan', LayoutDashboard],
    ['visits', 'Lịch hẹn', CalendarDays],
    ['doctors', 'Bác sĩ', Stethoscope],
    ['patients', 'Bệnh nhân', Users],
    ['account', 'Cài đặt', Settings],
  ],
}
function Route({ s }: { s: string }) {
  if (s === 'home') return <Home />
  if (['specialties', 'doctors', 'search'].includes(s)) return <Directory />
  if (
    [
      'visits',
      'doctor',
      'book',
      'review',
      'pay',
      'paid',
      'detail',
      'confirmed',
      'cancel',
      'reject',
      'notices',
    ].includes(s)
  )
    return <Visits />
  if (['patients', 'patient', 'exam', 'drugs', 'consult', 'chat', 'ai', 'video'].includes(s))
    return <Clinic />
  if (s === 'shifts') return <Shifts />
  if (s === 'aftercare') return <Aftercare />
  if (s === 'reminderForm') return <ReminderForm />
  if (s === 'queue') return <Queue />
  if (
    [
      'health',
      'results',
      'result',
      'rx',
      'metrics',
      'reminders',
      'family',
      'articles',
      'article',
      'hospitals',
      'hospital',
      'map',
    ].includes(s)
  )
    return <Care />
  if (
    [
      'schedule',
      'editDoctor',
      'manageSpecialties',
      'specialty',
      'payments',
      'report',
      'reviews',
      'promos',
      'broadcast',
      'staff',
      'database',
    ].includes(s)
  )
    return <Office />
  return <Account />
}
function App() {
  const [loaded, error] = useFonts(fonts)
  const [token, setToken] = useState<string | null>(null),
    [stack, setStack] = useState<{ name: string; p: Row; memory: Row }[]>([
      { name: 'start', p: {}, memory: {} },
    ])
  const [busy, B] = useState(false),
    [note, N] = useState('')
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null),
    running = useRef(false),
    fade = useRef(new Animated.Value(1)).current
  const { bottom, top } = useSafeAreaInsets()
  const { name: screen, p, memory } = stack[stack.length - 1]
  const [leavingPay, setLeavingPay] = useState(false)
  const go: Nav = (name, p = {}, replace = false) => {
    setStack((prev) => {
      const route = prev.at(-1)
      const history = replace ? prev.slice(0, -1) : [...prev]
      // Commit the draft only when advancing. Popping review restores this exact screen.
      if (route?.name === 'book' && name === 'review')
        history[history.length - 1] = { name: 'book', p, memory: route.memory }
      return [...history, { name, p, memory: {} }]
    })
  }
  const tab: Nav = (name, p = {}) => setStack([{ name, p, memory: {} }])
  const toast = (msg: string) => {
    N(msg)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => N(''), 3400)
  }
  const {
    data,
    refetch,
    error: err,
  } = useQuery<State>({
    queryKey: ['state', token],
    queryFn: () => request('data', {}, token!),
    enabled: !!token,
    retry: false,
    refetchInterval: 10000,
  })
  const enter = async (key: string) => {
    client.clear()
    setLeavingPay(false)
    setToken(key)
    tab(key ? 'home' : 'login')
    await save('session', key)
    await save('seen', '1')
  }
  const logout = async () => {
    const prev = token
    await enter('')
    if (prev) request('logout', {}, prev).catch(() => {})
  }
  async function run(op: string, b: Row = {}, msg?: string) {
    if (running.current) return
    B(true)
    running.current = true
    try {
      const result = await request(op, b, token || '')
      if (token && !['tables', 'summary', 'file'].includes(op)) await refetch()
      if (msg) toast(msg)
      return result
    } catch (e: any) {
      toast(e.message)
      if (e.status === 401) logout()
      else if (e.status === 409 && token) refetch()
    } finally {
      running.current = false
      B(false)
    }
  }
  function back() {
    if (screen === 'pay') {
      if (leavingPay) {
        setLeavingPay(false)
        return
      }
      if (data?.appointments.some((a) => a.id === p.id && a.status === 'held')) {
        setLeavingPay(true)
        return
      }
      if (stack.at(-2)?.name === 'book') {
        setStack((x) => x.slice(0, -1))
        return
      }
    }
    if (['paid', 'confirmed', 'pay', 'thanks'].includes(screen)) {
      tab(screen === 'thanks' ? 'home' : 'visits')
      return
    }
    if (stack.length > 1) setStack((x) => x.slice(0, -1))
    else tab(token ? 'home' : 'login')
  }
  useEffect(() => {
    Promise.all([load('session'), load('seen')])
      .then(([v, seen]) => {
        setToken(v || '')
        tab(v ? 'home' : seen ? 'login' : 'start')
      })
      .catch(() => setToken(''))
  }, [])
  useEffect(() => {
    if ((err as any)?.status === 401) enter('')
  }, [err])
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stack.length === 1 && ['home', 'login', 'start'].includes(screen)) return false
      back()
      return true
    })
    return () => sub.remove()
  })
  useEffect(() => {
    if (!token) return
    let stopped = false,
      ws: WebSocket,
      retry: ReturnType<typeof setTimeout>
    function connect() {
      ws = new WebSocket(API.replace(/^http/, 'ws') + '/updates')
      ws.onopen = () => {
        ws.send(JSON.stringify({ token }))
        refetch()
      }
      ws.onmessage = (e) => {
        if (e.data === 'refresh') refetch()
      }
      ws.onclose = () => {
        if (!stopped) retry = setTimeout(connect, 3500)
      }
    }
    connect()
    const listener = AppState.addEventListener('change', (s) => {
      if (s === 'active') refetch()
    })
    return () => {
      stopped = true
      listener.remove()
      clearTimeout(retry)
      ws.close()
    }
  }, [token])
  useEffect(() => {
    fade.setValue(0.5)
    Animated.timing(fade, { toValue: 1, duration: 180, useNativeDriver: Platform.OS !== 'web' }).start()
  }, [screen])
  const nav = tabs[data?.me.role || 'patient']
  const root = !!data && nav.some((x) => x[0] === screen)
  const dark =
    screen === 'doctor' || (!token && ['login', 'start', 'intro1', 'intro2', 'intro3'].includes(screen))
  return (
    <Context.Provider
      value={{
        writeDraft: (b: Row) => request('saveDraft', b, token || ''),
        loadPortrait: (version) => request('doctorPhoto', { version }, token || ''),
        data: data!,
        screen,
        memory,
        p,
        go,
        tab,
        back,
        run,
        refresh: refetch,
        toast,
        busy,
        logout,
      }}
    >
      <View style={{ flex: 1, alignItems: 'center', backgroundColor: '#E1EEED' }}>
        <View style={{ flex: 1, width: '100%', maxWidth: 520, backgroundColor: c.bg }}>
          <StatusBar barStyle={dark ? 'light-content' : 'dark-content'} />
          <Animated.View style={[flex, { opacity: fade }]} key={screen + stack.length}>
            {(!loaded && !error) || token === null || (token && !data) ? (
              <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 20 }}>
                {loaded && <Brand />}
                {err ? (
                  <>
                    <T center>{err.message}</T>
                    <Btn onPress={refetch}>Thử lại</Btn>
                    <Btn kind="link" onPress={logout}>
                      Về đăng nhập
                    </Btn>
                  </>
                ) : (
                  <ActivityIndicator color={c.blue} />
                )}
              </View>
            ) : token ? (
              <Route s={screen} />
            ) : (
              <Auth enter={enter} />
            )}
          </Animated.View>
          {root && (
            <View
              style={[
                row,
                {
                  borderTopWidth: 1,
                  borderTopColor: c.line,
                  backgroundColor: 'white',
                  paddingTop: 8,
                  paddingBottom: Math.max(bottom, 9),
                  gap: 0,
                },
              ]}
            >
              {nav.map(([k, title, I]) => {
                const on = k === screen
                return (
                  <Hit
                    key={k}
                    onPress={() => tab(k)}
                    accessibilityState={{ selected: on }}
                    style={{ alignItems: 'center', flex: 1, gap: 4 }}
                  >
                    <View
                      style={{
                        borderRadius: 23,
                        paddingVertical: 5,
                        paddingHorizontal: 8,
                      }}
                    >
                      {on && (
                        <View
                          style={{
                            position: 'absolute',
                            top: -9,
                            left: 0,
                            right: 0,
                            height: 3,
                            borderRadius: 2,
                            backgroundColor: c.blue,
                          }}
                        />
                      )}
                      <I color={on ? c.blue : c.muted} size={21} strokeWidth={on ? 2.4 : 1.8} />
                    </View>
                    <T s={11} center color={on ? c.blue : c.muted} w={on ? 700 : 500}>
                      {title}
                    </T>
                  </Hit>
                )
              })}
            </View>
          )}
          {leavingPay && screen === 'pay' && (
            <View
              style={{
                position: 'absolute',
                inset: 0,
                justifyContent: 'flex-end',
                backgroundColor: '#102F3B66',
              }}
            >
              <View
                accessibilityViewIsModal
                style={{
                  backgroundColor: 'white',
                  padding: 22,
                  paddingBottom: bottom + 22,
                  borderTopLeftRadius: 24,
                  borderTopRightRadius: 24,
                  gap: 14,
                }}
              >
                <T w={700} s={21}>
                  Quay lại chọn giờ?
                </T>
                <T>Giờ đang giữ sẽ được trả lại. Bạn vẫn có thể sửa thông tin trước khi đặt lại.</T>
                <Btn
                  onPress={async () => {
                    const held = data?.appointments.find((a) => a.id === p.id && a.status === 'held')
                    if (held && !(await run('release', { id: p.id }))) return
                    setLeavingPay(false)
                    if (stack.at(-2)?.name === 'book') setStack((x) => x.slice(0, -1))
                    else if (held)
                      go(
                        'book',
                        {
                          id: held.doctor,
                          slot: held.slot,
                          day: held.day,
                          patient: held.patient,
                          family: held.family_id,
                          sym: held.symptoms,
                        },
                        true,
                      )
                    else tab('visits')
                  }}
                >
                  Trả chỗ và sửa lịch
                </Btn>
                <Btn kind="light" onPress={() => setLeavingPay(false)}>
                  Ở lại thanh toán
                </Btn>
              </View>
            </View>
          )}
          {note || (err && data) ? (
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: top + 10,
                left: 16,
                right: 16,
                borderRadius: 15,
                backgroundColor: c.navy,
                padding: 15,
                elevation: 12,
              }}
            >
              <T color="white" center>
                {note || 'Mất kết nối · Dữ liệu chưa cập nhật'}
              </T>
            </View>
          ) : null}
          {busy && (
            <View
              pointerEvents="auto"
              style={{
                position: 'absolute',
                inset: 0,
                justifyContent: 'center',
                backgroundColor: '#C5D6E440',
              }}
            >
              <ActivityIndicator size="large" color={c.blue} />
            </View>
          )}
        </View>
      </View>
    </Context.Provider>
  )
}
export default function Index() {
  return (
    <QueryClientProvider client={client}>
      <App />
    </QueryClientProvider>
  )
}
