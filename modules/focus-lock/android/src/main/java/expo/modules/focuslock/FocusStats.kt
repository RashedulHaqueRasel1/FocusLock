package expo.modules.focuslock

import android.content.Context
import android.os.SystemClock
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/** Focus history, one small record per day, kept on the phone only. */
object FocusStats {
  private const val PREFS = "focus_stats"
  private const val KEEP_DAYS = 60
  private const val ATTEMPT_GAP_MS = 5_000L
  private const val KEY_MINUTES = "focusMinutes"
  private const val KEY_SESSIONS = "sessions"
  private const val KEY_ATTEMPTS = "attempts"

  data class Day(val focusMinutes: Int, val sessions: Int, val attempts: Map<String, Int>)

  private val lastAttempt = HashMap<String, Long>()

  private fun prefs(context: Context) =
    context.applicationContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

  fun dayKey(time: Long = System.currentTimeMillis()): String =
    SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date(time))

  @Synchronized
  fun day(context: Context, key: String): Day {
    val record = read(context, key)
    val attempts = record.optJSONObject(KEY_ATTEMPTS) ?: JSONObject()
    return Day(
      record.optInt(KEY_MINUTES),
      record.optInt(KEY_SESSIONS),
      attempts.keys().asSequence().associateWith { attempts.optInt(it) }
    )
  }

  fun attemptsToday(context: Context): Int = day(context, dayKey()).attempts.values.sum()

  /** Every day with a record, oldest first. */
  fun dayKeys(context: Context): List<String> = prefs(context).all.keys.sorted()

  @Synchronized
  fun recordSession(context: Context, minutes: Int) {
    update(context) {
      it.put(KEY_MINUTES, it.optInt(KEY_MINUTES) + minutes)
      it.put(KEY_SESSIONS, it.optInt(KEY_SESSIONS) + 1)
    }
  }

  /** Counts one try at opening something locked. Repeats within a few seconds count once. */
  @Synchronized
  fun recordAttempt(context: Context, target: String) {
    val now = SystemClock.elapsedRealtime()
    val last = lastAttempt[target]
    lastAttempt[target] = now
    if (last != null && now - last < ATTEMPT_GAP_MS) return

    update(context) {
      val attempts = it.optJSONObject(KEY_ATTEMPTS) ?: JSONObject()
      attempts.put(target, attempts.optInt(target) + 1)
      it.put(KEY_ATTEMPTS, attempts)
    }
  }

  private fun read(context: Context, key: String): JSONObject =
    prefs(context).getString(key, null)
      ?.let { runCatching { JSONObject(it) }.getOrNull() }
      ?: JSONObject()

  private fun update(context: Context, change: (JSONObject) -> Unit) {
    val today = dayKey()
    val record = read(context, today)
    change(record)
    val editor = prefs(context).edit().putString(today, record.toString())
    // Day keys sort by date, so the oldest ones come first.
    prefs(context).all.keys.sortedDescending().drop(KEEP_DAYS).forEach { editor.remove(it) }
    editor.apply()
  }
}
