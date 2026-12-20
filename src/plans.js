const key = 'shanye-calendar-v2'
const legacyKey = 'shanye-calendar-v1'
const legacyNames = { 'fog-ridge': '雾岭环线', 'forest-lake': '松湖步道', 'stone-pass': '青岩垭口' }
const gear = {
  water: '饮用水与补给',
  shoes: '徒步鞋',
  map: '离线地图',
  jacket: '防风外套',
  aid: '急救用品',
}

const uuid = () => globalThis.crypto.randomUUID()
const text = (value, size) => typeof value === 'string' ? value.trim().slice(0, size) : ''
function day(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return ''
  const date = new Date(`${value}T00:00:00Z`)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? value : ''
}
const safeId = value => typeof value === 'string' && /^[a-z0-9-]{1,80}$/i.test(value)

export function newPlan(route) {
  return {
    id: uuid(),
    routeId: route?.id ?? '',
    title: route?.name ?? '',
    destination: route?.area ?? '',
    date: '',
    endDate: '',
    time: '',
    meeting: '',
    transport: '',
    notes: '',
    completed: false,
    gear: Object.entries(gear).map(([id, label]) => ({ id, label, checked: false })),
  }
}

function normalizePlan(plan) {
  const title = text(plan?.title, 70)
  if (!title || !safeId(plan.id)) return null
  const date = day(plan.date)
  const endDate = day(plan.endDate)
  const items = Array.isArray(plan.gear) ? plan.gear.slice(0, 60) : []
  const gearById = new Map()
  for (const item of items) {
    const label = text(item?.label, 45)
    if (label && safeId(item.id)) gearById.set(item.id, { id: item.id, label, checked: item.checked === true })
  }
  return {
    id: plan.id, routeId: safeId(plan.routeId) ? plan.routeId : '', title,
    destination: text(plan.destination, 80), date,
    endDate: !date || endDate < date ? '' : endDate,
    time: /^([01]\d|2[0-3]):[0-5]\d$/.test(plan.time ?? '') ? plan.time : '',
    meeting: text(plan.meeting, 120), transport: text(plan.transport, 140),
    notes: text(plan.notes, 1500), completed: plan.completed === true,
    gear: [...gearById.values()],
  }
}

export function normalizeState(value) {
  const byId = new Map()
  for (const item of value.plans.slice(0, 300)) {
    const plan = normalizePlan(item)
    if (plan) byId.set(plan.id, plan)
  }
  const favorites = Array.isArray(value.favorites) ? value.favorites.filter(id => safeId(id)) : []
  return { plans: [...byId.values()], favorites: [...new Set(favorites)] }
}

export function readPlans() {
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    if (Array.isArray(saved?.plans)) return normalizeState(saved)
    const old = JSON.parse(localStorage.getItem(legacyKey))
    if (legacyNames[old?.routeId] && (old.date || old.completed || old.packed?.length)) {
      const plan = newPlan()
      plan.title = legacyNames[old.routeId]
      plan.date = day(old.date)
      plan.completed = old.completed === true
      plan.gear.forEach(item => { item.checked = Array.isArray(old.packed) && old.packed.includes(item.id) })
      return { plans: [plan], favorites: [] }
    }
  } catch {
    return { plans: [], favorites: [] }
  }
  return { plans: [], favorites: [] }
}

export const savePlans = value => localStorage.setItem(key, JSON.stringify(value))
export const newGearItem = label => ({ id: uuid(), label, checked: false })
