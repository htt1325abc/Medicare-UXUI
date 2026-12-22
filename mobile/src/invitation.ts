function invitation() {
  if (process.env.EXPO_PUBLIC_TEAM_DEMO !== '1' || typeof window === 'undefined' || !window.location)
    return ''
  const { location, history } = window
  const link = new URLSearchParams(location.hash.slice(1))
  const value = link.get('invite') || ''
  if (value) history.replaceState(history.state, '', location.pathname + location.search)
  return value
}

export const initialInvite = invitation()
