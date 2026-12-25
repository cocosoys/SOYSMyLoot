<template>
  <div class="app-container">
    <el-form :model="queryParams" :inline="true" v-show="showSearch">
      <el-form-item label="玩家名" prop="playerName">
        <el-input v-model="queryParams.playerName" placeholder="模糊匹配玩家名" clearable size="small" style="width: 200px" @keyup.enter.native="handleQuery" />
      </el-form-item>
      <el-form-item label="礼包 ID" prop="rewardId">
        <el-input v-model="queryParams.rewardId" placeholder="精确匹配礼包 ID" clearable size="small" style="width: 200px" @keyup.enter.native="handleQuery" />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="el-icon-search" size="mini" @click="handleQuery">搜索</el-button>
        <el-button icon="el-icon-refresh" size="mini" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-table v-loading="loading" :data="list">
      <el-table-column label="玩家" align="center" prop="playerName" min-width="140" />
      <el-table-column label="UUID" align="center" prop="playerUuid" width="180" show-overflow-tooltip />
      <el-table-column label="礼包 ID" align="center" prop="rewardId" min-width="140" show-overflow-tooltip />
      <el-table-column label="礼包名" align="center" prop="rewardName" min-width="140" show-overflow-tooltip />
      <el-table-column label="领取次数" align="center" prop="claimCount" width="100" />
      <el-table-column label="最近领取时间" align="center" prop="lastClaimAt" width="170" />
    </el-table>

    <pagination v-show="total > 0" :total="total" :page.sync="queryParams.pageNum" :limit.sync="queryParams.pageSize" @pagination="getList" />
  </div>
</template>

<script>
import { listClaim } from '@/api/soysmyloot'

export default {
  name: 'ClaimList',
  data() {
    return {
      showSearch: true,
      loading: false,
      list: [],
      total: 0,
      queryParams: { pageNum: 1, pageSize: 10, playerName: '', rewardId: '' }
    }
  },
  created() { this.getList() },
  methods: {
    getList() {
      this.loading = true
      listClaim(this.queryParams).then(res => {
        this.list = res.rows || []
        this.total = res.total || 0
      }).finally(() => { this.loading = false })
    },
    handleQuery() { this.queryParams.pageNum = 1; this.getList() },
    resetQuery() { this.queryParams = { pageNum: 1, pageSize: 10, playerName: '', rewardId: '' }; this.getList() }
  }
}
</script>
