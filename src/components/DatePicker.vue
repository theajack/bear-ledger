<script setup lang="ts">
import { ref, computed } from 'vue';

const props = defineProps<{
    modelValue: string;
    placeholder?: string;
}>();

const emit = defineEmits<{
    (e: 'update:modelValue', value: string): void;
}>();

const show = ref(false);

const today = new Date();
const currentYear = ref(today.getFullYear());
const currentMonth = ref(today.getMonth());

const weekDays = ['日', '一', '二', '三', '四', '五', '六'];

const selectedDate = computed(() => {
    if (!props.modelValue) return null;
    const parts = props.modelValue.split('/');
    if (parts.length === 3) {
        return { year: parseInt(parts[0]), month: parseInt(parts[1]) - 1, day: parseInt(parts[2]) };
    }
    return null;
});

const daysInMonth = computed(() => new Date(currentYear.value, currentMonth.value + 1, 0).getDate());
const firstDayOfWeek = computed(() => new Date(currentYear.value, currentMonth.value, 1).getDay());

const calendarDays = computed(() => {
    const days: (number | null)[] = [];
    for (let i = 0; i < firstDayOfWeek.value; i++) days.push(null);
    for (let i = 1; i <= daysInMonth.value; i++) days.push(i);
    return days;
});

const monthLabel = computed(() => `${currentYear.value}年${currentMonth.value + 1}月`);

function prevMonth () { if (currentMonth.value === 0) { currentMonth.value = 11; currentYear.value--; } else { currentMonth.value--; } }
function nextMonth () { if (currentMonth.value === 11) { currentMonth.value = 0; currentYear.value++; } else { currentMonth.value++; } }

function selectDay (day: number) {
    const m = currentMonth.value + 1;
    emit('update:modelValue', `${currentYear.value}/${m}/${day}`);
    show.value = false;
}

function isSelected (day: number) { if (!selectedDate.value) return false; return selectedDate.value.year === currentYear.value && selectedDate.value.month === currentMonth.value && selectedDate.value.day === day; }
function isToday (day: number) { return today.getFullYear() === currentYear.value && today.getMonth() === currentMonth.value && today.getDate() === day; }

function openPicker () {
    if (selectedDate.value) { currentYear.value = selectedDate.value.year; currentMonth.value = selectedDate.value.month; }
    else { currentYear.value = today.getFullYear(); currentMonth.value = today.getMonth(); }
    show.value = true;
}
</script>

<template>
  <div class="date-picker">
    <div class="date-input" @click="openPicker">
      <span :class="{ placeholder: !modelValue }">{{ modelValue || placeholder || '选择日期' }}</span>
      <span class="icon">📅</span>
    </div>
    <div class="picker-overlay" v-if="show" @click.self="show = false">
      <div class="picker-panel">
        <div class="picker-header">
          <button class="nav-btn" @click="prevMonth">‹</button>
          <span class="month-label">{{ monthLabel }}</span>
          <button class="nav-btn" @click="nextMonth">›</button>
        </div>
        <div class="picker-weekdays">
          <span v-for="w in weekDays" :key="w">{{ w }}</span>
        </div>
        <div class="picker-days">
          <span v-for="(day, idx) in calendarDays" :key="idx"
            :class="{ empty: day === null, day: day !== null, selected: day !== null && isSelected(day), today: day !== null && isToday(day) }"
            @click="day !== null && selectDay(day)">{{ day ?? '' }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style lang="less" scoped>
.date-picker { position: relative; margin-bottom: 12px; }

.date-input {
  width: 100%;
  padding: 10px 14px;
  border: 1.5px solid var(--border-input);
  border-radius: var(--radius-sm);
  background: var(--bg-input);
  color: var(--text);
  font-size: 14px;
  cursor: pointer;
  display: flex;
  justify-content: space-between;
  align-items: center;
  transition: border-color 0.2s;

  .placeholder { color: var(--text-placeholder); }
  .icon { font-size: 14px; }
  &:active { border-color: var(--primary); }
}

.picker-overlay {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  background: var(--bg-modal-overlay);
  backdrop-filter: blur(4px);
  z-index: 2000;
  display: flex;
  align-items: center;
  justify-content: center;
}

.picker-panel {
  background: var(--bg-modal);
  border-radius: var(--radius-lg);
  padding: 16px;
  width: 300px;
  user-select: none;
  box-shadow: var(--shadow-lg);
  border: 1px solid var(--border);
}

.picker-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;

  .month-label { font-size: 15px; font-weight: 700; color: var(--text); }
  .nav-btn {
    width: 30px; height: 30px;
    border-radius: var(--radius-full);
    border: 1.5px solid var(--border);
    background: var(--bg-card);
    color: var(--text);
    font-size: 16px;
    cursor: pointer;
    display: flex; align-items: center; justify-content: center;
    &:active { background: var(--primary-light); }
  }
}

.picker-weekdays {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  text-align: center;
  margin-bottom: 4px;
  span { font-size: 11px; color: var(--text-muted); padding: 4px 0; font-weight: 600; }
}

.picker-days {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  text-align: center;
  gap: 2px;

  .empty { padding: 7px 0; }
  .day {
    padding: 7px 0;
    border-radius: var(--radius-full);
    font-size: 13px;
    color: var(--text);
    cursor: pointer;
    font-weight: 600;
    transition: all 0.15s;
    &:active { background: var(--primary-light); }
    &.today { color: var(--primary); }
    &.selected { background: var(--primary); color: var(--primary-text); }
  }
}
</style>
