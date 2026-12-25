<template>
  <div class="app-container">
    <!-- 搜索栏 -->
    <el-form :model="queryParams" ref="queryForm" :inline="true" v-show="showSearch">
      <el-form-item label="关键词" prop="keyword">
        <el-input v-model="queryParams.keyword" placeholder="礼包 ID / 名称" clearable size="small" style="width: 220px" @keyup.enter.native="handleQuery" />
      </el-form-item>
      <el-form-item label="阶段" prop="stage">
        <el-input v-model="queryParams.stage" placeholder="如 daily / weekly" clearable size="small" style="width: 160px" @keyup.enter.native="handleQuery" />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="el-icon-search" size="mini" @click="handleQuery">搜索</el-button>
        <el-button icon="el-icon-refresh" size="mini" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button type="primary" plain icon="el-icon-plus" size="mini" @click="handleAdd">新增礼包</el-button>
      </el-col>
      <right-toolbar :showSearch.sync="showSearch" @queryTable="getList"></right-toolbar>
    </el-row>

    <!-- 列表 -->
    <el-table v-loading="loading" :data="list">
      <el-table-column label="ID" align="center" prop="id" width="140" show-overflow-tooltip />
      <el-table-column label="名称" align="center" prop="name" min-width="140" show-overflow-tooltip />
      <el-table-column label="阶段" align="center" prop="stage" width="100" />
      <el-table-column label="启用" align="center" width="80">
        <template slot-scope="scope">
          <el-tag :type="scope.row.enabled ? 'success' : 'danger'" size="mini">
            {{ scope.row.enabled ? '启用' : '禁用' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="可重复" align="center" width="80">
        <template slot-scope="scope">
          <el-tag :type="scope.row.repeatable ? 'success' : 'info'" size="mini">{{ scope.row.repeatable ? '是' : '否' }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="冷却(秒)" align="center" prop="cooldown" width="90" />
      <el-table-column label="每日上限" align="center" prop="dailyLimit" width="90" />
      <el-table-column label="物品数" align="center" prop="itemCount" width="80" />
      <el-table-column label="累计领取" align="center" prop="claimCount" width="90" />
      <el-table-column label="操作" align="center" width="420" fixed="right" class-name="small-padding fixed-width">
        <template slot-scope="scope">
          <el-button size="mini" type="success" icon="el-icon-present" @click="openGive(scope.row)">领取</el-button>
          <el-button size="mini" type="warning" icon="el-icon-refresh-left" @click="openReset(scope.row)">重置领取</el-button>
          <el-button size="mini" type="primary" icon="el-icon-box" @click="openItems(scope.row)">礼品配置</el-button>
          <el-button size="mini" type="info" icon="el-icon-setting" @click="openConfig(scope.row)">配置</el-button>
          <el-button size="mini" type="info" icon="el-icon-document" @click="openClaimLog(scope.row)">领取记录</el-button>
          <el-button size="mini" :type="scope.row.enabled ? 'danger' : 'success'" icon="el-icon-open" @click="onToggle(scope.row)">
            {{ scope.row.enabled ? '禁用' : '启用' }}
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <pagination v-show="total > 0" :total="total" :page.sync="queryParams.pageNum" :limit.sync="queryParams.pageSize" @pagination="getList" />

    <!-- ==================== 配置对话框（新建/编辑礼包元数据） ==================== -->
    <el-dialog :title="configTitle" :visible.sync="configOpen" width="720px" append-to-body>
      <el-form ref="configForm" :model="configForm" :rules="configRules" label-width="110px" size="small">
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="礼包 ID" prop="id">
              <el-input v-model="configForm.id" :disabled="!!configForm._isEdit" placeholder="唯一标识，如 daily_pack" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="显示名称" prop="name">
              <el-input v-model="configForm.name" placeholder="玩家看到的礼包名" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="阶段" prop="stage">
              <el-select v-model="configForm.stage" placeholder="选择阶段" style="width:100%">
                <el-option label="一次性 / 主线" value="once" />
                <el-option label="每日" value="daily" />
                <el-option label="每周" value="weekly" />
                <el-option label="每月" value="monthly" />
                <el-option label="自定义" value="custom" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="描述">
              <el-input v-model="configForm.description" placeholder="一句话说明" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="8">
            <el-form-item label="可重复">
              <el-switch v-model="configForm.repeatable" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="部分领取">
              <el-switch v-model="configForm.partial" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="启用">
              <el-switch v-model="configForm.enabled" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="8">
            <el-form-item label="冷却(秒)">
              <el-input-number v-model="configForm.cooldown" :min="0" controls-position="right" style="width:100%" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="每日上限">
              <el-input-number v-model="configForm.dailyLimit" :min="0" controls-position="right" style="width:100%" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="每周上限">
              <el-input-number v-model="configForm.weeklyLimit" :min="0" controls-position="right" style="width:100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="money 货币奖励">
              <el-input-number v-model="configForm.money" :min="0" controls-position="right" style="width:100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="points 点券奖励">
              <el-input-number v-model="configForm.points" :min="0" controls-position="right" style="width:100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="部分领取单位(per)">
          <el-input-number v-model="configForm.per" :min="0" controls-position="right" style="width:100%" />
        </el-form-item>
        <el-form-item label="命令列表">
          <el-input v-model="configForm.commandsText" type="textarea" :rows="3" placeholder="每行一条控制台命令；用 %player% 占位玩家名" />
        </el-form-item>
        <el-form-item label="前置礼包 requires">
          <el-input v-model="configForm.requiresText" type="textarea" :rows="2" placeholder="每行一条前置礼包 ID" />
        </el-form-item>
        <el-form-item label="随机池 random-pool">
          <el-input v-model="configForm.poolText" type="textarea" :rows="2" placeholder="每行一个奖励 ID" />
        </el-form-item>
        <el-form-item label="玩家消息">
          <el-input v-model="configForm.messagesText" type="textarea" :rows="2" placeholder="每行一条，用 & 写颜色码" />
        </el-form-item>

        <!-- 领取反馈：每个礼包独立配置；不启用 = 本礼包不播放任何反馈 -->
        <el-divider content-position="left">领取反馈（音效与粒子）</el-divider>
        <div class="cfg-hint" style="margin-bottom:10px">
          不启用表示本礼包不播放反馈；留空音效/粒子名称则不播放该项。
          <el-button type="text" icon="el-icon-magic-stick" @click="fillRecommendedFeedback">填入推荐值</el-button>
        </div>
        <el-form-item label="启用反馈">
          <el-switch v-model="configForm.feedback.enabled" />
        </el-form-item>
        <template v-if="configForm.feedback.enabled">
          <el-row :gutter="16">
            <el-col :span="12">
              <el-form-item label="成功音效">
                <el-select v-model="configForm.feedback.sound" filterable clearable allow-create placeholder="留空不播放" style="width:100%">
                  <el-option v-for="s in feedbackOptions.sounds" :key="s" :label="s" :value="s" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="成功粒子">
                <el-select v-model="configForm.feedback.particle" filterable clearable allow-create placeholder="留空不播放" style="width:100%">
                  <el-option v-for="p in feedbackOptions.particles" :key="p" :label="p" :value="p" />
                </el-select>
              </el-form-item>
            </el-col>
          </el-row>
          <el-row :gutter="16">
            <el-col :span="8">
              <el-form-item label="音效音量">
                <el-input-number v-model="configForm.feedback.volume" :min="0" :step="0.1" :precision="1" controls-position="right" style="width:100%" />
              </el-form-item>
            </el-col>
            <el-col :span="8">
              <el-form-item label="音效音调">
                <el-input-number v-model="configForm.feedback.pitch" :min="0.5" :max="2" :step="0.1" :precision="1" controls-position="right" style="width:100%" />
              </el-form-item>
            </el-col>
            <el-col :span="8">
              <el-form-item label="粒子数量">
                <el-input-number v-model="configForm.feedback.count" :min="0" controls-position="right" style="width:100%" />
              </el-form-item>
            </el-col>
          </el-row>
          <el-form-item label="粒子扩散范围">
            <el-input-number v-model="configForm.feedback.offset" :min="0" :step="0.1" :precision="1" controls-position="right" />
          </el-form-item>
        </template>
      </el-form>
      <div slot="footer">
        <el-button @click="configOpen = false">取消</el-button>
        <el-button type="primary" :loading="configSaving" @click="submitConfig">保存</el-button>
      </div>
    </el-dialog>

    <!-- ==================== 礼品配置抽屉（mcmod 风格物品栏） ==================== -->
    <el-drawer :title="'礼品配置 · ' + (currentReward && currentReward.name || '')" :visible.sync="itemsOpen" size="640px" direction="rtl">
      <div style="padding: 16px">
        <div style="margin-bottom: 12px">
          <el-button type="primary" icon="el-icon-download" :loading="copyLoading" @click="onCopyHand">从在线玩家背包拷贝</el-button>
          <span style="margin-left: 12px; color:#909399; font-size: 12px">点击格子编辑物品；留空 Material 即清空该格。</span>
        </div>

        <div class="mc-grid">
          <div
            v-for="slot in 36"
            :key="slot"
            class="mc-slot"
            :class="{ empty: !items[slot-1] }"
            @click="openItemEditor(slot - 1)"
          >
            <template v-if="items[slot-1]">
              <div class="mc-slot-head">
                <span class="mc-slot-amount" v-if="items[slot-1].amount > 1">×{{ items[slot-1].amount }}</span>
              </div>
              <div class="mc-slot-name">{{ items[slot-1].name || items[slot-1].material }}</div>
              <div class="mc-slot-mat">{{ items[slot-1].material }}</div>
            </template>
            <template v-else>
              <div class="mc-slot-empty">+</div>
            </template>
          </div>
        </div>

        <div style="margin-top: 16px; text-align: right">
          <el-button @click="itemsOpen = false">取消</el-button>
          <el-button type="primary" :loading="itemsSaving" @click="submitItems">保存物品栏</el-button>
        </div>
      </div>
    </el-drawer>

    <item-editor ref="itemEditor" v-on:input="onItemEdited" />

    <!-- ==================== 代发奖励 / 重置领取 ==================== -->
    <el-dialog :title="actionTitle" :visible.sync="actionOpen" width="440px" append-to-body>
      <el-form label-width="90px" size="small">
        <el-form-item label="玩家名">
          <el-input v-model="actionPlayer" placeholder="输入在线玩家名" clearable />
        </el-form-item>
      </el-form>
      <div slot="footer">
        <el-button @click="actionOpen = false">取消</el-button>
        <el-button type="primary" :loading="actionLoading" @click="submitAction">确定</el-button>
      </div>
    </el-dialog>

    <!-- ==================== 领取记录抽屉 ==================== -->
    <el-drawer :title="'领取记录 · ' + (currentReward && currentReward.name || '')" :visible.sync="claimOpen" size="640px" direction="rtl">
      <div style="padding: 16px">
        <el-table :data="claimList" v-loading="claimLoading" size="small">
          <el-table-column label="玩家" prop="playerName" />
          <el-table-column label="次数" prop="claimCount" width="80" align="center" />
          <el-table-column label="最近领取" prop="lastClaimAt" width="160" />
        </el-table>
      </div>
    </el-drawer>
  </div>
</template>

<script>
import {
  listReward, getReward, saveReward, deleteReward, toggleReward,
  giveReward, resetClaim, loadRewardItems, saveRewardItems, copyHand, listClaim,
  getFeedbackOptions
} from '@/api/soysmyloot'
import ItemEditor from './ItemEditor.vue'

/** 反馈默认：不启用 = 该礼包不播放任何反馈 */
const emptyFeedback = () => ({
  enabled: false, sound: '', volume: 1.0, pitch: 1.0,
  particle: '', count: 30, offset: 0.6
})

const emptyConfig = () => ({
  id: '', name: '', description: '', stage: 'once',
  enabled: true, repeatable: false, partial: false,
  cooldown: 0, dailyLimit: 0, weeklyLimit: 0,
  money: 0, points: 0, per: 0,
  requiresText: '', poolText: '', commandsText: '', messagesText: '',
  feedback: emptyFeedback(),
  _isEdit: false
})

export default {
  name: 'RewardList',
  components: { ItemEditor },
  data() {
    return {
      showSearch: true,
      feedbackOptions: { sounds: [], particles: [], recommended: {} },
      loading: false,
      list: [],
      total: 0,
      queryParams: { pageNum: 1, pageSize: 10, keyword: '', stage: '' },

      // 配置对话框
      configOpen: false,
      configTitle: '新增礼包',
      configSaving: false,
      configForm: emptyConfig(),
      configRules: {
        id: [{ required: true, message: '礼包 ID 必填', trigger: 'blur' }],
        name: [{ required: true, message: '名称必填', trigger: 'blur' }]
      },

      // 物品栏
      itemsOpen: false,
      items: new Array(36).fill(null),
      itemsSaving: false,
      copyLoading: false,
      currentReward: null,
      editingSlot: -1,

      // 代发/重置
      actionOpen: false,
      actionTitle: '',
      actionPlayer: '',
      actionType: '', // give | reset
      actionLoading: false,
      currentActionReward: null,

      // 领取记录
      claimOpen: false,
      claimList: [],
      claimLoading: false
    }
  },
  created() {
    this.getList()
    this.loadFeedbackOptions()
  },
  methods: {
    loadFeedbackOptions() {
      getFeedbackOptions().then(res => {
        this.feedbackOptions = res.data || { sounds: [], particles: [], recommended: {} }
      }).catch(() => {})
    },
    fillRecommendedFeedback() {
      const r = this.feedbackOptions.recommended || {}
      this.configForm.feedback = {
        enabled: true,
        sound: r.sound || 'ENTITY_PLAYER_LEVELUP',
        volume: r.volume == null ? 1.0 : r.volume,
        pitch: r.pitch == null ? 1.0 : r.pitch,
        particle: r.particle || 'VILLAGER_HAPPY',
        count: r.count == null ? 30 : r.count,
        offset: r.offset == null ? 0.6 : r.offset
      }
    },
    getList() {
      this.loading = true
      listReward(this.queryParams).then(res => {
        this.list = res.rows || []
        this.total = res.total || 0
      }).finally(() => { this.loading = false })
    },
    handleQuery() {
      this.queryParams.pageNum = 1
      this.getList()
    },
    resetQuery() {
      this.queryParams = { pageNum: 1, pageSize: 10, keyword: '', stage: '' }
      this.getList()
    },
    handleAdd() {
      this.configForm = emptyConfig()
      this.configTitle = '新增礼包'
      this.configOpen = true
    },
    openConfig(row) {
      getReward(row.id).then(res => {
        const d = res.data || {}
        const fb = d.feedback || {}
        this.configForm = {
          id: d.id, name: d.name || '', description: d.description || '', stage: d.stage || 'once',
          enabled: !!d.enabled, repeatable: !!d.repeatable, partial: !!d.partial,
          cooldown: d.cooldown || 0, dailyLimit: d.dailyLimit || 0, weeklyLimit: d.weeklyLimit || 0,
          money: d.money || 0, points: d.points || 0, per: d.per || 0,
          requiresText: (d.requires || []).join('\n'),
          poolText: (d.pool || []).join('\n'),
          commandsText: (d.commands || []).join('\n'),
          messagesText: (d.messages || []).join('\n'),
          feedback: {
            enabled: !!fb.enabled,
            sound: fb.sound || '',
            volume: fb.volume == null ? 1.0 : fb.volume,
            pitch: fb.pitch == null ? 1.0 : fb.pitch,
            particle: fb.particle || '',
            count: fb.count == null ? 30 : fb.count,
            offset: fb.offset == null ? 0.6 : fb.offset
          },
          _isEdit: true
        }
        this.configTitle = '编辑礼包 · ' + d.name
        this.configOpen = true
      })
    },
    submitConfig() {
      this.$refs.configForm.validate(valid => {
        if (!valid) return
        this.configSaving = true
        const f = this.configForm
        const payload = {
          id: f.id, name: f.name, description: f.description, stage: f.stage,
          enabled: f.enabled, repeatable: f.repeatable, partial: f.partial,
          cooldown: f.cooldown, dailyLimit: f.dailyLimit, weeklyLimit: f.weeklyLimit,
          money: f.money, points: f.points, per: f.per > 0 ? f.per : null,
          // conditions / items 由 rewards.yml 与「礼品配置」抽屉维护，此处不提交以免覆盖
          requires: f.requiresText.split('\n').map(s => s.trim()).filter(Boolean),
          pool: f.poolText.split('\n').map(s => s.trim()).filter(Boolean),
          commands: f.commandsText.split('\n').map(s => s.trim()).filter(Boolean),
          messages: f.messagesText.split('\n').map(s => s.trim()).filter(Boolean),
          feedback: {
            enabled: !!f.feedback.enabled,
            sound: f.feedback.sound || '',
            volume: f.feedback.volume,
            pitch: f.feedback.pitch,
            particle: f.feedback.particle || '',
            count: f.feedback.count,
            offset: f.feedback.offset
          }
        }
        saveReward(payload).then(() => {
          this.$message.success('保存成功')
          this.configOpen = false
          this.getList()
        }).finally(() => { this.configSaving = false })
      })
    },
    onToggle(row) {
      toggleReward({ id: row.id, enabled: !row.enabled }).then(() => {
        this.$message.success(row.enabled ? '已禁用' : '已启用')
        this.getList()
      })
    },
    openGive(row) {
      this.actionType = 'give'
      this.actionTitle = '代发奖励 · ' + row.name
      this.currentActionReward = row
      this.actionPlayer = ''
      this.actionOpen = true
    },
    openReset(row) {
      this.actionType = 'reset'
      this.actionTitle = '重置领取 · ' + row.name
      this.currentActionReward = row
      this.actionPlayer = ''
      this.actionOpen = true
    },
    submitAction() {
      if (!this.actionPlayer) {
        this.$message.warning('请输入玩家名')
        return
      }
      this.actionLoading = true
      const req = this.actionType === 'give' ? giveReward : resetClaim
      req({ playerName: this.actionPlayer, rewardId: this.currentActionReward.id }).then(() => {
        this.$message.success('操作成功')
        this.actionOpen = false
        this.getList()
      }).finally(() => { this.actionLoading = false })
    },
    openItems(row) {
      this.currentReward = row
      loadRewardItems(row.id).then(res => {
        const arr = res.data || []
        const grid = new Array(36).fill(null)
        arr.forEach(it => { if (it.slot >= 0 && it.slot < 36) grid[it.slot] = it })
        this.items = grid
        this.itemsOpen = true
      })
    },
    openItemEditor(slot) {
      this.editingSlot = slot
      this.$refs.itemEditor.open(this.items[slot], slot)
    },
    onItemEdited(item) {
      this.$set(this.items, this.editingSlot, item)
    },
    onCopyHand() {
      this.$prompt('请输入在线管理员玩家名（读取其背包 36 格）', '从背包拷贝', {
        confirmButtonText: '拷贝',
        cancelButtonText: '取消',
        inputPattern: /\S+/,
        inputErrorMessage: '玩家名不能为空'
      }).then(({ value }) => {
        this.copyLoading = true
        copyHand({ playerName: value }).then(res => {
          const arr = res.data || []
          const grid = new Array(36).fill(null)
          arr.forEach(it => { if (it.slot >= 0 && it.slot < 36) grid[it.slot] = it })
          this.items = grid
          this.$message.success('已拷贝 ' + arr.length + ' 个物品，请检查后保存')
        }).finally(() => { this.copyLoading = false })
      }).catch(() => {})
    },
    submitItems() {
      this.itemsSaving = true
      const items = this.items.filter(Boolean)
      saveRewardItems({ rewardId: this.currentReward.id, items }).then(() => {
        this.$message.success('物品栏已保存')
        this.itemsOpen = false
        this.getList()
      }).finally(() => { this.itemsSaving = false })
    },
    openClaimLog(row) {
      this.currentReward = row
      this.claimOpen = true
      this.claimLoading = true
      listClaim({ pageNum: 1, pageSize: 200, rewardId: row.id }).then(res => {
        this.claimList = res.rows || []
      }).finally(() => { this.claimLoading = false })
    }
  }
}
</script>

<style scoped>
.cfg-hint { font-size: 12px; color: #909399; line-height: 1.5; }
.mc-grid {
  display: grid;
  grid-template-columns: repeat(9, 1fr);
  gap: 6px;
  background: #c6c6c6;
  padding: 8px;
  border: 2px solid #555;
  border-radius: 4px;
}
.mc-slot {
  position: relative;
  aspect-ratio: 1 / 1;
  background: #8b8b8b;
  border: 2px solid #373737;
  border-radius: 3px;
  cursor: pointer;
  padding: 4px;
  box-sizing: border-box;
  overflow: hidden;
  transition: transform .08s;
}
.mc-slot:hover { transform: scale(1.04); background: #9d9d9d; }
.mc-slot.empty { background: #7a7a7a; }
.mc-slot-empty {
  position: absolute; inset: 0;
  display: flex; align-items: center; justify-content: center;
  color: #555; font-size: 18px;
}
.mc-slot-head { position: absolute; top: 2px; right: 4px; }
.mc-slot-amount { color: #fff; font-weight: bold; font-size: 12px; text-shadow: 1px 1px 0 #3f3f3f; }
.mc-slot-name {
  position: absolute; left: 2px; right: 2px; bottom: 2px;
  color: #fff; font-size: 10px; line-height: 1.1;
  text-shadow: 1px 1px 0 #3f3f3f;
  overflow: hidden; text-overflow: ellipsis; display: -webkit-box;
  -webkit-line-clamp: 2; -webkit-box-orient: vertical;
}
.mc-slot-mat {
  color: #ffe94f; font-size: 9px; position: absolute; left: 2px; top: 2px;
  text-shadow: 1px 1px 0 #3f3f3f;
}
</style>
