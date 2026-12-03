<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { parseFile } from './lib/gcode.js'
import { locale, t } from './i18n.js'

const fileName = ref('')
const plates = ref([])
const activePlate = ref(0)
const done = ref(new Set())
const error = ref('')
const loading = ref(false)
const dragging = ref(false)
const input = ref(null)
let dragDepth = 0

const plate = computed(() => plates.value[activePlate.value]?.result)
const doneCount = computed(() => plate.value?.changes.filter((_, i) => done.value.has(key(i))).length ?? 0)

const key = (i) => `${activePlate.value}:${i}`
const colourName = (f) => t.colours[f.colourKey] || f.colour
const fmtZ = (z) => z.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })

function isLight(hex) {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(hex || '')
  if (!m) return false
  const [r, g, b] = m.slice(1).map((h) => parseInt(h, 16))
  return 0.299 * r + 0.587 * g + 0.114 * b > 200
}

async function load(file) {
  if (!file) return
  error.value = ''
  loading.value = true
  try {
    plates.value = await parseFile(file)
    fileName.value = file.name
    activePlate.value = 0
    done.value = new Set()
  } catch (e) {
    error.value = t.errors[e.message] || e.message || String(e)
  } finally {
    loading.value = false
  }
}

function toggle(i) {
  const next = new Set(done.value)
  next.has(key(i)) ? next.delete(key(i)) : next.add(key(i))
  done.value = next
}

function reset() {
  plates.value = []
  fileName.value = ''
  error.value = ''
}

function printSheet() {
  window.print()
}

function onDragEnter(e) {
  if (!e.dataTransfer?.types.includes('Files')) return
  e.preventDefault()
  dragDepth++
  dragging.value = true
}
function onDragLeave() {
  dragDepth = Math.max(0, dragDepth - 1)
  if (!dragDepth) dragging.value = false
}
function onDragOver(e) {
  e.preventDefault()
}
function onDrop(e) {
  e.preventDefault()
  dragDepth = 0
  dragging.value = false
  load(e.dataTransfer?.files?.[0])
}

const listeners = { dragenter: onDragEnter, dragleave: onDragLeave, dragover: onDragOver, drop: onDrop }
onMounted(() => Object.entries(listeners).forEach(([ev, fn]) => window.addEventListener(ev, fn)))
onBeforeUnmount(() => Object.entries(listeners).forEach(([ev, fn]) => window.removeEventListener(ev, fn)))
</script>

<template>
  <div class="min-h-screen">
    <input
      ref="input"
      type="file"
      accept=".3mf,.gcode"
      class="hidden"
      @change="load($event.target.files[0]); $event.target.value = ''"
    />

    <main v-if="!plate" class="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-6">
      <h1 class="text-2xl font-semibold tracking-tight">No AMS Swaplist</h1>
      <p class="mt-1 text-stone-500">{{ t.tagline }}</p>

      <button
        class="mt-8 flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-stone-300 bg-white px-6 py-16 text-center transition hover:border-stone-400 hover:bg-stone-50"
        @click="input.click()"
      >
        <svg class="h-10 w-10 text-stone-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 16V4m0 0-4 4m4-4 4 4M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
        </svg>
        <span class="text-lg font-medium">{{ loading ? t.reading : t.drop }}</span>
        <span class="text-sm text-stone-500">{{ t.pick }}</span>
      </button>

      <p v-if="error" class="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{{ error }}</p>

      <p class="mt-6 text-sm text-stone-500 [&_b]:font-medium [&_b]:text-stone-700" v-html="t.exportHint" />
    </main>

    <main v-else class="mx-auto max-w-2xl px-6 py-10">
      <header class="flex items-start justify-between gap-4">
        <div class="min-w-0">
          <h1 class="truncate text-xl font-semibold tracking-tight" :title="fileName">{{ fileName }}</h1>
          <p class="mt-0.5 text-stone-500">
            {{ t.swaps(plate.changes.length) }}
            <template v-if="plate.changes.length"> · {{ t.done(doneCount) }}</template>
          </p>
        </div>
        <div class="no-print flex shrink-0 gap-2">
          <button class="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm hover:bg-stone-50" @click="printSheet">{{ t.print }}</button>
          <button class="rounded-lg bg-stone-900 px-3 py-1.5 text-sm text-white hover:bg-stone-700" @click="reset">{{ t.newFile }}</button>
        </div>
      </header>

      <nav v-if="plates.length > 1" class="no-print mt-6 flex gap-1 rounded-xl bg-stone-200/70 p-1">
        <button
          v-for="(p, i) in plates"
          :key="p.plate"
          class="flex-1 rounded-lg px-3 py-1.5 text-sm transition"
          :class="i === activePlate ? 'bg-white font-medium shadow-sm' : 'text-stone-600 hover:text-stone-900'"
          @click="activePlate = i"
        >
          {{ t.plate }} {{ p.plate }}
        </button>
      </nav>

      <section v-if="plate.start" class="mt-6 flex items-center gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
        <span class="h-12 w-12 shrink-0 rounded-xl ring-1 ring-black/15" :style="{ background: plate.start.colour }" />
        <div>
          <div class="text-sm text-stone-500">{{ t.loadFirst }}</div>
          <div class="text-lg font-semibold">
            {{ colourName(plate.start) }} <span class="font-normal text-stone-500">· {{ t.slot }} {{ plate.start.slot }}</span>
          </div>
          <div class="text-sm text-stone-500">{{ plate.start.name }}</div>
        </div>
      </section>

      <ol v-if="plate.changes.length" class="mt-4 space-y-3">
        <li v-for="(c, i) in plate.changes" :key="i">
          <button
            class="flex w-full items-center gap-4 rounded-2xl bg-white p-4 text-left shadow-sm ring-1 ring-stone-200 transition hover:ring-stone-300"
            :class="done.has(key(i)) && 'opacity-45'"
            @click="toggle(i)"
          >
            <span
              class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold"
              :class="done.has(key(i)) ? 'bg-emerald-600 text-white' : 'bg-stone-100 text-stone-700'"
            >
              <svg v-if="done.has(key(i))" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="m5 13 4 4L19 7" />
              </svg>
              <template v-else>{{ i + 1 }}</template>
            </span>

            <div class="w-28 shrink-0">
              <div class="font-semibold">{{ t.layer }} {{ c.layer }}</div>
              <div class="text-sm text-stone-500">{{ fmtZ(c.z) }} mm</div>
            </div>

            <div class="flex min-w-0 flex-1 items-center gap-3">
              <div class="flex min-w-0 items-center gap-2 text-stone-500">
                <span class="h-6 w-6 shrink-0 rounded-md ring-1 ring-black/15" :style="{ background: c.from.colour }" />
                <span class="truncate">{{ colourName(c.from) }}</span>
              </div>
              <svg class="h-4 w-4 shrink-0 text-stone-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M5 12h14m-5-5 5 5-5 5" />
              </svg>
              <div
                class="flex min-w-0 items-center gap-2 rounded-lg py-1 pl-1 pr-3 font-semibold"
                :style="{ background: c.to.colour, color: isLight(c.to.colour) ? '#1c1917' : '#fff' }"
                :class="isLight(c.to.colour) && 'ring-1 ring-black/15'"
              >
                <span class="rounded-md bg-black/15 px-1.5 text-xs leading-5">{{ c.to.slot }}</span>
                <span class="truncate">{{ colourName(c.to) }}</span>
              </div>
            </div>
          </button>
        </li>
      </ol>
      <p v-else class="mt-4 rounded-2xl bg-white p-5 text-stone-500 ring-1 ring-stone-200">{{ t.noSwaps }}</p>

      <section class="mt-8">
        <h2 class="text-sm font-medium text-stone-500">{{ t.filaments }}</h2>
        <ul class="mt-2 flex flex-wrap gap-2">
          <li
            v-for="f in plate.filaments"
            :key="f.slot"
            class="flex items-center gap-2 rounded-lg bg-white px-3 py-1.5 text-sm ring-1 ring-stone-200"
          >
            <span class="h-4 w-4 rounded ring-1 ring-black/15" :style="{ background: f.colour }" />
            <span class="font-medium">{{ f.slot }}</span> {{ colourName(f) }}
            <span class="text-stone-400">{{ f.name }}</span>
          </li>
        </ul>
      </section>

      <p class="no-print mt-8 text-sm text-stone-400">{{ t.tip }}</p>
    </main>

    <div
      v-if="dragging"
      class="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 p-6 backdrop-blur-sm"
    >
      <div class="rounded-2xl border-2 border-dashed border-white/80 px-12 py-10 text-xl font-medium text-white">{{ t.release }}</div>
    </div>
  </div>
</template>
