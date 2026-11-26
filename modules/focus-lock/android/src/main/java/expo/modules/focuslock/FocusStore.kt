package expo.modules.focuslock

import android.content.Context
import android.content.SharedPreferences
import android.os.SystemClock
import android.provider.Settings

/**
 * The running focus session.
 *
 * Time is counted with the monotonic clock, never the wall clock, so changing the
 * phone's date or time does nothing. The remaining time is checkpointed, so a
 * restart resumes the session. Time spent powered off does not count.
 */
object FocusStore {
  const val MIN_MINUTES = 2
  const val MAX_MINUTES = 240

  private const val PREFS = "focus_lock"
  private const val KEY_REMAINING = "remaining_ms"
  private const val KEY_ANCHOR = "anchor_elapsed_ms"
  private const val KEY_TOTAL = "total_ms"
  private const val KEY_BOOT = "boot_count"
  private const val KEY_PACKAGES = "blocked_packages"
  private const val KEY_DOMAINS = "blocked_domains"
  private const val KEY_SELECTED = "selected_packages"
  private const val KEY_CONFIRMED = "confirmed_setup_steps"
  private const val CHECKPOINT_MS = 5_000L

  private fun prefs(context: Context): SharedPreferences =
    context.applicationContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

  private fun bootCount(context: Context): Int =
    Settings.Global.getInt(context.contentResolver, Settings.Global.BOOT_COUNT, 0)

  /** Returns false if a session is already running: it cannot be replaced or shortened. */
  @Synchronized
  fun start(context: Context, minutes: Int, packages: Set<String>, domains: Set<String>): Boolean {
    require(minutes in MIN_MINUTES..MAX_MINUTES) { "Duration out of range" }
    if (remainingMs(context) > 0) return false

    return prefs(context).edit()
      .putLong(KEY_REMAINING, minutes * 60_000L)
      .putLong(KEY_TOTAL, minutes * 60_000L)
      .putLong(KEY_ANCHOR, SystemClock.elapsedRealtime())
      .putInt(KEY_BOOT, bootCount(context))
      .putStringSet(KEY_PACKAGES, packages)
      .putStringSet(KEY_DOMAINS, domains)
      .commit()
  }

  @Synchronized
  fun remainingMs(context: Context): Long {
    val prefs = prefs(context)
    val saved = prefs.getLong(KEY_REMAINING, 0L)
    if (saved <= 0L) return 0L

    val now = SystemClock.elapsedRealtime()
    val anchor = prefs.getLong(KEY_ANCHOR, now)
    val boot = bootCount(context)
    val rebooted = boot != prefs.getInt(KEY_BOOT, boot) || now < anchor
    // After a restart, only the time since boot is known to have passed.
    val passed = if (rebooted) now else now - anchor
    val remaining = (saved - passed).coerceAtLeast(0L)

    if (rebooted || remaining == 0L || passed >= CHECKPOINT_MS) {
      prefs.edit()
        .putLong(KEY_REMAINING, remaining)
        .putLong(KEY_ANCHOR, now)
        .putInt(KEY_BOOT, boot)
        .apply()
    }
    // Reached only once per session: afterwards the saved time is zero and we return early.
    if (remaining == 0L) {
      val minutes = (prefs.getLong(KEY_TOTAL, 0L) / 60_000L).toInt()
      if (minutes > 0) FocusTotals.recordSession(context, minutes)
    }
    return remaining
  }

  /** Full length of the current or latest session. */
  fun totalMs(context: Context): Long = prefs(context).getLong(KEY_TOTAL, 0L)

  /** Setup steps the user marked as done, for settings that cannot always be read. */
  fun confirmedSteps(context: Context): Set<String> =
    prefs(context).getStringSet(KEY_CONFIRMED, null)?.toSet() ?: emptySet()

  fun confirmStep(context: Context, step: String) {
    prefs(context).edit().putStringSet(KEY_CONFIRMED, confirmedSteps(context) + step).apply()
  }

  /** The apps ticked on the setup screen. Null until the user has chosen once. */
  fun selectedPackages(context: Context): Set<String>? =
    prefs(context).getStringSet(KEY_SELECTED, null)?.toSet()

  fun saveSelection(context: Context, packages: Set<String>) {
    prefs(context).edit().putStringSet(KEY_SELECTED, packages).apply()
  }

  fun blockedPackages(context: Context): Set<String> =
    prefs(context).getStringSet(KEY_PACKAGES, null)?.toSet() ?: emptySet()

  fun blockedDomains(context: Context): Set<String> =
    prefs(context).getStringSet(KEY_DOMAINS, null)?.toSet() ?: emptySet()
}
