import React, { createContext, useContext, useState, ReactNode } from 'react'
import {
  View,
  Text,
  TextInput,
  Pressable,
  Image,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  RefreshControl,
  StyleSheet,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useQuery } from '@tanstack/react-query'
import { LinearGradient } from 'expo-linear-gradient'
import {
  PencilLine,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  Bell,
  Check,
  Star,
  Clock3,
  CalendarDays,
  Search,
  Eye,
  EyeOff,
  Activity,
  UserRound,
} from 'lucide-react-native'
export type Row = Record<string, any>
export type State = {
  sites: Row[]
  me: Row
  day: string
  clock: string
  demo: boolean
  team: boolean
  localSamples: boolean
  doctors: Row[]
  specialties: Row[]
  appointments: Row[]
  patients: Row[]
  notices: Row[]
  slots: Row[]
  rooms: Row[]
  queue: Row[]
  ledger: { shifts: Row[]; entries: Row[] } | null
  queueStats: Row[]
  drafts: Row[]
  versions: Row[]
  counts: Row | null
  templates: Row[]
  waiting: Row[]
  leave: Row[]
  changes: Row[]
  follows: Row[]
  plans: Row[]
  logs: Row[]
  results: Row[]
  contacts: Row[]
  messages: Row[]
  personal: Row[]
  promos: Row[]
  reviewTags: string[]
  reviews: Row[]
  staff: Row[]
  reports: Row[]
}
export type Nav = (name: string, params?: Row, replace?: boolean) => void
type Scope = {
  data: State
  memory: Row
  screen: string
  p: Row
  go: Nav
  tab: Nav
  back: () => void
  run: (op: string, p?: Row, msg?: string) => Promise<any>
  writeDraft: (b: Row) => Promise<Row>
  loadPortrait: (version: string) => Promise<{ uri: string }>
  refresh: () => void
  toast: (text: string) => void
  busy: boolean
  logout: () => void
}
export const Context = createContext<Scope>(null!)
export const useApp = () => useContext(Context)
// One memory object per navigation entry, discarded when the entry is removed.
export function useScreenValue<V>(key: string, initial: V): [V, (v: V) => void] {
  const { memory } = useApp()
  const [value, set] = useState<V>(() => memory[key] ?? initial)
  return [
    value,
    (v) => {
      memory[key] = v
      set(v)
    },
  ]
}
export const c = {
  ink: '#102F3B',
  navy: '#0D3344',
  muted: '#546C75',
  blue: '#00766D',
  aqua: '#09867F',
  teal: '#00766D',
  light: '#E2F6F0',
  bg: '#F4F8F8',
  line: '#DDE8E9',
  red: '#BB3545',
  green: '#087955',
  orange: '#975008',
  white: '#FFFFFF',
}
export const shadow = {
  shadowColor: '#153D62',
  shadowOpacity: 0.035,
  shadowRadius: 13,
  shadowOffset: { width: 0, height: 5 },
  elevation: 1,
}
export const flex = { flex: 1 }
export const row = { flexDirection: 'row', alignItems: 'center', gap: 10 } as const
export const cash = (amount: number) => (amount == null ? '—' : Number(amount).toLocaleString('vi-VN') + ' đ')
export const date = (d: string) => d?.slice(0, 10).split('-').reverse().join('/')
export const later = (d: string, n: number) =>
  new Date(Date.parse(d) + n * 86400000).toISOString().slice(0, 10)
export const weekday = (d: string) => ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][new Date(d).getUTCDay()]
export const match = (x: any, q: string) => {
  const norm = (a: any) =>
    String(a)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/đ/g, 'd')
  return norm(x).includes(norm(q.trim()))
}
export const byId = (rows: Row[], id: any) => rows.find((x) => x.id === id)
export const photos = [
  require('../assets/p-068.jpg'),
  require('../assets/p-036.jpg'),
  require('../assets/p-094.jpg'),
  require('../assets/p-072.jpg'),
  require('../assets/p-118.jpg'),
  require('../assets/p-070.jpg'),
  require('../assets/p-110.jpg'),
  require('../assets/p-172.jpg'),
]
export function T({ children, s = 15, w = 400, color = c.ink, style, center, lines, ...props }: any) {
  return (
    <Text
      {...props}
      numberOfLines={lines}
      style={[
        {
          fontFamily: 'Be' + w,
          fontSize: s,
          lineHeight: Math.ceil(s * (s >= 20 ? 1.31 : 1.48)),
          letterSpacing: s >= 21 ? -0.55 : 0,
          color,
          textAlign: center ? 'center' : 'left',
        },
        style,
      ]}
    >
      {children}
    </Text>
  )
}
export function Muted({ children, ...rest }: any) {
  return (
    <T s={13} color={c.muted} {...rest}>
      {children}
    </T>
  )
}
export function Hit({ onPress, children, style, disabled, label, ...props }: any) {
  if (!onPress) return <View style={style}>{children}</View>
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        style,
        pressed && { opacity: 0.72, transform: [{ scale: 0.987 }] },
        disabled && { opacity: 0.52 },
      ]}
      {...props}
    >
      {children}
    </Pressable>
  )
}
export function IconBtn({
  icon: I,
  onPress,
  label,
  disabled,
  tone = c.blue,
  bg = c.light,
  size = 42,
  style,
}: any) {
  return (
    <Hit
      label={label}
      onPress={onPress}
      disabled={disabled}
      hitSlop={5}
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: bg,
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}
    >
      <I size={21} color={tone} strokeWidth={2} />
    </Hit>
  )
}
export function Btn({ children, onPress, icon: I, kind = 'primary', small, style, disabled }: any) {
  const { busy } = useApp()
  const bg =
    kind === 'primary'
      ? c.blue
      : kind === 'danger'
        ? '#FFEEF0'
        : kind === 'white'
          ? 'white'
          : kind === 'link'
            ? 'transparent'
            : c.light
  const color = kind === 'primary' ? 'white' : kind === 'danger' ? c.red : c.blue
  return (
    <Hit
      disabled={disabled || busy}
      onPress={onPress}
      style={[
        {
          ...row,
          justifyContent: 'center',
          gap: 7,
          minHeight: small ? 48 : 53,
          borderRadius: small ? 13 : 16,
          paddingVertical: 10,
          paddingHorizontal: small ? 12 : 16,
          backgroundColor: bg,
        },
        style,
      ]}
    >
      {I && <I size={small ? 17 : 20} color={color} />}
      <T color={color} s={small ? 13 : 15} w={700} center style={{ flexShrink: 1 }}>
        {children}
      </T>
    </Hit>
  )
}
export function Link({ children, onPress, color = c.blue }: any) {
  return (
    <Hit onPress={onPress} hitSlop={8} style={{ minHeight: 32, justifyContent: 'center' }}>
      <T color={color} w={600} s={13}>
        {children}
      </T>
    </Hit>
  )
}
export function Card({ children, onPress, style }: any) {
  const inner = (
    <View
      style={[
        {
          backgroundColor: 'white',
          borderRadius: 16,
          padding: 16,
          gap: 12,
          borderWidth: 1,
          borderColor: '#DDE8E9',
        },
        style,
      ]}
    >
      {children}
    </View>
  )
  return onPress ? <Hit onPress={onPress}>{inner}</Hit> : inner
}
export function Section({ children, action, onPress }: any) {
  return (
    <View style={[row, { marginTop: 6 }]}>
      <T w={700} s={19} style={flex}>
        {children}
      </T>
      {action && <Link onPress={onPress}>{action}</Link>}
    </View>
  )
}
export function useValidation(errors: Record<string, string | false>) {
  const [submitted, submit] = useState(false)
  const refs = React.useRef<Record<string, TextInput | null>>({})
  function field(key: string) {
    return {
      error: submitted && errors[key],
      inputRef: (node: TextInput | null) => {
        refs.current[key] = node
      },
    }
  }
  function valid() {
    submit(true)
    const first = Object.keys(errors).find((k) => errors[k])
    if (first) refs.current[first]?.focus()
    return !first
  }
  return { field, valid }
}
export function Field({
  label,
  value,
  onChange,
  placeholder,
  secret,
  multi,
  compact,
  icon: I,
  keyboardType,
  autoFocus,
  editable = true,
  maxLength,
  error,
  inputRef,
  required,
  autoComplete,
  onSubmitEditing,
  returnKeyType,
  autoCapitalize = 'none',
}: any) {
  const [hide, set] = useState(!!secret),
    [focus, F] = useState(false)
  return (
    <View style={{ gap: 7 }}>
      {label && (
        <T w={600}>
          {label}
          {required && <T color={c.red}> *</T>}
        </T>
      )}
      <View
        style={[
          row,
          {
            backgroundColor: editable ? 'white' : c.bg,
            borderWidth: 2,
            borderColor: error ? c.red : focus ? c.blue : c.line,
            borderRadius: 15,
            paddingHorizontal: 14,
          },
        ]}
      >
        {I && <I size={19} color={c.blue} />}
        <TextInput
          ref={inputRef}
          accessibilityHint={error || undefined}
          maxLength={maxLength}
          editable={editable}
          accessibilityLabel={label || placeholder}
          value={String(value ?? '')}
          onChangeText={onChange}
          secureTextEntry={hide}
          onFocus={() => F(true)}
          onBlur={() => F(false)}
          multiline={multi}
          placeholder={placeholder}
          keyboardType={keyboardType}
          placeholderTextColor="#627880"
          autoFocus={autoFocus}
          autoCapitalize={autoCapitalize}
          autoComplete={autoComplete}
          onSubmitEditing={onSubmitEditing}
          returnKeyType={returnKeyType}
          style={{
            flex: 1,
            minWidth: 0,
            color: c.ink,
            minHeight: multi && !compact ? 102 : 50,
            fontFamily: 'Be400',
            fontSize: 15,
            textAlignVertical: multi ? 'top' : 'center',
            paddingVertical: 12,
            outlineStyle: 'solid',
            outlineColor: 'transparent',
            outlineWidth: 0,
          }}
        />
        {secret && (
          <IconBtn
            label={(hide ? 'Hiện ' : 'Ẩn ') + (label || 'mật khẩu').toLowerCase()}
            icon={hide ? Eye : EyeOff}
            onPress={() => set(!hide)}
            bg="transparent"
            tone={c.muted}
            size={34}
          />
        )}
      </View>
      {!!error && (
        <T accessibilityRole="alert" color={c.red} s={13}>
          {error}
        </T>
      )}
    </View>
  )
}
export function SearchBox({ value, set, placeholder = 'Tìm kiếm…' }: any) {
  return <Field icon={Search} value={value} onChange={set} placeholder={placeholder} />
}
export function Pill({ children, color = c.teal, bg = '#E1F7F0' }: any) {
  return (
    <View
      style={{
        alignSelf: 'flex-start',
        backgroundColor: bg,
        borderRadius: 22,
        paddingHorizontal: 10,
        paddingVertical: 5,
      }}
    >
      <T s={11} color={color} w={700}>
        {children}
      </T>
    </View>
  )
}
export const status: Record<string, string> = {
  affected: 'Chờ xếp lại',
  waiting: 'Chờ khám',
  called: 'Đã gọi',
  skipped: 'Tạm bỏ lượt',
  in_progress: 'Đang khám',
  no_show: 'Đã ghi vắng',
  withdrawn: 'Đã thu hồi',
  done: 'Đã khám',
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  cancelled: 'Đã hủy',
  completed: 'Đã khám',
  rejected: 'Đã từ chối',
  held: 'Đang giữ chỗ',
  expired: 'Hết hạn',
}
export function Tag({ value }: any) {
  const [color, bg] = ['confirmed', 'waiting', 'called', 'in_progress'].includes(value)
    ? [c.green, '#DBF7EA']
    : ['completed', 'done'].includes(value)
      ? [c.blue, c.light]
      : ['pending', 'held'].includes(value)
        ? [c.orange, '#FFF2D8']
        : [c.red, '#FFEEF0']
  return (
    <Pill color={color} bg={bg}>
      {status[value] || value}
    </Pill>
  )
}
export function Chip({ on, children, onPress, disabled, style }: any) {
  return (
    <Hit
      onPress={onPress}
      disabled={disabled}
      accessibilityState={{ selected: on }}
      style={[
        {
          backgroundColor: on ? c.blue : 'white',
          borderColor: on ? c.blue : c.line,
          borderWidth: 1,
          borderRadius: 24,
          paddingHorizontal: 15,
          paddingVertical: 10,
          minHeight: 48,
          justifyContent: 'center',
        },
        style,
      ]}
    >
      <T w={600} s={13} center color={on ? 'white' : c.muted}>
        {children}
      </T>
    </Hit>
  )
}
export function Chips({ options, value, set }: any) {
  const [expanded, expand] = useState(false)
  const [width, measure] = useState(0)
  const [content, size] = useState(0)
  const overflow = content > width + 1 || expanded
  const strip = React.useRef<ScrollView>(null)
  const choices = options.map((opt: any) => (
    <View
      key={opt.id ?? opt}
      onLayout={(e) => {
        if (value === (opt.id ?? opt) && !expanded)
          strip.current?.scrollTo({ x: Math.max(0, e.nativeEvent.layout.x - 8), animated: false })
      }}
    >
      <Chip
        on={value === (opt.id ?? opt)}
        onPress={() => {
          set(opt.id ?? opt)
          expand(false)
        }}
      >
        {opt.name ?? opt}
      </Chip>
    </View>
  ))
  return (
    <View
      style={[row, { gap: 6, alignItems: 'flex-start' }]}
      onLayout={(e) => measure(e.nativeEvent.layout.width)}
    >
      {expanded ? (
        <View style={[flex, row, { flexWrap: 'wrap', gap: 7 }]}>{choices}</View>
      ) : (
        <ScrollView
          ref={strip}
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flexShrink: 1 }}
          onContentSizeChange={(w) => size(w)}
          contentContainerStyle={{ gap: 7 }}
        >
          {choices}
        </ScrollView>
      )}
      {overflow && (
        <Hit
          label={expanded ? 'Thu gọn bộ lọc' : 'Bộ lọc'}
          accessibilityState={{ expanded }}
          style={{
            minHeight: 48,
            minWidth: 54,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 14,
            backgroundColor: c.light,
          }}
          onPress={() => expand(!expanded)}
        >
          <SlidersHorizontal size={16} color={c.blue} />
          <T s={12} color={c.blue} w={600}>
            {expanded ? 'Thu gọn' : 'Bộ lọc'}
          </T>
        </Hit>
      )}
    </View>
  )
}
export function Menu({ title, sub, icon: I = ChevronRight, onPress, end, danger }: any) {
  return (
    <Hit onPress={onPress} style={[row, { gap: 12, minHeight: 52, paddingVertical: 3 }]}>
      <View style={{ padding: 10, borderRadius: 13, backgroundColor: danger ? '#FFF0F2' : c.light }}>
        <I size={20} color={danger ? c.red : c.blue} />
      </View>
      <View style={flex}>
        <T w={600} color={danger ? c.red : c.ink}>
          {title}
        </T>
        {sub ? <Muted s={12}>{sub}</Muted> : null}
      </View>
      {end ?? (onPress && <ChevronRight size={18} color={c.muted} />)}
    </Hit>
  )
}
export function KV({ k, v }: any) {
  return (
    <View style={[row, { alignItems: 'flex-start' }]}>
      <Muted style={{ flex: 1 }}>{k}</Muted>
      <T s={13} w={600} style={{ textAlign: 'right', flex: 1.6 }}>
        {v === 0 ? '0' : v || '—'}
      </T>
    </View>
  )
}
export function Avatar({ photo, size = 54, name, square }: any) {
  const { loadPortrait } = useApp()
  const { data } = useQuery({
    queryKey: ['doctorPhoto', photo],
    enabled: typeof photo === 'string',
    queryFn: () => loadPortrait(photo),
    staleTime: Infinity,
    retry: 1,
  })
  const source = typeof photo === 'number' ? photos[photo] : data
  return source ? (
    <Image
      source={source}
      accessibilityLabel={name ? 'Ảnh ' + name : undefined}
      style={{
        width: size,
        height: size,
        borderRadius: square ? size * 0.26 : size / 2,
        backgroundColor: c.light,
      }}
    />
  ) : (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: c.light,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {name ? (
        <T s={size * 0.33} color={c.blue} w={700}>
          {name
            .split(' ')
            .slice(-2)
            .map((w: string) => w[0])
            .join('')
            .toLocaleUpperCase('vi')}
        </T>
      ) : (
        <UserRound color={c.blue} />
      )}
    </View>
  )
}
export function Empty({ children = 'Chưa có dữ liệu', action, onPress }: any) {
  return (
    <View style={{ padding: 24, alignItems: 'center', gap: 12 }}>
      <CalendarDays size={32} color={c.aqua} />
      <Muted center>{children}</Muted>
      {action && (
        <Btn small onPress={onPress}>
          {action}
        </Btn>
      )}
    </View>
  )
}
export function BellBtn() {
  const { go, data } = useApp()
  return (
    <View>
      <IconBtn label="Thông báo" icon={Bell} bg="white" onPress={() => go('notices')} />
      {data.notices.some((x) => !x.seen) && (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            right: 9,
            top: 8,
            backgroundColor: '#FF6D68',
            borderColor: 'white',
            borderWidth: 1.5,
            width: 10,
            height: 10,
            borderRadius: 10,
          }}
        />
      )}
    </View>
  )
}
export function Brand({ light = false }: any) {
  return (
    <View style={[row, { gap: 7 }]}>
      <View style={{ width: 30, height: 30, alignItems: 'center', justifyContent: 'center' }}>
        <View
          style={{
            position: 'absolute',
            width: 11,
            height: 30,
            borderRadius: 4,
            backgroundColor: light ? '#A5F2D1' : c.blue,
          }}
        />
        <View
          style={{
            position: 'absolute',
            width: 30,
            height: 11,
            borderRadius: 4,
            backgroundColor: light ? '#A5F2D1' : c.blue,
          }}
        />
        <Activity color={light ? c.navy : c.white} size={21} strokeWidth={2.1} style={{ zIndex: 1 }} />
      </View>
      <T color={light ? 'white' : c.navy} w={800} s={20}>
        MediCare
        <T s={20} w={800} color={light ? '#54DEDA' : c.aqua}>
          +
        </T>
      </T>
    </View>
  )
}
export function Hero({ children, style }: any) {
  const { top } = useSafeAreaInsets()
  return (
    <LinearGradient
      colors={['#0D3344', '#08484F', '#00685E']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[
        {
          paddingHorizontal: 20,
          paddingTop: Math.max(top, 15) + 10,
          paddingBottom: 28,
          overflow: 'hidden',
          gap: 16,
          borderBottomLeftRadius: 26,
          borderBottomRightRadius: 26,
        },
        style,
      ]}
    >
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: -95,
          right: -68,
          width: 224,
          height: 224,
          backgroundColor: '#84E6C525',
          borderRadius: 130,
        }}
      />
      {children}
    </LinearGradient>
  )
}
export function Page({ children, title, root = false, hero, action, footer, plain = false, scrollRef }: any) {
  const { back, refresh, data, screen, memory } = useApp(),
    { top, bottom } = useSafeAreaInsets()
  const ownScroll = React.useRef<ScrollView>(null)
  const restoreY = React.useRef(memory.scrollY || 0)
  const [pulling, set] = useState(false)
  const bg = root || !title || plain || screen === 'book' ? c.white : c.bg
  return (
    <KeyboardAvoidingView
      style={[flex, { backgroundColor: bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {title && (
        <View
          style={[
            row,
            {
              paddingHorizontal: 18,
              paddingTop: Math.max(top, 12) + 8,
              paddingBottom: 12,
              backgroundColor: bg,
            },
          ]}
        >
          {!root && <IconBtn icon={ChevronLeft} onPress={back} label="Quay lại" bg="white" />}
          <T w={700} s={root ? 23 : 19} style={flex}>
            {title}
          </T>
          {action}
        </View>
      )}
      <ScrollView
        ref={scrollRef || ownScroll}
        onScroll={(e) => {
          memory.scrollY = e.nativeEvent.contentOffset.y
        }}
        scrollEventThrottle={80}
        onContentSizeChange={() => {
          if (restoreY.current && !scrollRef) {
            ownScroll.current?.scrollTo({ y: restoreY.current, animated: false })
            restoreY.current = 0
          }
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1 }}
        refreshControl={
          data ? (
            <RefreshControl
              refreshing={pulling}
              onRefresh={async () => {
                set(true)
                try {
                  await refresh()
                } finally {
                  set(false)
                }
              }}
            />
          ) : undefined
        }
      >
        {hero}
        <View
          style={{
            paddingHorizontal: plain ? 0 : 20,
            paddingTop: plain ? 0 : hero ? 18 : title ? 6 : top + 16,
            paddingBottom: plain ? 0 : root ? 20 : bottom + 24,
            gap: 14,
            flexGrow: 1,
          }}
        >
          {children}
        </View>
      </ScrollView>
      {footer && (
        <View
          style={{
            backgroundColor: 'white',
            paddingHorizontal: 18,
            paddingTop: 12,
            paddingBottom: Math.max(bottom, 14),
            borderTopWidth: 1,
            borderTopColor: c.line,
            gap: 9,
          }}
        >
          {footer}
        </View>
      )}
    </KeyboardAvoidingView>
  )
}
export function DoctorCard({ d, onPress, edit }: any) {
  const { data, go } = useApp()
  const first = data.slots.find(
    (s) => s.doctor === d.id && !s.taken && s.enabled && s.day + s.hour > data.day + data.clock,
  )
  return (
    <Card style={[row, { padding: 12, gap: 6 }]}>
      <Hit onPress={onPress || (() => go('doctor', { id: d.id }))} style={[row, flex, { gap: 12 }]}>
        <Avatar name={d.name} photo={d.photo} square size={edit ? 60 : 76} />
        <View style={[flex, { gap: 4 }]}>
          <T w={700} s={15}>
            BS. {d.name}
          </T>
          <Muted s={13}>
            {d.specialty_name} · {d.years} năm kinh nghiệm
          </Muted>
          <T w={600} color={c.ink}>
            {cash(d.fee)} · {data.me.site.name}
          </T>
          <View style={[row, { gap: 5, flexWrap: 'wrap' }]}>
            <Star color="#F69D14" fill="#F69D14" size={14} />
            <T w={700} s={12}>
              {d.reviewCount ? d.rating + ' (' + d.reviewCount + ')' : 'Chưa có đánh giá'}
            </T>
            <Muted s={11}> · </Muted>
            <T w={600} s={12} color={c.teal}>
              {!d.visible
                ? 'Đang ẩn'
                : first
                  ? first.day === data.day
                    ? first.hour + ' hôm nay'
                    : first.hour + ' · ' + date(first.day).slice(0, 5)
                  : 'Đã kín lịch'}
            </T>
          </View>
        </View>
        {!edit && <ChevronRight color={c.muted} size={18} />}
      </Hit>
      {edit && (
        <Hit
          onPress={edit}
          label={'Sửa bác sĩ ' + d.name}
          style={{
            minWidth: 48,
            minHeight: 58,
            justifyContent: 'center',
            alignItems: 'center',
            backgroundColor: c.light,
            borderRadius: 14,
            gap: 3,
          }}
        >
          <PencilLine color={c.blue} size={18} />
          <T s={12} w={600} color={c.blue}>
            Sửa
          </T>
        </Hit>
      )}
    </Card>
  )
}
export function Visit({ a, actions = true }: any) {
  const { data, go, run } = useApp(),
    patient = data.me.role === 'patient',
    d = byId(data.doctors, a.doctor)
  return (
    <Card style={{ gap: 11, padding: 15 }}>
      <Hit onPress={() => go('detail', { id: a.id })} style={{ gap: 12 }}>
        <View style={row}>
          <CalendarDays size={17} color={c.blue} />
          <T s={14} w={700} style={flex}>
            {a.hour} · {date(a.day)}
          </T>
          <Tag value={a.affected ? 'affected' : (a.status === 'confirmed' && a.queue_state) || a.status} />
        </View>
        <View style={row}>
          <Avatar
            photo={patient ? d?.photo : null}
            name={patient ? a.doctor_name : a.patient_name}
            size={43}
          />
          <View style={flex}>
            <T w={700}>{patient ? 'BS. ' + a.doctor_name : a.patient_name}</T>
            {patient && a.family_id && (
              <T color={c.teal} w={600} s={13}>
                Khám cho {a.patient_name}
              </T>
            )}
            <Muted s={12} lines={2}>
              {patient
                ? (d?.specialty_name || 'Khám trực tiếp') + ' · ' + data.me.site.name
                : data.me.role === 'doctor'
                  ? a.symptoms || 'Khám trực tiếp'
                  : 'BS. ' + a.doctor_name}
            </Muted>
          </View>
          <ChevronRight color={c.muted} size={18} />
        </View>
      </Hit>
      {!a.affected && !patient && a.status === 'pending' && actions && (
        <View style={row}>
          <Btn kind="danger" small style={flex} onPress={() => go('reject', { id: a.id })}>
            Từ chối
          </Btn>
          <Btn
            small
            style={flex}
            onPress={async () => {
              if (await run('confirm', { id: a.id })) go('confirmed', { id: a.id })
            }}
          >
            Xác nhận
          </Btn>
        </View>
      )}
    </Card>
  )
}
