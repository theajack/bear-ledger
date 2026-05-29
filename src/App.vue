<!--
 * @Author: theajack
 * @Date: 2023-04-04 23:20:27
 * @Description: App 路由容器
-->
<script setup lang="ts">
import { ref } from 'vue';
import Login from './components/Login.vue';
import Register from './components/Register.vue';
import Ledger from './components/Ledger.vue';
import PwaTip from './components/PwaTip.vue';
import { isLoggedIn } from './scripts/auth';
import './scripts/theme';

type IPage = 'login' | 'register' | 'ledger';

const page = ref<IPage>(isLoggedIn() ? 'ledger' : 'login');

const goLogin = () => page.value = 'login';
const goRegister = () => page.value = 'register';
const goLedger = () => page.value = 'ledger';
</script>

<template>
  <PwaTip />
  <Ledger v-if="page === 'ledger'" @logout="goLogin" />
  <Login v-else-if="page === 'login'" @success="goLedger" @go-register="goRegister" />
  <Register v-else-if="page === 'register'" @success="goLedger" @go-login="goLogin" />
</template>
