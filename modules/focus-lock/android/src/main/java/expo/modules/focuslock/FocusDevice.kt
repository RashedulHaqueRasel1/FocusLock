package expo.modules.focuslock

import android.app.ActivityManager
import android.app.AppOpsManager
import android.content.ComponentName
import android.content.Context
import android.os.Build
import android.os.PowerManager
import android.os.Process

/** Phone settings that decide whether Android lets the lock keep running. */
object FocusDevice {
  /** Xiaomi's own app-op number for the Autostart switch. */
  private const val MIUI_AUTOSTART_OP = 10008

  /**
   * Brand specific "autostart" screens. Brands that are not listed (Samsung, Google,
   * Motorola, Nokia and others) have no such switch. Several candidates are listed
   * because the screen moved between system versions.
   */
  private val AUTOSTART_SCREENS: Map<String, List<Pair<String, String>>> = run {
    val xiaomi = listOf(
      "com.miui.securitycenter" to "com.miui.permcenter.autostart.AutoStartManagementActivity"
    )
    val oppo = listOf(
      "com.coloros.safecenter" to "com.coloros.safecenter.permission.startup.StartupAppListActivity",
      "com.coloros.safecenter" to "com.coloros.safecenter.startupapp.StartupAppListActivity",
      "com.oppo.safe" to "com.oppo.safe.permission.startup.StartupAppListActivity"
    )
    val vivo = listOf(
      "com.vivo.permissionmanager" to "com.vivo.permissionmanager.activity.BgStartUpManagerActivity",
      "com.iqoo.secure" to "com.iqoo.secure.ui.phoneoptimize.BgStartUpManager"
    )
    val huawei = listOf(
      "com.huawei.systemmanager" to "com.huawei.systemmanager.startupmgr.ui.StartupNormalAppListActivity",
      "com.huawei.systemmanager" to "com.huawei.systemmanager.optimize.process.ProtectActivity"
    )
    val honor = listOf(
      "com.hihonor.systemmanager" to "com.hihonor.systemmanager.startupmgr.ui.StartupNormalAppListActivity"
    ) + huawei
    val transsion = listOf(
      "com.transsion.phonemanager" to "com.itel.autobootmanager.activity.AutoBootMgrActivity"
    )

    mapOf(
      "xiaomi" to xiaomi,
      "redmi" to xiaomi,
      "poco" to xiaomi,
      "oppo" to oppo,
      "realme" to oppo,
      "oneplus" to listOf(
        "com.oneplus.security" to "com.oneplus.security.chainlaunch.view.ChainLaunchAppListActivity"
      ) + oppo,
      "vivo" to vivo,
      "iqoo" to vivo,
      "huawei" to huawei,
      "honor" to honor,
      "asus" to listOf(
        "com.asus.mobilemanager" to "com.asus.mobilemanager.autostart.AutoStartActivity"
      ),
      "infinix" to transsion,
      "tecno" to transsion,
      "itel" to transsion
    )
  }

  private val brand: String
    get() = Build.MANUFACTURER.lowercase()

  /** The manufacturer's name, written the way it is shown to people. */
  fun brandName(): String = Build.MANUFACTURER.replaceFirstChar { it.uppercase() }

  fun hasAutostartSetting(): Boolean = brand in AUTOSTART_SCREENS

  fun autostartScreens(): List<ComponentName> =
    AUTOSTART_SCREENS[brand].orEmpty().map { (pkg, screen) -> ComponentName(pkg, screen) }

  fun isBatteryUnrestricted(context: Context): Boolean {
    val power = context.getSystemService(PowerManager::class.java)
    val restricted = Build.VERSION.SDK_INT >= Build.VERSION_CODES.P &&
      context.getSystemService(ActivityManager::class.java).isBackgroundRestricted
    return power.isIgnoringBatteryOptimizations(context.packageName) && !restricted
  }

  /**
   * Whether the Autostart switch is on, or null when it cannot be read. Only Xiaomi
   * phones can be checked, and there is no public API for it, so this may stop
   * working after a system update.
   */
  fun autostartAllowed(context: Context): Boolean? = runCatching {
    val number = Int::class.javaPrimitiveType
    val check = AppOpsManager::class.java
      .getMethod("checkOpNoThrow", number, number, String::class.java)
    val mode = check.invoke(
      context.getSystemService(AppOpsManager::class.java),
      MIUI_AUTOSTART_OP,
      Process.myUid(),
      context.packageName
    ) as Int
    mode == AppOpsManager.MODE_ALLOWED
  }.getOrNull()
}
