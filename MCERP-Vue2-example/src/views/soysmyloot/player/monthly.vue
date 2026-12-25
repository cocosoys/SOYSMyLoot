<template>
  <div class="mc-page">
    <!-- 顶部信息条 -->
    <div class="mc-topbar">
      <div class="mc-brand">
        <img :src="mcAsset('bundle.png')" alt="" />
        <span>每月战令</span>
      </div>
      <div class="mc-player" v-if="playerName">
        <span class="mc-player-name">{{ playerName }}</span>
        <span class="mc-progress-text">已解锁 Lv.{{ unlockedLevel }} / Lv.{{ totalLevels }}</span>
      </div>
    </div>

    <!-- Hero 大礼包 -->
    <div class="mc-hero">
      <div class="mc-hero-glow"></div>
      <img class="mc-hero-icon" :src="mcAsset('bundle.png')" alt="gift" />
      <h1 class="mc-hero-title">{{ playerName ? playerName + ' 的' : '' }}每月战令</h1>
      <p class="mc-hero-sub">滑动浏览本月全部等级奖励，点击「领取」即可入包</p>
    </div>

    <!-- 加载中 / 错误 -->
    <div v-if="loading" class="mc-status">
      <img :src="mcAsset('bundle.png')" class="mc-spin" alt="" />
      <p>正在加载战令数据…</p>
    </div>
    <div v-else-if="error" class="mc-status mc-error">
      <p>{{ error }}</p>
      <p class="mc-hint">请回到游戏内重新输入 <code>/monthly</code> 获取新链接</p>
    </div>
    <div v-else-if="!list.length" class="mc-status">
      <p>本月暂未配置任何月卡奖励（monthly_*）</p>
    </div>

    <!-- 电梯列表 -->
    <div v-else class="mc-elevator">
      <div
        v-for="item in list"
        :key="item.id"
        class="mc-card"
        :class="{
          claimed: item.claimed,
          available: item.canClaim && !item.claimed,
          locked: !item.canClaim && !item.claimed
        }"
      >
        <div class="mc-card-level">
          <span class="mc-level-num">{{ item.level }}</span>
          <span class="mc-level-tag" v-if="item.claimed">已领取</span>
          <span class="mc-level-tag mc-tag-available" v-else-if="item.canClaim">可领取</span>
          <span class="mc-level-tag mc-tag-locked" v-else>未解锁</span>
        </div>
        <div class="mc-card-body">
          <div class="mc-card-name">{{ item.name || ('Lv.' + item.level) }}</div>
          <div class="mc-card-desc" v-if="item.description">{{ item.description }}</div>
          <div class="mc-items">
            <div
              v-for="(it, i) in (item.preview || [])"
              :key="i"
              class="mc-item"
              :title="(it.name || it.material) + (it.amount > 1 ? ' ×' + it.amount : '')"
            >
              <img :src="mcMaterialIcon(it.material)" alt="" />
              <span class="mc-item-amount" v-if="it.amount > 1">×{{ it.amount }}</span>
            </div>
          </div>
        </div>
        <div class="mc-card-action">
          <button
            v-if="item.canClaim && !item.claimed"
            class="mc-btn"
            :disabled="claimingId === item.id"
            @click="onClaim(item)"
          >{{ claimingId === item.id ? '领取中…' : '领取' }}</button>
          <span v-else-if="item.claimed" class="mc-check">✓</span>
          <span v-else-if="item.cooldownLeftMs > 0" class="mc-cd">{{ formatCd(item.cooldownLeftMs) }}</span>
        </div>
      </div>
    </div>

    <div class="mc-footer">
      <span>SOYSMyLoot · 每月战令</span>
    </div>
  </div>
</template>

<script>
import { playerMonthlyList, playerClaim } from '@/api/soysmyloot'

// Material → 贴图文件映射（缺省走 barrel_top.png 占位）
const ICON_MAP = {
  DIAMOND: 'diamond.png',
  EMERALD: 'emerald.png',
  GOLD_INGOT: 'gold_ingot.png',
  IRON_INGOT: 'iron_ingot.png',
  NETHER_STAR: 'nether_star.png',
  TOTEM_OF_UNDYING: 'totem_of_undying.png',
  GOLDEN_APPLE: 'golden_apple.png',
  CAKE: 'cake.png',
  COOKIE: 'cookie.png',
  ENCHANTED_BOOK: 'enchanted_book.png',
  FIREWORK_CHARGE: 'firework_star.png',
  FIREWORK_STAR: 'firework_star.png'
}

export default {
  name: 'PlayerMonthly',
  data() {
    return {
      token: '',
      playerName: '',
      list: [],
      loading: true,
      error: '',
      claimingId: '',
      unlockedLevel: 0,
      totalLevels: 0
    }
  },
  created() {
    const url = new URL(window.location.href)
    this.token = url.searchParams.get('token') || ''
    if (!this.token) {
      this.error = '链接缺少 token 参数'
      this.loading = false
      return
    }
    this.load()
  },
  methods: {
    mcAsset(name) {
      // public/static/mc/ 下的资源，经 publicPath 引用
      return (process.env.BASE_URL || '/') + 'static/mc/' + name
    },
    mcMaterialIcon(material) {
      if (!material) return this.mcAsset('barrel_top.png')
      return this.mcAsset(ICON_MAP[material.toUpperCase()] || 'barrel_top.png')
    },
    load() {
      this.loading = true
      this.error = ''
      playerMonthlyList(this.token).then(res => {
        const data = res.data || []
        this.list = data
        this.playerName = data.length ? data[0].playerName : ''
        this.unlockedLevel = data.length ? data[0].unlockedLevel : 0
        this.totalLevels = data.length ? Math.max(...data.map(d => d.level)) : 0
      }).catch(err => {
        this.error = (err && err.message) || '加载失败'
      }).finally(() => { this.loading = false })
    },
    onClaim(item) {
      this.claimingId = item.id
      playerClaim(this.token, item.id).then(() => {
        this.$message && this.$message.success ? this.$message.success('领取成功') : alert('领取成功')
        this.load()
      }).catch(err => {
        alert((err && err.message) || '领取失败')
      }).finally(() => { this.claimingId = '' })
    },
    formatCd(ms) {
      const s = Math.ceil(ms / 1000)
      if (s < 60) return s + 's'
      const m = Math.floor(s / 60)
      if (m < 60) return m + 'm'
      const h = Math.floor(m / 60)
      return h + 'h'
    }
  }
}
</script>

<style scoped>
.mc-page {
  min-height: 100vh;
  background:
    radial-gradient(ellipse at top, rgba(80, 60, 160, 0.35), transparent 60%),
    linear-gradient(180deg, #0b0d1f 0%, #141833 60%, #0b0d1f 100%);
  color: #e8e8f0;
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
  padding-bottom: 60px;
}

.mc-topbar {
  display: flex; justify-content: space-between; align-items: center;
  padding: 14px 24px;
  background: rgba(0,0,0,0.35);
  border-bottom: 1px solid rgba(255,255,255,0.06);
}
.mc-brand { display: flex; align-items: center; gap: 8px; font-weight: 600; font-size: 16px; }
.mc-brand img { width: 26px; height: 26px; image-rendering: pixelated; }
.mc-player { text-align: right; font-size: 13px; color: #b8b8d0; }
.mc-player-name { display: block; color: #fff; font-weight: 600; }

.mc-hero {
  position: relative;
  text-align: center;
  padding: 60px 20px 40px;
}
.mc-hero-glow {
  position: absolute; left: 50%; top: 30px; transform: translateX(-50%);
  width: 220px; height: 220px; border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 215, 100, 0.45), transparent 65%);
  filter: blur(20px);
  animation: pulse 2.6s ease-in-out infinite;
}
.mc-hero-icon {
  position: relative;
  width: 160px; height: 160px;
  image-rendering: pixelated;
  filter: drop-shadow(0 10px 24px rgba(255, 200, 80, 0.45));
  animation: float 3.2s ease-in-out infinite;
}
.mc-hero-title {
  margin: 18px 0 6px;
  font-size: 32px; font-weight: 700;
  background: linear-gradient(180deg, #fff 30%, #ffd768);
  -webkit-background-clip: text; background-clip: text; color: transparent;
}
.mc-hero-sub { color: #9a9ab8; font-size: 14px; margin: 0; }

@keyframes float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
@keyframes pulse { 0%,100% { opacity: 0.7; } 50% { opacity: 1; } }

.mc-status {
  text-align: center; padding: 60px 20px; color: #b8b8d0;
}
.mc-status.mc-error { color: #ff8a8a; }
.mc-hint { font-size: 13px; opacity: 0.8; }
.mc-spin { width: 48px; height: 48px; image-rendering: pixelated; animation: float 1.6s ease-in-out infinite; }

.mc-elevator {
  max-width: 760px; margin: 0 auto; padding: 0 16px;
  display: flex; flex-direction: column; gap: 14px;
}
.mc-card {
  display: flex; align-items: center; gap: 16px;
  padding: 16px 18px;
  background: rgba(255,255,255,0.04);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 14px;
  transition: transform .15s, border-color .15s;
}
.mc-card:hover { transform: translateY(-2px); border-color: rgba(255, 215, 100, 0.4); }
.mc-card.claimed { opacity: 0.6; }
.mc-card.available { border-color: rgba(82, 196, 26, 0.5); background: rgba(82, 196, 26, 0.06); }

.mc-card-level {
  width: 70px; text-align: center; flex-shrink: 0;
}
.mc-level-num {
  display: block; font-size: 28px; font-weight: 700; color: #ffd768;
}
.mc-level-tag {
  display: inline-block; margin-top: 4px; padding: 2px 8px;
  font-size: 11px; border-radius: 10px;
  background: rgba(255,255,255,0.1); color: #ccc;
}
.mc-tag-available { background: rgba(82,196,26,0.2); color: #7bed9f; }
.mc-tag-locked { background: rgba(255,255,255,0.06); color: #888; }

.mc-card-body { flex: 1; min-width: 0; }
.mc-card-name { font-size: 16px; font-weight: 600; color: #fff; }
.mc-card-desc { font-size: 12px; color: #9a9ab8; margin-top: 2px; }

.mc-items { display: flex; gap: 6px; margin-top: 10px; flex-wrap: wrap; }
.mc-item {
  position: relative; width: 36px; height: 36px;
  background: rgba(0,0,0,0.35); border: 1px solid rgba(255,255,255,0.1);
  border-radius: 6px; padding: 3px;
}
.mc-item img { width: 100%; height: 100%; image-rendering: pixelated; display: block; }
.mc-item-amount {
  position: absolute; right: 2px; bottom: 0;
  font-size: 10px; color: #fff; font-weight: 700;
  text-shadow: 1px 1px 0 #000;
}

.mc-card-action { width: 90px; text-align: center; flex-shrink: 0; }
.mc-btn {
  background: linear-gradient(180deg, #ffd768, #e6a817);
  color: #3a2500; border: none; border-radius: 8px;
  padding: 8px 16px; font-size: 14px; font-weight: 700; cursor: pointer;
  box-shadow: 0 4px 12px rgba(255, 200, 80, 0.35);
}
.mc-btn:disabled { opacity: 0.6; cursor: not-allowed; }
.mc-check { font-size: 22px; color: #7bed9f; font-weight: 700; }
.mc-cd { font-size: 12px; color: #9a9ab8; }

.mc-footer {
  text-align: center; margin-top: 40px; font-size: 12px; color: #666;
}
</style>
