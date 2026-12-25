/**
 * SOYS 平台契约消费封装（@soys 契约 v7 · 严格消费，无本地兜底）
 *
 * 契约文件 public/__SOYS_CONTEXT__.js 由 SOYS ContractInjector 按 owner 插件注入后下发，
 * 子应用只是接收方：这里【只读取】window.SOYS_CONTEXT 的既有字段，
 * 不新增任何全局命名、不改写契约文件。
 *
 * 契约原语（SoysContextContractVO，SOYS v1.5.0）：
 *   scheme / host / port / apiPrefix / pluginsPrefix / apiFullPrefix / pageFullPrefix
 *   / webResourcePrefix / pageBase / spaFallback / fpEnabled / fpStrict
 *   / erpModuleId / erpModuleRoot（1.5.0 新增，ERP 模块声明）
 *
 * v7（本版）：
 *  - 删除 ERP_IDENTIFIER_FALLBACK：erpModuleId / erpModuleRoot 改为【必须由契约下发】，
 *    缺失即视为契约与核心版本不匹配，直接抛错，不再静默回退本地常量。
 *    理由：identifier 与 owner 插件名不同值时，任何本地常量都会与后端漂移，
 *    且漂移只在前端体现，排查成本高于一次显式报错。
 *  - 因此 erpModuleId / erpModuleRoot 进入 REQUIRED_FIELDS（共 12 项必填）。
 *  - 唯一的例外是 vue-cli serve 开发模式：无托管层注入契约，由下方 devContext
 *    自建（该分支只在 process.env.NODE_ENV === 'development' 时存在）。
 *
 * v6 起沿用：
 *  - ERP 模块标识与路由根来自契约（McerpExpansion#contractFields() → ContractInjector）；
 *  - apiBaseURL 直接取 apiFullPrefix；
 *  - pageBase 取契约 pageBase，history / hash 由契约 spaFallback 决定，不再写死 history。
 */
const injected = typeof window !== 'undefined' ? window.SOYS_CONTEXT : null

/**
 * 开发模式兜底：vue-cli serve 时没有托管层注入契约，按 .env.development 的代理前缀自建。
 * 这里的 erpModuleId / erpModuleRoot 是【开发专用字面量】，与后端
 * spring/erp/SOYSMyLootErpExpansion#getIdentifier() 保持一致，仅用于本地起服务；
 * 生产构建不会命中本分支（NODE_ENV !== 'development'）。
 */
const devContext = process.env.NODE_ENV === 'development' ? {
  scheme: 'http',
  host: '127.0.0.1',
  port: 8080,
  apiPrefix: process.env.VUE_APP_BASE_API || '/dev-api',
  pluginsPrefix: '/plugins/SOYSMyLoot',
  apiFullPrefix: (process.env.VUE_APP_BASE_API || '/dev-api') + '/plugins/SOYSMyLoot',
  pageFullPrefix: '/web/plugins/SOYSMyLoot',
  webResourcePrefix: '/web/plugins/SOYSMyLoot/page',
  pageBase: '/',
  spaFallback: false,
  erpModuleId: 'SOYSMyLoot-ERP',
  erpModuleRoot: '/soysmylooterp'
} : null

const ctx = injected || devContext

if (!ctx) {
  throw new Error('[SOYS] 契约未注入：必须由托管层注入 __SOYS_CONTEXT__.js 后再加载本应用')
}

// 生产（契约注入）时，字段缺一即视为契约版本不匹配 / 注入异常（不做静默兜底）
const REQUIRED_FIELDS = [
  'scheme', 'host', 'port', 'apiPrefix', 'pluginsPrefix', 'apiFullPrefix',
  'pageFullPrefix', 'pageBase', 'webResourcePrefix', 'spaFallback',
  'erpModuleId', 'erpModuleRoot'
]
if (injected) {
  const missing = REQUIRED_FIELDS.filter(k => ctx[k] === undefined || ctx[k] === null || ctx[k] === '')
  if (missing.length) {
    throw new Error('[SOYS] 契约字段缺失：' + missing.join(', ') +
      '（erpModuleId / erpModuleRoot 需核心 ≥ 1.5.0 且本插件 ERP 模块已登记）')
  }
}

// owner 插件标识 = pluginsPrefix 末段（/plugins/SOYSMyLoot → SOYSMyLoot）
const segments = ctx.pluginsPrefix.split('/').filter(Boolean)
const ownerPlugin = segments[segments.length - 1]

// ERP 模块标识：只取契约，无本地兜底（v7）
const erpIdentifier = ctx.erpModuleId

// NameSafe.path：仅保留字母 / 数字 / 下划线并转小写
// （对齐 MCERP NameSafe.path() 与 MenuRouteServiceImpl 的模块路由 path 规则）
// 仅作一致性校验与调试出口，不再用于派生 moduleRoot。
const moduleKey = erpIdentifier.replace(/[^A-Za-z0-9_]/g, '').toLowerCase()
if (!moduleKey) {
  throw new Error('[SOYS] ERP identifier 无法派生模块路由名：' + erpIdentifier)
}

// 模块路由根：只取契约，与后端 MenuRouteServiceImpl 合成的模块 path 同源（v7）
const moduleRoot = ctx.erpModuleRoot

const apiBaseURL = ctx.apiFullPrefix
const pagePrefix = ctx.pageFullPrefix

const soysContext = {
  version: 7,
  server: ctx,                    // 服务器环境原语（只读）
  injected: !!injected,
  apiPrefix: ctx.apiPrefix,
  pluginsPrefix: ctx.pluginsPrefix,
  pagePrefix,                     // 契约 pageFullPrefix
  pageBase: ctx.pageBase,         // vue-router base（附属插件 = pageFullPrefix + "/"）
  apiBaseURL,                     // axios baseURL / 上传 action / 头像回显统一使用
  ownerPlugin,                    // owner 插件名（契约 pluginsPrefix 末段）
  erpIdentifier,                  // ERP 模块标识（契约 erpModuleId）
  moduleKey,                      // NameSafe 派生结果，仅调试/校验用
  moduleRoot,                     // 模块路由根（契约 erpModuleRoot）
  loginUrl: '/login.html',
  capabilities: {
    spaFallback: !!ctx.spaFallback  // true → history；false → hash
  },

  /** 识别服务器提供的完整后端地址（基于注入原语运行时组装） */
  resolveServer() {
    const origin = ctx.scheme + '://' + ctx.host + (ctx.port && ctx.port !== 80 ? ':' + ctx.port : '')
    return {
      origin,
      scheme: ctx.scheme,
      host: ctx.host,
      port: ctx.port,
      backendBase: origin + apiBaseURL,
      loginUrl: origin + soysContext.loginUrl
    }
  }
}

// 暴露到全局便于浏览器控制台核对注入结果：window.SOYS_CONTEXT_API（既有调试通道，不新增命名）
if (typeof window !== 'undefined') {
  window.SOYS_CONTEXT_API = soysContext
}

export default soysContext
