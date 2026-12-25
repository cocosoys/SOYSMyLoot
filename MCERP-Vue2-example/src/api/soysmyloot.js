import request from '@/utils/request'

/**
 * SOYSMyLoot ERP 业务 API
 * baseURL 由 SOYS 契约注入（生产 = /api/plugins/SOYSMyLoot，开发 = /dev-api 代理）
 * 路径与后端 Controller 类级前缀 /erp/* 一一对应
 */

/* ================= 礼包 ================= */
export function listReward(params) {
  return request({ url: '/erp/reward/list', method: 'get', params })
}
export function getReward(id) {
  return request({ url: '/erp/reward/get', method: 'get', params: { id } })
}
export function saveReward(data) {
  return request({ url: '/erp/reward/save', method: 'post', data })
}
export function deleteReward(id) {
  return request({ url: '/erp/reward/delete', method: 'post', params: { id } })
}
export function toggleReward(data) {
  return request({ url: '/erp/reward/toggle', method: 'post', data })
}
export function giveReward(data) {
  return request({ url: '/erp/reward/give', method: 'post', data })
}
export function resetClaim(data) {
  return request({ url: '/erp/reward/reset-claim', method: 'post', data })
}
export function loadRewardItems(rewardId) {
  return request({ url: '/erp/reward/items', method: 'get', params: { rewardId } })
}
export function saveRewardItems(data) {
  return request({ url: '/erp/reward/items/save', method: 'post', data })
}
export function copyHand(data) {
  return request({ url: '/erp/reward/copy-hand', method: 'post', data })
}
/** 领取反馈枚举候选（Sound / Particle 名称 + 推荐默认值） */
export function getFeedbackOptions() {
  return request({ url: '/erp/reward/feedback-options', method: 'get' })
}

/* ================= 怪物 ================= */
export function listMonster(params) {
  return request({ url: '/erp/monster/list', method: 'get', params })
}
export function saveMonster(data) {
  return request({ url: '/erp/monster/save', method: 'post', data })
}
export function deleteMonster(id) {
  return request({ url: '/erp/monster/delete', method: 'post', params: { id } })
}

/* ================= 领取记录 ================= */
export function listClaim(params) {
  return request({ url: '/erp/claim/list', method: 'get', params })
}

/* ================= 玩家侧月卡（一次性 token 鉴权，匿名端点 /player/*） ================= */
export function playerMonthlyList(token) {
  return request({ url: '/player/monthly-list', method: 'get', params: { token } })
}
export function playerClaim(token, rewardId) {
  return request({ url: '/player/claim', method: 'post', data: { token, rewardId } })
}
