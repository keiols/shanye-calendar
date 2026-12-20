<script setup>
import { computed, ref, watch } from 'vue'
import { ArrowRight, ArrowUpRight, CalendarDays, Compass, Heart, MapPin, Mountain, Search, X } from '@lucide/vue'
import PlanBoard from './PlanBoard.vue'
import { readPlans, savePlans } from './plans'
import { routes, routeTypes } from './routes'

const state = ref(readPlans())
const storageError = ref(false)
watch(state, value => {
  try {
    savePlans(value)
    storageError.value = false
  } catch {
    storageError.value = true
  }
}, { deep: true })

const view = ref('routes')
const type = ref('')
const region = ref('')
const query = ref('')
const routeDetails = ref(null)
const dialog = ref(null)
const routeSection = ref(null)
const planner = ref(null)
const regions = [...new Set(routes.map(route => route.region))]
const favoriteCount = computed(() => routes.filter(route => state.value.favorites.includes(route.id)).length)
const filteredRoutes = computed(() => routes.filter(route => {
  const matchesView = view.value === 'routes' || state.value.favorites.includes(route.id)
  const matchesType = !type.value || route.type === type.value
  const matchesRegion = !region.value || route.region === region.value
  const matchesQuery = [route.name, route.area, ...route.points].join(' ').includes(query.value.trim())
  return matchesView && matchesType && matchesRegion && matchesQuery
}))

const imagePath = id => `${import.meta.env.BASE_URL}images/${id}.jpg`
const isFavorite = id => state.value.favorites.includes(id)

function toggleFavorite(id) {
  state.value.favorites = isFavorite(id)
    ? state.value.favorites.filter(item => item !== id)
    : [...state.value.favorites, id]
}

function resetFilters() {
  type.value = ''
  region.value = ''
  query.value = ''
}

function showView(nextView) {
  if (view.value !== nextView) {
    view.value = nextView
    resetFilters()
  }
  routeSection.value.scrollIntoView({ block: 'start' })
}

function openRoute(route) {
  routeDetails.value = route
  dialog.value.showModal()
}

function startPlan() {
  dialog.value.close()
  planner.value.editNew(routeDetails.value)
}
</script>

<template>
  <header class="site-header">
    <div class="shell header-inner">
      <a href="#" class="brand" aria-label="山野日历首页" @click="view = 'routes'; resetFilters()">
        <span class="brand-mark"><Mountain :size="22" /></span>
        <span>山野日历<small>SHANYE CALENDAR</small></span>
      </a>
      <nav aria-label="主导航">
        <button :class="{ active: view === 'routes' }" :aria-pressed="view === 'routes'" @click="showView('routes')">
          <Compass :size="16" /> 探索路线
        </button>
        <button :class="{ active: view === 'favorites' }" :aria-pressed="view === 'favorites'" @click="showView('favorites')">
          <Heart :size="16" /> 我的收藏 <span v-if="favoriteCount" class="nav-count">{{ favoriteCount }}</span>
        </button>
      </nav>
      <a href="#my-plan" class="header-plan"><CalendarDays :size="16" /> 我的计划</a>
    </div>
  </header>

  <main class="shell main">
    <section class="hero" aria-labelledby="hero-title">
      <img :src="imagePath('wugong')" alt="" fetchpriority="high" class="hero-photo">
      <div class="hero-content">
        <h1 id="hero-title"><span>你问我什么时候出发：</span><span>勇气涌上心头那天</span></h1>
        <p>挑一条想走的路，把出发日期和要带的东西记下来。</p>
        <button class="primary hero-button" @click="showView('routes')">浏览路线 <ArrowRight :size="17" /></button>
      </div>
      <span class="hero-place"><MapPin :size="14" /> 江西 · 武功山</span>
    </section>
    <p v-if="storageError" class="storage-error" role="alert">浏览器无法保存修改。离开前请导出出行计划。</p>

    <div class="workspace">
      <section ref="routeSection" class="routes" aria-labelledby="routes-title">
        <div class="section-heading">
          <div>
            <h2 id="routes-title">{{ view === 'routes' ? '路线探索' : '我的收藏' }}</h2>
            <p>{{ view === 'routes' ? '按省份或路线类型查找中国境内的出行目的地。' : '把想走的路线留在这里。' }}</p>
          </div>
          <span class="result-count" aria-live="polite">{{ filteredRoutes.length }} 条路线</span>
        </div>
        <div class="controls">
          <label class="search"><Search :size="16" /><input v-model="query" type="search" aria-label="搜索路线" placeholder="搜索路线、地点或沿途站点"></label>
          <label class="select-filter">地区
            <select v-model="region">
              <option value="">全部地区</option>
              <option v-for="item in regions" :key="item">{{ item }}</option>
            </select>
          </label>
        </div>
        <div class="filters" aria-label="按路线类型筛选">
          <button v-for="item in ['', ...routeTypes]" :key="item" :class="{ selected: type === item }"
            :aria-pressed="type === item" @click="type = item">{{ item || '全部' }}</button>
        </div>
        <div v-if="filteredRoutes.length" class="route-grid">
          <article v-for="route in filteredRoutes" :key="route.id" class="route-card">
            <div class="route-media">
              <img :src="imagePath(route.id)" :alt="route.name + '所在地实景'" loading="lazy">
              <span class="badge" :data-type="route.type">{{ route.type }}</span>
              <button class="favorite icon-button" :class="{ saved: isFavorite(route.id) }"
                :aria-label="`${isFavorite(route.id) ? '取消收藏' : '收藏'}${route.name}`" :aria-pressed="isFavorite(route.id)"
                @click="toggleFavorite(route.id)"><Heart :size="19" /></button>
            </div>
            <div class="route-body">
              <p class="terrain"><MapPin :size="14" />{{ route.area }}</p>
              <h3>{{ route.name }}</h3>
              <div class="route-bottom">
                <p class="metrics">{{ route.points.join(' → ') }}</p>
                <button class="open-route icon-button" :aria-label="`查看${route.name}`" @click="openRoute(route)"><ArrowUpRight :size="19" /></button>
              </div>
            </div>
          </article>
        </div>
        <div v-else class="empty">
          <p>{{ view === 'favorites' && !favoriteCount ? '还没有收藏。点击路线卡片上的爱心即可添加。' : '没有符合条件的路线。' }}</p>
          <button v-if="query || region || type" class="text-button" @click="resetFilters">清除筛选</button>
        </div>
        <p class="demo-note">出发前请通过路线详情中的来源核对步道开放、天气和接驳安排。</p>
      </section>
      <PlanBoard ref="planner" v-model:plans="state.plans" />
    </div>
  </main>

  <footer class="shell footer"><Mountain :size="17" /> 山野日历 <span>计划和收藏保存在当前浏览器。</span></footer>

  <dialog ref="dialog" class="route-dialog" aria-labelledby="route-dialog-title" @click.self="dialog.close()">
    <div v-if="routeDetails" class="dialog-content">
      <img :src="imagePath(routeDetails.id)" :alt="routeDetails.name + '所在地实景'">
      <button class="icon-button dialog-close" aria-label="关闭详情" autofocus @click="dialog.close()"><X :size="20" /></button>
      <div class="dialog-body">
        <p class="terrain"><MapPin :size="14" /> {{ routeDetails.area }} · {{ routeDetails.type }}</p>
        <h2 id="route-dialog-title">{{ routeDetails.name }}</h2>
        <p>{{ routeDetails.description }}</p>
        <ol class="route-stops" aria-label="沿途站点">
          <li v-for="(point, index) in routeDetails.points" :key="index">{{ point }}</li>
        </ol>
        <p class="route-note">{{ routeDetails.note }}</p>
        <div class="route-actions">
          <a :href="routeDetails.source" target="_blank" rel="noopener noreferrer">查看路线来源 <ArrowUpRight :size="15" /></a>
          <button class="primary" @click="startPlan">按此路线建计划<ArrowRight :size="17" /></button>
        </div>
      </div>
    </div>
  </dialog>
</template>
