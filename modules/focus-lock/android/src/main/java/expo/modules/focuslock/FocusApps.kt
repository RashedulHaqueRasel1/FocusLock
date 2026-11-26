package expo.modules.focuslock

import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.drawable.Drawable
import android.provider.Telephony
import android.telecom.TelecomManager
import android.util.Base64
import android.view.inputmethod.InputMethodManager
import java.io.ByteArrayOutputStream

/** The apps the user can choose to lock. */
object FocusApps {
  private const val ICON_SIZE = 96

  private val SYSTEM_ESSENTIALS = setOf(
    "com.android.systemui",
    "com.android.phone",
    "com.android.incallui",
    "com.android.contacts",
    "com.google.android.dialer",
    "com.android.mms",
    "com.android.dialer",
    "com.google.android.apps.messaging",
    "com.samsung.android.dialer",
    "com.samsung.android.incallui",
    "com.samsung.android.messaging",
    "com.samsung.android.app.contacts"
  )

  /**
   * Apps that must stay usable: calls, SMS, home screen, keyboards, and the settings
   * apps (those are guarded separately).
   */
  fun neverLock(context: Context): Set<String> {
    val home = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)
    val launchers = context.packageManager
      .queryIntentActivities(home, PackageManager.MATCH_ALL)
      .map { it.activityInfo.packageName }
    val keyboards = context.getSystemService(InputMethodManager::class.java)
      .enabledInputMethodList
      .map { it.packageName }
    val dialer = context.getSystemService(TelecomManager::class.java)?.defaultDialerPackage
    val sms = Telephony.Sms.getDefaultSmsPackage(context)

    return buildSet {
      add(context.packageName)
      addAll(SYSTEM_ESSENTIALS)
      addAll(FocusRules.PROTECTED_PACKAGES)
      addAll(launchers)
      addAll(keyboards)
      dialer?.let { add(it) }
      sms?.let { add(it) }
    }
  }

  /** Every app with a home screen icon, except the ones that can never be locked. */
  fun lockable(context: Context): List<Map<String, String>> {
    val packageManager = context.packageManager
    val excluded = neverLock(context)
    val launchable = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)

    return packageManager.queryIntentActivities(launchable, 0)
      .distinctBy { it.activityInfo.packageName }
      .filter { it.activityInfo.packageName !in excluded }
      .map { info ->
        mapOf(
          "packageName" to info.activityInfo.packageName,
          "label" to info.loadLabel(packageManager).toString(),
          "icon" to runCatching { toDataUri(info.loadIcon(packageManager)) }.getOrDefault("")
        )
      }
      .sortedBy { it.getValue("label").lowercase() }
  }

  fun toDataUri(icon: Drawable): String {
    val bitmap = Bitmap.createBitmap(ICON_SIZE, ICON_SIZE, Bitmap.Config.ARGB_8888)
    icon.setBounds(0, 0, ICON_SIZE, ICON_SIZE)
    icon.draw(Canvas(bitmap))
    val bytes = ByteArrayOutputStream()
    bitmap.compress(Bitmap.CompressFormat.PNG, 100, bytes)
    bitmap.recycle()
    return "data:image/png;base64," + Base64.encodeToString(bytes.toByteArray(), Base64.NO_WRAP)
  }
}
