<script setup>
import { computed, nextTick, ref } from 'vue'
import { Backpack, CalendarDays, Check, Download, Pencil, Plus, Upload, X } from '@lucide/vue'
import { newGearItem, newPlan, normalizeState } from './plans'

const plans = defineModel('plans', { required: true })
const selectedId = ref(plans.value[0]?.id ?? '')
const editor = ref(null)
const draft = ref(null)
const gearName = ref('')
const message = ref('')
const error = ref('')
const importInput = ref(null)

const selected = computed(() => plans.value.find(plan => plan.id === selectedId.value) ?? plans.value[0])
const ready = computed(() => selected.value?.gear.filter(item => item.checked).length ?? 0)

function dates(plan) {
  if (!plan.date) return '日期待定'
  const date = plan.endDate && plan.endDate !== plan.date ? `${plan.date} 至 ${plan.endDate}` : plan.date
  return plan.time ? `${date} · ${plan.time}` : date
}

async function editNew(route) {
  await openEditor(newPlan(route))
}

async function openEditor(plan) {
  draft.value = { ...plan, gear: plan.gear.map(item => ({ ...item })) }
  error.value = ''
  await nextTick()
  editor.value.showModal()
}

function save() {
  if (!draft.value.title.trim()) {
    error.value = '请填写计划名称。'
    return
  }
  if (draft.value.endDate && (!draft.value.date || draft.value.endDate < draft.value.date)) {
    error.value = '请填写有效的出发日期，返程日期应在出发当天或之后。'
    return
  }
  const [plan] = normalizeState({ plans: [draft.value] }).plans
  if (!plan) return
  const existing = plans.value.some(item => item.id === plan.id)
  if (!existing && plans.value.length >= 300) {
    error.value = '已有 300 条计划。请先导出备份，再清理不用的计划。'
    return
  }
  plans.value = existing ? plans.value.map(item => item.id === plan.id ? plan : item) : [plan, ...plans.value]
  selectedId.value = plan.id
  message.value = existing ? '计划已更新。' : '计划已创建。'
  editor.value.close()
}

function remove() {
  if (!confirm(`删除计划「${selected.value.title}」？`)) return
  plans.value = plans.value.filter(plan => plan.id !== selected.value.id)
  selectedId.value = plans.value[0]?.id ?? ''
  message.value = '计划已删除。'
}

function addGear() {
  const label = gearName.value.trim()
  if (!label || selected.value.gear.length >= 60) return
  selected.value.gear.push(newGearItem(label))
  gearName.value = ''
}

function backup() {
  const file = new Blob([JSON.stringify({ version: 1, plans: plans.value }, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = '山野日历-出行计划.json'
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

async function restore(event) {
  const file = event.target.files[0]
  event.target.value = ''
  if (!file) return
  try {
    if (file.size > 10 * 1024 * 1024) throw Error('File too large')
    const saved = JSON.parse(await file.text())
    if (saved.version !== 1 || !Array.isArray(saved.plans)) throw Error('Invalid backup')
    const available = 300 - plans.value.length
    const existing = new Set(plans.value.map(plan => plan.id))
    const incoming = normalizeState(saved).plans.filter(plan => !existing.has(plan.id))
    const added = incoming.slice(0, available)
    plans.value = [...plans.value, ...added]
    if (!selectedId.value && added.length) selectedId.value = added[0].id
    message.value = incoming.length > available
      ? `已导入 ${added.length} 条计划，达到 300 条的保存上限。`
      : `已导入 ${added.length} 条计划，保留本机已有记录。`
  } catch {
    message.value = '无法读取备份文件。请选择山野日历导出的 JSON。'
  }
}

defineExpose({ editNew })
</script>

<template>
  <aside id="my-plan" class="planner" aria-labelledby="planner-title">
    <div class="planner-title">
      <span class="plan-icon"><CalendarDays :size="21" /></span>
      <div><h2 id="planner-title">出行计划</h2><p>{{ plans.length ? `${plans.length} 条计划` : '把下一次出发写下来' }}</p></div>
      <button class="small-primary" @click="editNew()"><Plus :size="15" />新建</button>
    </div>

    <template v-if="selected">
      <label v-if="plans.length > 1" class="plan-switch">查看计划
        <select v-model="selectedId">
          <option v-for="plan in plans" :key="plan.id" :value="plan.id">{{ plan.title }}{{ plan.completed ? '（已完成）' : '' }}</option>
        </select>
      </label>
      <div class="current-plan">
        <div class="plan-top">
          <h3>{{ selected.title }}</h3>
          <span v-if="selected.completed" class="completed"><Check :size="13" />已完成</span>
        </div>
        <p v-if="selected.destination">{{ selected.destination }}</p>
        <p class="plan-date"><CalendarDays :size="14" />{{ dates(selected) }}</p>
        <dl v-if="selected.meeting || selected.transport || selected.notes" class="plan-details">
          <template v-if="selected.meeting"><dt>集合</dt><dd>{{ selected.meeting }}</dd></template>
          <template v-if="selected.transport"><dt>交通</dt><dd>{{ selected.transport }}</dd></template>
          <template v-if="selected.notes"><dt>备注</dt><dd>{{ selected.notes }}</dd></template>
        </dl>
        <button class="text-button edit-plan" @click="openEditor(selected)"><Pencil :size="14" /> 编辑计划</button>
      </div>
      <div class="checklist-heading">
        <h3><Backpack :size="17" /> 装备清单</h3><span>{{ ready }} / {{ selected.gear.length }}</span>
      </div>
      <progress v-if="selected.gear.length" class="progress" :value="ready" :max="selected.gear.length" aria-label="装备准备进度"></progress>
      <div class="checklist">
        <div v-for="item in selected.gear" :key="item.id" class="gear-row">
          <label><input v-model="item.checked" type="checkbox"><span>{{ item.label }}</span></label>
          <button class="gear-remove" :aria-label="`移除${item.label}`" @click="selected.gear = selected.gear.filter(gear => gear.id !== item.id)"><X :size="14" /></button>
        </div>
      </div>
      <form v-if="selected.gear.length < 60" class="gear-add" @submit.prevent="addGear">
        <input v-model="gearName" aria-label="装备名称" placeholder="添加装备，例如充电宝" maxlength="45">
        <button class="icon-button" type="submit" aria-label="添加装备" :disabled="!gearName.trim()"><Plus :size="17" /></button>
      </form>
      <button class="plan-complete" @click="selected.completed = !selected.completed">
        <Check :size="16" />{{ selected.completed ? '恢复未完成' : '标记已完成' }}
      </button>
      <button class="text-button delete-plan" @click="remove">删除当前计划</button>
    </template>
    <p v-else class="empty-plan">可以从路线详情开始，也可以新建一条自己的出行计划。</p>
    <div class="backup-actions">
      <button class="text-button" :disabled="!plans.length" @click="backup"><Download :size="14" /> 导出计划</button>
      <button class="text-button" @click="importInput.click()"><Upload :size="14" /> 导入备份</button>
      <input ref="importInput" type="file" accept=".json,application/json" hidden @change="restore">
    </div>
    <p v-if="message" class="plan-message" role="status">{{ message }}</p>

    <dialog ref="editor" class="plan-editor" aria-labelledby="plan-editor-title" @click.self="editor.close()">
      <form v-if="draft" class="editor-form" @submit.prevent="save">
        <div class="editor-heading">
          <h2 id="plan-editor-title">{{ plans.some(plan => plan.id === draft.id) ? '编辑计划' : '新建出行计划' }}</h2>
          <button class="icon-button" type="button" aria-label="关闭计划编辑" @click="editor.close()"><X :size="20" /></button>
        </div>
        <label>计划名称 <input v-model="draft.title" required maxlength="70" placeholder="例如 武功山两日行" autofocus></label>
        <label>目的地 <input v-model="draft.destination" maxlength="80" placeholder="例如 江西萍乡"></label>
        <div class="editor-dates">
          <label>出发日期 <input v-model="draft.date" type="date"></label>
          <label>返程日期 <input v-model="draft.endDate" type="date" :min="draft.date || undefined"></label>
          <label>出发时间 <input v-model="draft.time" type="time"></label>
        </div>
        <label>集合地点 <input v-model="draft.meeting" maxlength="120" placeholder="例如 高铁站北广场"></label>
        <label>交通安排 <input v-model="draft.transport" maxlength="140" placeholder="车次、接驳或自驾安排"></label>
        <label>行程备注 <textarea v-model="draft.notes" rows="3" maxlength="1500" placeholder="住宿、预订、各段行程或备选安排"></textarea></label>
        <p v-if="error" class="storage-error" role="alert">{{ error }}</p>
        <div class="editor-actions">
          <button class="text-button" type="button" @click="editor.close()">取消</button>
          <button class="primary" type="submit">保存计划</button>
        </div>
      </form>
    </dialog>
  </aside>
</template>
