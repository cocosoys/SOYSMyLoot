<template>
  <el-dialog :title="title" :visible.sync="visible" width="520px" append-to-body @closed="onClosed">
    <el-form :model="form" label-width="90px" size="small">
      <el-form-item label="物品 Material">
        <el-input v-model="form.material" placeholder="如 DIAMOND_SWORD / STONE" clearable>
          <el-button slot="append" icon="el-icon-refresh" @click="form.material = ''" v-if="form.material">清空</el-button>
        </el-input>
      </el-form-item>
      <el-form-item label="数量">
        <el-input-number v-model="form.amount" :min="1" :max="64" controls-position="right" />
      </el-form-item>
      <el-form-item label="显示名称">
        <el-input v-model="form.name" placeholder="留空 = 使用物品默认名；支持颜色码 §" clearable />
      </el-form-item>
      <el-form-item label="Lore 描述">
        <el-input
          v-model="loreText"
          type="textarea"
          :rows="5"
          placeholder="每行一条 lore；支持颜色码 §"
        />
      </el-form-item>
    </el-form>
    <div slot="footer">
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" @click="onOk">确定</el-button>
    </div>
  </el-dialog>
</template>

<script>
export default {
  name: 'ItemEditor',
  props: {
    value: { type: Object, default: () => ({}) }
  },
  data() {
    return {
      visible: false,
      title: '编辑物品',
      form: { slot: 0, material: '', amount: 1, name: '', lore: [] },
      loreText: ''
    }
  },
  methods: {
    open(item, slot) {
      this.form = {
        slot,
        material: (item && item.material) || '',
        amount: (item && item.amount) || 1,
        name: (item && item.name) || '',
        lore: (item && item.lore) ? [...item.lore] : []
      }
      this.loreText = this.form.lore.join('\n')
      this.title = '编辑物品 #' + (slot + 1)
      this.visible = true
    },
    onOk() {
      this.form.lore = this.loreText.split('\n').map(s => s.trim()).filter(s => s.length > 0)
      if (!this.form.material) {
        this.$emit('input', null) // 清空槽位
      } else {
        this.$emit('input', { ...this.form })
      }
      this.visible = false
    },
    onClosed() {
      this.form = { slot: 0, material: '', amount: 1, name: '', lore: [] }
      this.loreText = ''
    }
  }
}
</script>
