<template>
  <div class="app-container">
    <el-form :model="queryParams" :inline="true" v-show="showSearch">
      <el-form-item label="关键词" prop="keyword">
        <el-input v-model="queryParams.keyword" placeholder="怪物类型 / 名称" clearable size="small" style="width: 220px" @keyup.enter.native="handleQuery" />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="el-icon-search" size="mini" @click="handleQuery">搜索</el-button>
        <el-button icon="el-icon-refresh" size="mini" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button type="primary" plain icon="el-icon-plus" size="mini" @click="handleAdd">新增怪物</el-button>
      </el-col>
      <right-toolbar :showSearch.sync="showSearch" @queryTable="getList"></right-toolbar>
    </el-row>

    <el-table v-loading="loading" :data="list">
      <el-table-column label="类型" align="center" prop="type" min-width="160" show-overflow-tooltip />
      <el-table-column label="ID" align="center" prop="id" width="160" show-overflow-tooltip />
      <el-table-column label="显示名" align="center" prop="displayName" min-width="160" show-overflow-tooltip />
      <el-table-column label="MythicMob" align="center" width="120">
        <template slot-scope="scope">
          <el-tag v-if="scope.row.mythic" type="warning" size="mini">Mythic</el-tag>
          <el-tag v-else type="info" size="mini">原版</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="180">
        <template slot-scope="scope">
          <el-button size="mini" type="primary" icon="el-icon-edit" @click="openEdit(scope.row)">编辑</el-button>
          <el-button size="mini" type="danger" icon="el-icon-delete" @click="onDelete(scope.row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <pagination v-show="total > 0" :total="total" :page.sync="queryParams.pageNum" :limit.sync="queryParams.pageSize" @pagination="getList" />

    <el-dialog :title="editTitle" :visible.sync="editOpen" width="520px" append-to-body>
      <el-form ref="editForm" :model="form" :rules="rules" label-width="110px" size="small">
        <el-form-item label="怪物类型" prop="type">
          <el-input v-model="form.type" :disabled="!!form._isEdit" placeholder="如 ZOMBIE / SKELETON" />
        </el-form-item>
        <el-form-item label="配置 ID" prop="id">
          <el-input v-model="form.id" :disabled="!!form._isEdit" placeholder="唯一标识，如 zombie_tier1" />
        </el-form-item>
        <el-form-item label="显示名">
          <el-input v-model="form.displayName" placeholder="怪物生成时的自定义名" />
        </el-form-item>
        <el-form-item label="MythicMob">
          <el-switch v-model="form.mythic" />
        </el-form-item>
      </el-form>
      <div slot="footer">
        <el-button @click="editOpen = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submit">保存</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { listMonster, saveMonster, deleteMonster } from '@/api/soysmyloot'

const emptyForm = () => ({ type: '', id: '', displayName: '', mythic: false, _isEdit: false })

export default {
  name: 'MonsterList',
  data() {
    return {
      showSearch: true,
      loading: false,
      list: [],
      total: 0,
      queryParams: { pageNum: 1, pageSize: 10, keyword: '' },
      editOpen: false,
      editTitle: '新增怪物',
      saving: false,
      form: emptyForm(),
      rules: {
        type: [{ required: true, message: '怪物类型必填', trigger: 'blur' }],
        id: [{ required: true, message: '配置 ID 必填', trigger: 'blur' }]
      }
    }
  },
  created() { this.getList() },
  methods: {
    getList() {
      this.loading = true
      listMonster(this.queryParams).then(res => {
        this.list = res.rows || []
        this.total = res.total || 0
      }).finally(() => { this.loading = false })
    },
    handleQuery() { this.queryParams.pageNum = 1; this.getList() },
    resetQuery() { this.queryParams = { pageNum: 1, pageSize: 10, keyword: '' }; this.getList() },
    handleAdd() { this.form = emptyForm(); this.editTitle = '新增怪物'; this.editOpen = true },
    openEdit(row) {
      this.form = { ...row, _isEdit: true }
      this.editTitle = '编辑怪物 · ' + (row.displayName || row.id)
      this.editOpen = true
    },
    submit() {
      this.$refs.editForm.validate(valid => {
        if (!valid) return
        this.saving = true
        saveMonster(this.form).then(() => {
          this.$message.success('保存成功')
          this.editOpen = false
          this.getList()
        }).finally(() => { this.saving = false })
      })
    },
    onDelete(row) {
      this.$confirm('确认删除怪物配置 ' + row.id + '？', '提示', { type: 'warning' }).then(() => {
        deleteMonster(row.id).then(() => {
          this.$message.success('已删除')
          this.getList()
        })
      }).catch(() => {})
    }
  }
}
</script>
