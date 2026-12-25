<template>
  <!-- key 随 ready 变化：数据到达后重建布局，让 ConfigLayout 在卡片已渲染时重扫电梯导航/帮助面板 -->
  <config-layout :key="ready ? 'cfg-ready' : 'cfg-loading'" title="核心配置" file="config.yml" :help-map="helpMap" :dirty="dirty" :loading="loading"
    :saving="saving" @reload="reload" @save="save">

    <!-- 渲染守卫：异步数据到达前、以及 live 配置缺节时不渲染深链表单，避免整页白屏 -->
    <div v-if="ready">
      <el-card shadow="never" class="mb" id="sec-basic">
        <div slot="header">基础设置</div>
        <el-form label-width="190px" size="small">
          <el-form-item label="调试模式">
            <el-switch v-model="model.debug" />
            <div class="hint">开启后控制台输出详细追踪与存储读写日志。</div>
          </el-form-item>
          <el-form-item label="自动保存间隔（秒）">
            <el-input-number v-model="model['auto-save']" :min="0" />
            <div class="hint">0 = 关闭自动保存（仅在插件关闭 / 玩家退出时保存）。</div>
          </el-form-item>
          <el-form-item label="语言 Locale">
            <el-select v-model="model.locale" style="width:200px">
              <el-option label="zh_cn 简体中文" value="zh_cn" />
              <el-option label="en_us 英文" value="en_us" />
            </el-select>
            <div class="hint">语言文件位于 plugins/SOYSMyLoot/language/&lt;locale&gt;.yml。</div>
          </el-form-item>
        </el-form>
      </el-card>

      <el-card shadow="never" class="mb" id="sec-tracking">
        <div slot="header">伤害追踪</div>
        <el-form label-width="190px" size="small">
          <el-form-item label="追踪投射物伤害">
            <el-switch v-model="model.tracking.projectile" />
            <div class="hint">箭、雪球、火球等由玩家发射的投射物造成的伤害。</div>
          </el-form-item>
          <el-form-item label="追踪间接伤害">
            <el-switch v-model="model.tracking.indirect" />
            <div class="hint">火焰、掉落、窒息、药水等。来源判定较复杂，开启可能产生误判。</div>
          </el-form-item>
          <el-form-item label="进度归属模式">
            <el-select v-model="model.tracking.scope" style="width:200px">
              <el-option label="player 每名玩家独立累计" value="player" />
              <el-option label="team 队伍/公会共享伤害" value="team" />
            </el-select>
            <div class="hint">team 需安装 SOYSLinkTeam；不在队伍者回退个人累计。</div>
          </el-form-item>
          <el-form-item label="世界隔离">
            <el-switch v-model="model.tracking['world-isolation']" />
            <div class="hint">true = 各世界分别统计；false = 跨世界汇总为一份进度。</div>
          </el-form-item>
          <el-divider content-position="left">区域追踪限制（需 WorldGuard）</el-divider>
          <el-form-item label="限制模式">
            <el-select v-model="model.tracking.regions.mode" style="width:200px">
              <el-option label="all 不限制（默认）" value="all" />
              <el-option label="whitelist 仅追踪名单区域" value="whitelist" />
              <el-option label="blacklist 排除名单区域" value="blacklist" />
            </el-select>
          </el-form-item>
          <el-form-item label="区域 ID 列表">
            <el-tag v-for="(r, i) in model.tracking.regions.list" :key="i" closable size="mini"
              style="margin-right:6px" @close="model.tracking.regions.list.splice(i, 1)">{{ r }}</el-tag>
            <el-button size="mini" type="text" icon="el-icon-plus" @click="addRegion">添加区域</el-button>
            <div class="hint">大小写敏感，与 /rg list 显示一致。未安装 WorldGuard 时本项不生效。</div>
          </el-form-item>
        </el-form>
      </el-card>

      <el-card shadow="never" class="mb" id="sec-anticheat">
        <div slot="header">防作弊限流</div>
        <el-form label-width="190px" size="small">
          <el-form-item label="启用防作弊">
            <el-switch v-model="model['anti-cheat'].enabled" />
          </el-form-item>
          <el-form-item label="单次伤害计入上限">
            <el-input-number v-model="model['anti-cheat']['max-damage-per-hit']" :min="0" />
            <div class="hint">0 = 不限制。默认 500，覆盖绝大多数合法爆发伤害。</div>
          </el-form-item>
          <el-form-item label="每秒累计伤害上限">
            <el-input-number v-model="model['anti-cheat']['max-dps']" :min="0" />
            <div class="hint">按 归属+世界+怪物 的 1 秒滚动窗口累计，0 = 不限制。默认 3000。</div>
          </el-form-item>
        </el-form>
      </el-card>

      <el-card shadow="never" class="mb" id="sec-hud">
        <div slot="header">进度 HUD</div>
        <el-form label-width="190px" size="small">
          <el-form-item label="启用进度 HUD">
            <el-switch v-model="model.hud.enabled" />
          </el-form-item>
          <el-form-item label="展示方式">
            <el-select v-model="model.hud.mode" style="width:200px">
              <el-option label="actionbar 物品栏上方文本" value="actionbar" />
              <el-option label="bossbar 屏幕顶部血条" value="bossbar" />
            </el-select>
          </el-form-item>
          <el-form-item label="刷新间隔（tick）">
            <el-input-number v-model="model.hud['update-ticks']" :min="5" />
            <div class="hint">20 tick = 1 秒，最小 5。</div>
          </el-form-item>
        </el-form>
      </el-card>

      <el-card shadow="never" class="mb" id="sec-storage">
        <div slot="header">数据存储</div>
        <el-form label-width="190px" size="small">
          <div class="hint" style="margin-bottom:8px">
            三种后端可同时开启，优先级固定为 MYSQL &gt; SQLITE &gt; YAML；最高者为「主存储」承担读，其余镜像写入。
            <b>切换后端需重启服务器才生效。</b>
          </div>
          <el-divider content-position="left">YAML 后端</el-divider>
          <el-form-item label="启用 YAML">
            <el-switch v-model="model.storage.backends.yaml.enabled" />
          </el-form-item>
          <el-form-item label="数据文件路径">
            <el-input v-model="model.storage.backends.yaml.file" />
          </el-form-item>
          <el-form-item label="保存前生成 .bak">
            <el-switch v-model="model.storage.backends.yaml['backup-on-save']" />
          </el-form-item>

          <el-divider content-position="left">SQLite 后端（默认启用）</el-divider>
          <el-form-item label="启用 SQLite">
            <el-switch v-model="model.storage.backends.sqlite.enabled" />
          </el-form-item>
          <el-form-item label="数据库文件路径">
            <el-input v-model="model.storage.backends.sqlite.file" />
          </el-form-item>
          <el-form-item label="表名前缀">
            <el-input v-model="model.storage.backends.sqlite['table-prefix']" />
          </el-form-item>

          <el-divider content-position="left">MySQL 后端（启用后自动成为主存储）</el-divider>
          <el-form-item label="启用 MySQL">
            <el-switch v-model="model.storage.backends.mysql.enabled" />
          </el-form-item>
          <el-form-item label="JDBC URL">
            <el-input v-model="model.storage.backends.mysql.url" />
          </el-form-item>
          <el-form-item label="用户名">
            <el-input v-model="model.storage.backends.mysql.username" />
          </el-form-item>
          <el-form-item label="密码">
            <el-input v-model="model.storage.backends.mysql.password" show-password />
          </el-form-item>
          <el-form-item label="表名前缀">
            <el-input v-model="model.storage.backends.mysql['table-prefix']" />
          </el-form-item>
          <el-form-item label="连接保活探测（秒）">
            <el-input-number v-model="model.storage.backends.mysql['keepalive-interval']" :min="0" />
          </el-form-item>

          <el-divider content-position="left">辅助存储镜像写入</el-divider>
          <el-form-item label="启用镜像写入">
            <el-switch v-model="model.storage.mirror.enabled" />
          </el-form-item>
          <el-form-item label="镜像异步执行">
            <el-switch v-model="model.storage.mirror.async" />
          </el-form-item>
          <el-form-item label="启动时全量同步">
            <el-switch v-model="model.storage.mirror['sync-on-startup']" />
          </el-form-item>
        </el-form>
      </el-card>

      <el-card shadow="never" class="mb" id="sec-leaderboard">
        <div slot="header">排行榜</div>
        <el-form label-width="190px" size="small">
          <el-form-item label="名次数量上限">
            <el-input-number v-model="model.leaderboard.limit" :min="1" />
          </el-form-item>
          <el-form-item label="默认排序维度">
            <el-select v-model="model.leaderboard.order" style="width:200px">
              <el-option label="damage 按伤害" value="damage" />
              <el-option label="kills 按击杀" value="kills" />
            </el-select>
          </el-form-item>
          <el-form-item label="异步刷新间隔（秒）">
            <el-input-number v-model="model.leaderboard['refresh-seconds']" :min="0" />
            <div class="hint">0 = 关闭自动刷新（仅启动与 /myloot reload 时刷新一次）。</div>
          </el-form-item>
        </el-form>
      </el-card>

      <el-card shadow="never" class="mb" id="sec-season">
        <div slot="header">赛季自动重置</div>
        <el-form label-width="190px" size="small">
          <el-form-item label="启用自动重置">
            <el-switch v-model="model.season['auto-reset']" />
          </el-form-item>
          <el-form-item label="重置周期（小时）">
            <el-input-number v-model="model.season['period-hours']" :min="1" />
            <div class="hint">168 = 每周一清；744 = 每月。</div>
          </el-form-item>
          <el-form-item label="保留领取记录">
            <el-switch v-model="model.season['keep-claims']" />
            <div class="hint">true = 仅清进度；false = 全清（含领取记录）。</div>
          </el-form-item>
        </el-form>
      </el-card>

      <el-card shadow="never" class="mb" id="sec-erp">
        <div slot="header">ERP 后台</div>
        <el-form label-width="190px" size="small">
          <el-form-item label="网关对外 base-url">
            <el-input v-model="model.erp['base-url']" placeholder="http://your-server:8080" />
            <div class="hint">/monthly 指令为玩家签发一次性 token 后拼出可访问的月卡页面 URL。留空则只返回 token 与路径。</div>
          </el-form-item>
        </el-form>
      </el-card>
    </div>
    <el-empty v-else description="配置加载中…" />

  </config-layout>
</template>

<script>
import configPage from '@/views/soyshttpovermcerp/mixins/configPage'
import ConfigLayout from '@/views/soyshttpovermcerp/components/ConfigLayout.vue'

export default {
  name: 'MyLootConfigEdit',
  mixins: [configPage],
  components: { ConfigLayout },
  data() {
    return {
      fileId: 'config',
      ready: false,
      helpMap: {
        '调试模式': '开启后会在控制台输出详细追踪与存储读写日志。排查伤害不计入进度、存储异常时建议临时开启。',
        '自动保存间隔（秒）': '脏数据经存储层异步队列落盘的周期。0 = 关闭自动保存，仅在插件关闭 / 玩家退出时保存。启动期创建的定时任务不会因热重载重建，改动后需重启服务器。',
        '语言 Locale': '消息语言文件的选择。zh_cn 简体中文（默认）/ en_us 英文。语言文件位于 plugins/SOYSMyLoot/language/<locale>.yml，首次启动自动从 jar 复制，可直接编辑磁盘文件自定义。',
        '追踪投射物伤害': '是否追踪由玩家发射的投射物（箭、雪球、火球等）造成的伤害。默认 true。',
        '追踪间接伤害': '是否追踪由玩家间接造成的伤害（火焰、掉落、窒息、药水持续伤害等）。来源判定较复杂，开启后可能产生误判，默认 false。',
        '进度归属模式': 'player = 每名玩家独立累计（默认）；team = 队伍/公会共享伤害，需安装 SOYSLinkTeam 软依赖，同一队伍成员对怪物的伤害累加到同一份队伍数据，不在队伍者回退个人累计。',
        '世界隔离': 'true = 按世界分别统计进度（主世界/下界/末地各算各的）；false = 跨世界汇总为一份进度。',
        '限制模式': 'all = 不限制全地图追踪（默认）；whitelist = 仅追踪名单中的 WorldGuard 区域；blacklist = 名单中的区域不追踪。需安装 WorldGuard，未安装且配了非 all 时启动会警告且限制不生效。',
        '区域 ID 列表': 'WorldGuard 区域 ID 列表，大小写敏感，与 /rg list 显示一致。空列表配合 all 模式表示不限制。',
        '启用防作弊': '是否启用「单次伤害上限 + 每秒累计伤害窗口上限」双重限流。超出的伤害不计入进度（不封禁、不踢出），仅 debug 模式输出告警日志。',
        '单次伤害计入上限': '单次伤害计入上限，默认 500，覆盖绝大多数合法爆发伤害。设为 0 表示不限制该项。',
        '每秒累计伤害上限': '同一归属（玩家/队伍）+ 世界 + 怪物 的每秒累计伤害计入上限，默认 3000。设为 0 表示不限制该项。',
        '启用进度 HUD': '定时向在线玩家展示当前（或进度最高的）追踪怪物的伤害/击杀进度。展示对象为最近一次造成伤害/击杀的怪物，无交互记录时取进度最高的怪物。',
        '展示方式': 'actionbar = 物品栏上方文本；bossbar = 屏幕顶部 Boss 血条。',
        '刷新间隔（tick）': 'HUD 刷新间隔，20 tick = 1 秒，最小 5。',
        '启用 YAML': 'YAML 后端（零依赖，可作为辅助镜像或小型服主存储）。数据写到 data/players.yml。',
        '数据文件路径': 'YAML 数据文件路径，相对于 plugins/SOYSMyLoot/。',
        '保存前生成 .bak': '是否在每次写入前生成 .bak 备份。',
        '启用 SQLite': 'SQLite 后端（默认启用，单文件数据库）。',
        '数据库文件路径': 'SQLite 数据库文件路径，相对于 plugins/SOYSMyLoot/。',
        '表名前缀': '表名前缀，避免与其他插件冲突，默认 mc_sml_。',
        '启用 MySQL': 'MySQL 后端，启用后自动成为主存储（优先级最高）。',
        'JDBC URL': '完整 JDBC 连接串，驱动会通过 url 自动识别连接参数。需包含编码与时区参数。',
        '用户名': 'MySQL 数据库用户名。',
        '密码': 'MySQL 数据库密码。',
        '连接保活探测（秒）': '连接保活探测间隔，防止长时间空闲被服务端断开。0 = 关闭。',
        '启用镜像写入': '是否把写操作镜像到所有辅助存储（主存储之外的已启用后端）。',
        '镜像异步执行': '镜像写入是否异步执行（推荐 true，避免阻塞主线程）。',
        '启动时全量同步': '插件启动时，是否用主存储的数据全量覆盖辅助存储。',
        '名次数量上限': '排行榜展示/统计的名次数量上限。',
        '默认排序维度': 'damage 按累计伤害排序；kills 按击杀数排序。',
        '异步刷新间隔（秒）': '排行榜需扫描全表聚合，故定时异步刷新并缓存。0 = 关闭自动刷新（仅插件启动与 /myloot reload 时刷新一次）。',
        '启用自动重置': '周期性清空进度，实现赛季制轮换。',
        '重置周期（小时）': '重置周期，168 = 每周一清；744 = 每月。',
        '保留领取记录': 'true = 仅清进度，保留奖励领取记录（奖励不随赛季重置而重复领取）；false = 全清含领取。',
        '网关对外 base-url': '/monthly 指令为玩家签发一次性 token 后，需要拼出可访问的月卡页面 URL。base-url 填写网关对外地址（含协议、主机、端口），例如 http://your-server:8080；留空则指令仅返回 token 与路径，由玩家自行拼接。'
      }
    }
  },
  watch: {
    // 数据到达后补齐模板深链访问到的「对象链 / 数组容器」，再放行渲染。
    // 只补容器、不臆造标量值（Bukkit 不会把新键合并进已有配置文件，缺节是常态）。
    // 同时必须同步校准 original，否则页面一加载就会误报「未保存」。
    model(d) {
      if (d && typeof d === 'object') {
        this.ensureSkeleton(d)
        this.original = JSON.stringify(d)
        this.ready = true
      }
    }
  },
  methods: {
    ensureSkeleton(d) {
      const ensureObj = (p, k) => {
        if (!p[k] || typeof p[k] !== 'object' || Array.isArray(p[k])) this.$set(p, k, {})
        return p[k]
      }
      const ensureArr = (p, k) => {
        if (!Array.isArray(p[k])) this.$set(p, k, [])
        return p[k]
      }
      const tracking = ensureObj(d, 'tracking')
      const regions = ensureObj(tracking, 'regions')
      ensureArr(regions, 'list')
      ensureObj(d, 'anti-cheat')
      ensureObj(d, 'hud')
      const storage = ensureObj(d, 'storage')
      const backends = ensureObj(storage, 'backends')
      ensureObj(backends, 'yaml')
      ensureObj(backends, 'sqlite')
      ensureObj(backends, 'mysql')
      ensureObj(storage, 'mirror')
      ensureObj(d, 'leaderboard')
      ensureObj(d, 'season')
      ensureObj(d, 'erp')
    },
    addRegion() {
      this.$prompt('WorldGuard 区域 ID', '添加区域', { inputValue: '' }).then(({ value }) => {
        if (value && value.trim()) {
          this.model.tracking.regions.list.push(value.trim())
        }
      }).catch(() => {})
    }
  }
}
</script>

<style scoped>
.mb { margin-bottom: 14px; }
.hint { font-size: 12px; color: #a8abb2; line-height: 1.5; }
</style>
