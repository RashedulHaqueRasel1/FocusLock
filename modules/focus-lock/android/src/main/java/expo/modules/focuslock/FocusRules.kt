package expo.modules.focuslock

object FocusRules {
  /** Browsers whose address bar can be read. Every other browser is blocked during a session. */
  val READABLE_BROWSERS = setOf(
    "com.android.chrome",
    "com.chrome.beta",
    "com.brave.browser",
    "com.microsoft.emmx"
  )

  /** Apps that can switch off, force stop or uninstall Focus Lock. */
  val PROTECTED_PACKAGES = setOf(
    "com.android.settings",
    "com.miui.securitycenter",
    "com.miui.powerkeeper",
    "com.xiaomi.misettings",
    "com.miui.packageinstaller",
    "com.miui.global.packageinstaller",
    "com.android.packageinstaller",
    "com.google.android.packageinstaller",
    "com.android.permissioncontroller",
    "com.google.android.permissioncontroller",
    // Samsung
    "com.samsung.android.lool",
    "com.samsung.android.sm_cn",
    "com.samsung.android.packageinstaller",
    "com.samsung.accessibility",
    "com.samsung.android.permissioncontroller",
    // Oppo, Realme and OnePlus
    "com.coloros.safecenter",
    "com.coloros.oppoguardelf",
    "com.oppo.safe",
    "com.oplus.safecenter",
    "com.oplus.battery",
    "com.oneplus.security",
    // Vivo and iQOO
    "com.vivo.permissionmanager",
    "com.iqoo.secure",
    "com.iqoo.powersaving",
    // Huawei and Honor
    "com.huawei.systemmanager",
    "com.hihonor.systemmanager",
    // Asus, Infinix, Tecno and itel
    "com.asus.mobilemanager",
    "com.transsion.phonemanager"
  )

  fun urlBarId(browserPackage: String) = "$browserPackage:id/url_bar"

  fun isBlockedUrl(addressBarText: String, domains: Set<String>): Boolean {
    val text = addressBarText.trim().lowercase()
    // Text with spaces is a search query, not an address.
    if (text.isEmpty() || text.contains(' ')) return false

    val host = text
      .substringAfter("://")
      .substringBefore('/')
      .substringBefore('?')
      .substringBefore('#')
      .substringBefore(':')
      .removeSuffix(".")

    return domains.any { host == it || host.endsWith(".$it") }
  }
}
