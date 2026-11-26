package expo.modules.focuslock

import android.app.AppOpsManager
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Process
import java.util.Calendar

/** Screen time per app per day, worked out from Android's own usage events. */
object FocusUsage {
  private const val DAYS = 7
  private const val DAY_MS = 24 * 60 * 60_000L
  private const val MIN_SHOWN_MS = 30_000L

  // Event numbers, written out because some names only exist on newer Android versions.
  private const val RESUMED = 1
  private const val PAUSED = 2
  private const val SCREEN_OFF = 16
  private const val STOPPED = 23
  private const val SHUTDOWN = 26
  private const val STARTUP = 27

  fun hasAccess(context: Context): Boolean {
    val ops = context.getSystemService(AppOpsManager::class.java)
    val op = AppOpsManager.OPSTR_GET_USAGE_STATS
    val mode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      ops.unsafeCheckOpNoThrow(op, Process.myUid(), context.packageName)
    } else {
      @Suppress("DEPRECATION")
      ops.checkOpNoThrow(op, Process.myUid(), context.packageName)
    }
    return mode == AppOpsManager.MODE_ALLOWED
  }

  /** The last seven days, oldest first, with screen time and focus history for each. */
  fun report(context: Context): Map<String, Any> {
    val bounds = dayBounds()
    val usage = if (hasAccess(context)) screenTime(context, bounds) else List(DAYS) { emptyMap<String, Long>() }
    val packageManager = context.packageManager

    val home = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)
    val hidden = packageManager.queryIntentActivities(home, PackageManager.MATCH_ALL)
      .map { it.activityInfo.packageName }
      .toSet() + context.packageName + "com.android.systemui"

    val info = HashMap<String, Map<String, String>?>()
    fun infoFor(pkg: String) = info.getOrPut(pkg) {
      if (pkg in hidden || packageManager.getLaunchIntentForPackage(pkg) == null) {
        null
      } else {
        runCatching {
          val app = packageManager.getApplicationInfo(pkg, 0)
          mapOf(
            "packageName" to pkg,
            "label" to app.loadLabel(packageManager).toString(),
            "icon" to FocusApps.toDataUri(app.loadIcon(packageManager))
          )
        }.getOrNull()
      }
    }

    val days = (0 until DAYS).map { index ->
      val key = FocusStats.dayKey(bounds[index])
      val focus = FocusStats.day(context, key)
      val apps = usage[index].entries
        .filter { it.value >= MIN_SHOWN_MS && infoFor(it.key) != null }
        .sortedByDescending { it.value }
        .map { mapOf("packageName" to it.key, "ms" to it.value.toDouble()) }

      mapOf(
        "date" to key,
        "apps" to apps,
        "focusMinutes" to focus.focusMinutes,
        "sessions" to focus.sessions,
        "attempts" to focus.attempts
      )
    }

    return mapOf(
      "days" to days,
      "apps" to info.values.filterNotNull(),
      "totals" to FocusTotals.read(context)
    )
  }

  /** Midnight at the start of each shown day, plus the midnight that ends today. */
  private fun dayBounds(): LongArray {
    val calendar = Calendar.getInstance().apply {
      set(Calendar.HOUR_OF_DAY, 0)
      set(Calendar.MINUTE, 0)
      set(Calendar.SECOND, 0)
      set(Calendar.MILLISECOND, 0)
      add(Calendar.DAY_OF_MONTH, -(DAYS - 1))
    }
    return LongArray(DAYS + 1) {
      val time = calendar.timeInMillis
      calendar.add(Calendar.DAY_OF_MONTH, 1)
      time
    }
  }

  private fun screenTime(context: Context, bounds: LongArray): List<Map<String, Long>> {
    val totals = List(DAYS) { HashMap<String, Long>() }
    val now = System.currentTimeMillis()
    // An app counts as on screen while at least one of its screens is resumed.
    val screens = HashMap<String, MutableSet<String>>()
    val since = HashMap<String, Long>()

    fun close(pkg: String, end: Long) {
      val start = since.remove(pkg) ?: return
      for (day in 0 until DAYS) {
        val overlap = minOf(end, bounds[day + 1]) - maxOf(start, bounds[day])
        if (overlap > 0) totals[day][pkg] = (totals[day][pkg] ?: 0L) + overlap
      }
    }

    val events = context.getSystemService(UsageStatsManager::class.java)
      .queryEvents(bounds[0] - DAY_MS, now) ?: return totals
    val event = UsageEvents.Event()

    while (events.getNextEvent(event)) {
      val pkg = event.packageName
      val screen = event.className ?: ""
      val time = event.timeStamp

      when (event.eventType) {
        RESUMED -> {
          val open = screens.getOrPut(pkg) { mutableSetOf() }
          if (open.isEmpty()) since[pkg] = time
          open.add(screen)
        }
        PAUSED, STOPPED -> {
          val open = screens[pkg] ?: continue
          if (open.remove(screen) && open.isEmpty()) close(pkg, time)
        }
        SCREEN_OFF, SHUTDOWN -> {
          since.keys.toList().forEach { close(it, time) }
          screens.clear()
        }
        // The phone stopped without saying so: the open intervals cannot be trusted.
        STARTUP -> {
          since.clear()
          screens.clear()
        }
      }
    }
    since.keys.toList().forEach { close(it, now) }
    return totals
  }
}
