package expo.modules.focuslock

import android.content.Context
import android.content.SharedPreferences
import java.util.Calendar

/** All-time focus numbers behind the achievements. Unlike the daily history, never trimmed. */
object FocusTotals {
  /** Focus needed in one day for it to count towards a streak. */
  const val STREAK_DAY_MINUTES = 25

  private const val PREFS = "focus_totals"
  private const val KEY_READY = "ready"
  private const val KEY_MINUTES = "minutes"
  private const val KEY_SESSIONS = "sessions"
  private const val KEY_LONGEST = "longest_minutes"
  private const val KEY_STREAK = "streak"
  private const val KEY_BEST_STREAK = "best_streak"
  private const val KEY_LAST_DAY = "last_streak_day"

  /**
   * Saves a finished session in the daily history and the totals.
   *
   * Lock order: this object may call into FocusStats, never the other way round.
   */
  @Synchronized
  fun recordSession(context: Context, minutes: Int) {
    val prefs = prefs(context)
    // The first totals come from the older history, before this session is added to it.
    if (!prefs.getBoolean(KEY_READY, false)) rebuild(context, prefs)
    FocusStats.recordSession(context, minutes)

    val editor = prefs.edit()
      .putInt(KEY_MINUTES, prefs.getInt(KEY_MINUTES, 0) + minutes)
      .putInt(KEY_SESSIONS, prefs.getInt(KEY_SESSIONS, 0) + 1)
      .putInt(KEY_LONGEST, maxOf(prefs.getInt(KEY_LONGEST, 0), minutes))

    val today = FocusStats.dayKey()
    val last = prefs.getString(KEY_LAST_DAY, null)
    if (last != today && FocusStats.day(context, today).focusMinutes >= STREAK_DAY_MINUTES) {
      val streak = if (last == yesterday()) prefs.getInt(KEY_STREAK, 0) + 1 else 1
      editor.putInt(KEY_STREAK, streak)
        .putInt(KEY_BEST_STREAK, maxOf(prefs.getInt(KEY_BEST_STREAK, 0), streak))
        .putString(KEY_LAST_DAY, today)
    }
    editor.apply()
  }

  @Synchronized
  fun read(context: Context): Map<String, Any> {
    val prefs = prefs(context)
    if (!prefs.getBoolean(KEY_READY, false)) rebuild(context, prefs)

    val last = prefs.getString(KEY_LAST_DAY, null)
    // A streak stays alive until a whole day passes without enough focus.
    val alive = last == FocusStats.dayKey() || last == yesterday()

    return mapOf(
      "focusMinutes" to prefs.getInt(KEY_MINUTES, 0),
      "sessions" to prefs.getInt(KEY_SESSIONS, 0),
      "longestMinutes" to prefs.getInt(KEY_LONGEST, 0),
      "currentStreak" to if (alive) prefs.getInt(KEY_STREAK, 0) else 0,
      "bestStreak" to prefs.getInt(KEY_BEST_STREAK, 0)
    )
  }

  private fun prefs(context: Context) =
    context.applicationContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

  private fun rebuild(context: Context, prefs: SharedPreferences) {
    var minutes = 0
    var sessions = 0
    var longest = 0
    var streak = 0
    var best = 0
    var last: String? = null

    for (key in FocusStats.dayKeys(context)) {
      val day = FocusStats.day(context, key)
      minutes += day.focusMinutes
      sessions += day.sessions
      // The history keeps no single session lengths, so the day's average is used.
      if (day.sessions > 0) longest = maxOf(longest, day.focusMinutes / day.sessions)
      if (day.focusMinutes >= STREAK_DAY_MINUTES) {
        streak = if (last != null && last == dayBefore(key)) streak + 1 else 1
        best = maxOf(best, streak)
        last = key
      }
    }

    prefs.edit()
      .putBoolean(KEY_READY, true)
      .putInt(KEY_MINUTES, minutes)
      .putInt(KEY_SESSIONS, sessions)
      .putInt(KEY_LONGEST, longest)
      .putInt(KEY_STREAK, streak)
      .putInt(KEY_BEST_STREAK, best)
      .putString(KEY_LAST_DAY, last)
      .apply()
  }

  private fun yesterday(): String = dayBefore(FocusStats.dayKey())

  private fun dayBefore(key: String): String {
    val (year, month, day) = key.split('-').map { it.toInt() }
    val calendar = Calendar.getInstance().apply {
      clear()
      // Midday avoids landing on the wrong date when clocks change.
      set(year, month - 1, day, 12, 0)
      add(Calendar.DAY_OF_MONTH, -1)
    }
    return FocusStats.dayKey(calendar.timeInMillis)
  }
}
