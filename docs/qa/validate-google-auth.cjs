const fs = require('fs')
const path = require('path')
const assert = require('assert')
const crypto = require('crypto')
const { execFileSync } = require('child_process')

const docsDir = path.resolve(__dirname, '..')
const projectRoot = path.resolve(docsDir, '..')
const pluginDir = path.join(projectRoot, 'src', 'uni_modules', 'soulmdo-google-auth')

let passed = 0
function check(condition, message) {
  assert.ok(condition, message)
  passed += 1
  console.log('PASS  ' + message)
}

function read(file) {
  return fs.readFileSync(file, 'utf8')
}

function json(file) {
  return JSON.parse(read(file).replace(/^\uFEFF/, ''))
}

const pkg = json(path.join(pluginDir, 'package.json'))
check(pkg.id === 'soulmdo-google-auth', 'plugin id follows the project contract')
check(/Android Google 授权登录 UTS 插件/.test(pkg.displayName), 'market title contains the primary Chinese search phrase')
check(Array.isArray(pkg.keywords) && pkg.keywords.length === 5, 'market keywords stay within the five-tag limit')
check(pkg.displayName.length <= 40, 'market display name is at most 40 characters (publish form limit)')
check(pkg.description.length <= 100, 'market summary is at most 100 characters (publish form limit)')
check(pkg.keywords.every(keyword => keyword.length <= 20 && !/\s/.test(keyword)), 'each tag is at most 20 chars and contains no whitespace, so the form sees exactly five tags')
check(pkg.keywords.includes('Google登录') && pkg.keywords.includes('谷歌登录'), 'primary Chinese Google login terms are present')
check(pkg.dcloudext && pkg.dcloudext.type === 'uts', 'market type is UTS API plugin')
check(pkg.license === 'MIT', 'plugin is released under the repository MIT license')
check(pkg.dcloudext.declaration.ads === '无', 'advertising declaration is honest')
check(/Google Play/.test(pkg.dcloudext.declaration.data) && /不向作者服务器/.test(pkg.dcloudext.declaration.data), 'privacy declaration describes Google processing and no author-server upload')
check(pkg.engines && pkg.engines.HBuilderX === '^5.39.0', 'HBuilderX engine version is pinned to the verified baseline')
check(pkg.engines['uni-app'] === '^5.39.0', 'uni-app minimum compatible version matches the verified baseline')
const platforms = pkg.uni_modules.platforms
check(platforms.client['uni-app'].app.android.minVersion === '6.0', 'Android minimum version is 6.0')
check(platforms.client['uni-app'].app.ios === 'x', 'iOS is explicitly not claimed')
check(platforms.client['uni-app'].web.chrome === 'x', 'H5 is explicitly not claimed')
check(platforms.client['uni-app-x'].app.android === 'x', 'uni-app x is explicitly not claimed')
check(platforms.client['uni-app'].vue.vue3 === '√' && platforms.client['uni-app'].vue.vue2 === 'x', 'Vue support matches the delivered host')

const androidConfig = json(path.join(pluginDir, 'utssdk', 'app-android', 'config.json'))
check(androidConfig.minSdkVersion === 23, 'Android native config requires API 23')
const dependencies = androidConfig.dependencies || []
for (const dependency of [
  'androidx.credentials:credentials:1.3.0',
  'androidx.credentials:credentials-play-services-auth:1.3.0',
  'com.google.android.libraries.identity.googleid:googleid:1.1.1'
]) {
  check(dependencies.includes(dependency), 'official dependency present: ' + dependency)
}

const interfaceSource = read(path.join(pluginDir, 'utssdk', 'interface.uts'))
for (const token of ['serverClientId: string', 'idToken: string', 'errCode: number', 'errMsg: string', 'success?:', 'fail?:', 'complete?:']) {
  check(interfaceSource.includes(token), 'interface contract contains ' + token)
}
const types = ['SignInWithGoogleSuccess', 'SignInWithGoogleFail', 'SignInWithGoogleOptions']
for (const name of types) {
  check(interfaceSource.includes('export type ' + name), 'exported public type: ' + name)
}

const androidSource = read(path.join(pluginDir, 'utssdk', 'app-android', 'index.uts'))
for (const token of [
  'export function signInWithGoogle(options: SignInWithGoogleOptions): void',
  'new GetGoogleIdOption.Builder()',
  '.setServerClientId(serverClientId)',
  '.setFilterByAuthorizedAccounts(false)',
  '.setAutoSelectEnabled(false)',
  'new GetCredentialRequest.Builder()',
  'addCredentialOption(googleIdOption)',
  'CredentialManager.create(currentActivity)',
  'getCredentialAsync(',
  'GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL',
  'GoogleIdTokenCredential.createFrom(credential.data)',
  'googleCredential.idToken',
  'GetCredentialCancellationException',
  'NoCredentialException',
  'GetCredentialProviderConfigurationException',
  'isGooglePlayServicesAvailable',
  'notifyFailure(this.options, 1008)',
  'notifyFailure(this.options, 1007)',
  'notifyFailure(options, 1005)',
  'notifyFailure(options, 1006)',
  'notifyFailure(this.options, 1010)',
  'let inProgress: boolean = false'
]) {
  check(androidSource.includes(token), 'Android implementation includes ' + token)
}
check(!/\.setNonce\s*\(/.test(androidSource), 'v1.0.0 intentionally does not set nonce')
check(!/client[_-]?secret/i.test(androidSource + interfaceSource), 'runtime source contains no client secret usage')
check(!/console\.(log|info|warn|error|debug)/.test(androidSource), 'Android plugin has no token/log statements')
check(!/setStorage|getStorage|SharedPreferences|DataStore/.test(androidSource), 'Android plugin does not persist credentials')
check(!/getCredential\s*\(/.test(androidSource.replace(/getCredentialAsync\s*\(/g, '')), 'no non-existent Kotlin suspend method is called')

const fallback = read(path.join(pluginDir, 'utssdk', 'index.uts'))
check(fallback.includes('errCode: 1002') && fallback.includes('options.fail?.') && fallback.includes('options.complete?.('), 'non-Android fallback reports unsupported honestly and completes')

const pluginText = [
  read(path.join(pluginDir, 'readme.md')),
  read(path.join(pluginDir, 'changelog.md')),
  read(path.join(docsDir, 'marketplace', 'license-terms.md')),
  read(path.join(pluginDir, 'package.json'))
].join('\n')
check(!fs.existsSync(path.join(pluginDir, 'license.md')), 'paid plugin root omits license.md as required by the publish form')
check(!fs.existsSync(path.join(pluginDir, 'license.md')) && read(path.join(pluginDir, 'readme.md')).split('license.md').length === 1, 'plugin package contains no license.md file or dangling reference')
check(!pluginText.includes('509117265154-th8ag6lt70mt2ijdu6cks1fjtunj1poh'), 'sellable plugin package contains no soulmdo-specific OAuth ID')
check(pluginText.includes('12.00') && pluginText.includes('49.99'), 'documentation states both prices')
check(pluginText.includes('不支持 iOS') || pluginText.includes('只做 Android'), 'documentation clearly states Android-only scope')
check(pluginText.includes('不需要 Firebase'), 'documentation explains no Firebase requirement')
check(/Google Play 服务/.test(pluginText) && /错误码/.test(pluginText) && /后端验签/.test(pluginText), 'listing content covers GMS, error codes and backend verification')
const readme = read(path.join(pluginDir, 'readme.md'))
check(readme.split(/\r?\n/, 1)[0] === '# ' + pkg.displayName, 'README heading matches the publish-form display name')
const h2Count = (readme.match(/^## /gm) || []).length
check(h2Count >= 10, 'README has enough structured headings for buyers and long-tail search')

const configJs = read(path.join(projectRoot, 'src', 'api', 'config.js'))
check(configJs.includes('509117265154-th8ag6lt70mt2ijdu6cks1fjtunj1poh.apps.googleusercontent.com'), 'main app keeps the requested public Web Client ID in config only')
const helper = read(path.join(projectRoot, 'src', 'utils', 'googleAuth.js'))
check(helper.indexOf('// #ifdef APP-PLUS') < helper.indexOf("import { signInWithGoogle } from '@/uni_modules/soulmdo-google-auth'"), 'native plugin import is guarded by APP-PLUS')
check(/app-android|signInWithGoogle/.test(helper) && helper.includes('GOOGLE_WEB_CLIENT_ID'), 'wrapper passes serverClientId to plugin')
check(helper.includes('error && error.errCode') && helper.includes('1005') && helper.includes('1008'), 'UI wrapper maps stable error codes')
check(!/console\.(log|info|warn|error|debug)/.test(helper), 'wrapper never logs tokens')

for (const pageName of ['login.vue', 'register.vue']) {
  const page = read(path.join(projectRoot, 'src', 'pages', pageName === 'login.vue' ? 'login' : 'register', pageName))
  check(page.includes('<!-- #ifdef APP-PLUS -->') && page.includes('googleAvailable'), pageName + ': Google button guarded for App and Android runtime')
  check(page.includes("$t('使用 Google 继续')"), pageName + ': has Continue with Google CTA')
  check(page.includes('await signInWithGoogleApp()'), pageName + ': waits for plugin idToken')
  check(page.includes('api.auth.googleLogin({ idToken })'), pageName + ': calls existing backend auth endpoint')
  check(page.includes('e?.errCode === GOOGLE_AUTH_CANCELLED'), pageName + ': cancellation is silent')
  check(!/console\.(log|info|warn|error|debug)/.test(page), pageName + ': no token logging added')
}

const localeKeys = [
  '或', '使用 Google 继续', '正在打开 Google…', '设备缺少 Google Play 服务',
  '请更新 Google Play 服务后重试', '未找到可用的 Google 账号，请先在系统设置中添加 Google 账号',
  '已取消 Google 登录', 'Google 返回的登录凭据无效，请重试', 'Google 登录没有成功，请稍后再试'
]
for (const locale of ['en.json', 'zh-Hant.json']) {
  const messages = json(path.join(projectRoot, 'src', 'locale', locale))
  for (const key of localeKeys) check(typeof messages[key] === 'string' && messages[key].length > 0, `${locale}: translated key ${key}`)
}

const appBuild = path.join(projectRoot, 'dist', 'build', 'app')
const generatedKotlin = path.join(appBuild, 'uni_modules', 'soulmdo-google-auth', 'utssdk', 'app-android', 'src', 'index.kt')
check(fs.existsSync(generatedKotlin), 'App build emitted Android Kotlin')
if (fs.existsSync(generatedKotlin)) {
  const kotlin = read(generatedKotlin)
  check(kotlin.includes('getCredentialAsync(currentActivity, request, null, ContextCompat.getMainExecutor(currentActivity), callback)'), 'generated Kotlin calls real async Credential Manager API')
  check(kotlin.includes('result.credential') && kotlin.includes('googleCredential.idToken'), 'generated Kotlin uses Kotlin property syntax for Kotlin-defined getters')
  check(!kotlin.includes('TODO') && !kotlin.includes('getCredential()') && !kotlin.includes('getIdToken()'), 'generated Kotlin has no placeholder or invalid getter call')
}
const appService = path.join(appBuild, 'app-service.js')
check(fs.existsSync(appService) && read(appService).includes('signInWithGoogleByJs'), 'App JS bundle exposes the Android UTS bridge')
check(fs.existsSync(path.join(appBuild, 'app.css')) && read(path.join(appBuild, 'app.css')).includes('.google-btn'), 'App build includes Continue with Google styles')

const h5Build = path.join(projectRoot, 'dist', 'build', 'h5')
function walk(dir) {
  if (!fs.existsSync(dir)) return []
  const out = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walk(full))
    else out.push(full)
  }
  return out
}
const h5Files = walk(h5Build)
check(h5Files.length > 0, 'H5 build output exists')
const h5Leak = h5Files.filter(file => /\.(js|html)$/.test(file)).filter(file => /signInWithGoogleByJs|soulmdo-google-auth|utssdk/.test(read(file)))
check(h5Leak.length === 0, 'H5 bundle does not pull in Android native bridge')

const listing = read(path.join(docsDir, 'marketplace', 'listing.md'))
check(listing.includes('12.00') && listing.includes('49.99') && listing.includes('Credential Manager'), 'market listing copy includes price and technical keywords')
check(listing.includes(pkg.displayName) && listing.includes(pkg.description) && listing.includes(pkg.keywords.join(' ')), 'market listing copy has the exact valid values to paste into the publish form')
check(listing.includes('尚未在 DCloud 插件市场提交发布'), 'listing explicitly records that no real marketplace submission occurred')

const uploadZip = path.join(projectRoot, 'release', 'soulmdo-google-auth.zip')
check(fs.existsSync(uploadZip), 'upload-ready plugin zip exists at the required plugin-id filename')
const zipEntries = execFileSync('tar.exe', ['-tf', uploadZip], { encoding: 'utf8' }).trim().split(/\r?\n/).map(entry => entry.replace(/\\/g, '/'))
check(zipEntries.includes('package.json') && zipEntries.includes('readme.md') && zipEntries.includes('changelog.md'), 'plugin zip root directly contains package.json, readme.md and changelog.md')
check(zipEntries.some(entry => entry.startsWith('utssdk/')), 'plugin zip root directly contains utssdk/ as HBuilderX publish validation requires')
check(zipEntries.includes('index.uts'), 'plugin zip root includes the index.uts upload-validation entry marker')
check(!zipEntries.some(entry => entry.startsWith('soulmdo-google-auth/')), 'plugin zip has no extra top-level folder that would hide utssdk from the publisher')
check(!zipEntries.some(entry => /(^|\/)license\.md$/i.test(entry)), 'paid plugin zip contains no license.md')
check(!zipEntries.some(entry => /^(node_modules|dist|docs)\//.test(entry)), 'plugin zip contains no node_modules, dist or docs')
const zipHash = crypto.createHash('sha256').update(fs.readFileSync(uploadZip)).digest('hex')
check(read(path.join(docsDir, 'qa', 'release-sha256.txt')).startsWith(zipHash + '  release/soulmdo-google-auth.zip'), 'recorded SHA-256 matches the upload-ready zip')

console.log(`\nALL ${passed} CHECKS PASSED`)
