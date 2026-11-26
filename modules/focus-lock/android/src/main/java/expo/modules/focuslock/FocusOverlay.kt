package expo.modules.focuslock

import android.accessibilityservice.AccessibilityService
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.graphics.drawable.Drawable
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.text.format.DateFormat
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.view.animation.DecelerateInterpolator
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.Space
import android.widget.TextView
import java.util.Date
import java.util.Locale
import kotlin.math.min

/** Full screen "this is locked" screen. Uses the accessibility window, so no extra permission. */
class FocusOverlay(private val service: AccessibilityService) {
  private class Screen(
    val root: FrameLayout,
    val icon: ImageView,
    val title: TextView,
    val message: TextView,
    val ring: FocusRingView,
    val countdown: TextView,
    val endsAt: TextView,
    val attempts: TextView
  )

  private val windowManager = service.getSystemService(WindowManager::class.java)
  private val density = service.resources.displayMetrics.density
  private val handler = Handler(Looper.getMainLooper())
  private val hideRunnable = Runnable { hide() }
  private var screen: Screen? = null

  private val tick = object : Runnable {
    override fun run() {
      val current = screen ?: return
      val remaining = FocusStore.remainingMs(service)
      if (remaining <= 0L) {
        hide()
        return
      }
      val total = FocusStore.totalMs(service).coerceAtLeast(1L)
      current.ring.update(remaining.toFloat() / total)
      current.countdown.text = format(remaining)
      current.endsAt.text = DateFormat.getTimeFormat(service)
        .format(Date(System.currentTimeMillis() + remaining))
      handler.postDelayed(this, 1_000L)
    }
  }

  fun show(title: String, icon: Drawable?) {
    val current = screen ?: attach() ?: return
    // A repeated block of the same thing only restarts the timer, so the message stays still.
    if (current.title.text.toString() != title) {
      current.message.text = MESSAGES.random()
    }
    current.title.text = title
    current.icon.setImageDrawable(icon)
    current.attempts.text = FocusStats.attemptsToday(service).toString()

    handler.removeCallbacks(tick)
    tick.run()
    handler.removeCallbacks(hideRunnable)
    handler.postDelayed(hideRunnable, VISIBLE_MS)
  }

  fun hide() {
    handler.removeCallbacks(hideRunnable)
    handler.removeCallbacks(tick)
    screen?.let { runCatching { windowManager.removeView(it.root) } }
    screen = null
  }

  private fun attach(): Screen? {
    val root = FrameLayout(service)
    // Swallows touches, so nothing behind the screen can be tapped.
    root.isClickable = true
    root.addView(FocusBackdropView(service), FrameLayout.LayoutParams(MATCH, MATCH))

    val content = LinearLayout(service).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER_HORIZONTAL
      setPadding(dp(28), dp(60), dp(28), dp(52))
    }
    root.addView(content, FrameLayout.LayoutParams(MATCH, MATCH))

    val pill = text(11f, "#C9D3FF", bold = true).apply {
      text = "●   FOCUS MODE"
      letterSpacing = 0.18f
      background = rounded("#1FFFFFFF", 20, stroke = "#26FFFFFF")
      setPadding(dp(18), dp(9), dp(18), dp(9))
    }
    content.addView(pill, wrap())
    content.addView(Space(service), LinearLayout.LayoutParams(MATCH, 0, 1f))

    // Smaller on short screens, so everything still fits.
    val heroSize = min(dp(220), (service.resources.displayMetrics.heightPixels * 0.26f).toInt())
    val hero = FrameLayout(service)
    val ring = FocusRingView(service)
    hero.addView(ring, FrameLayout.LayoutParams(heroSize, heroSize))

    val plate = (heroSize * 0.6f).toInt()
    val icon = ImageView(service).apply {
      background = rounded("#14FFFFFF", 200, stroke = "#22FFFFFF")
      val padding = (plate * 0.19f).toInt()
      setPadding(padding, padding, padding, padding)
    }
    hero.addView(icon, FrameLayout.LayoutParams(plate, plate, Gravity.CENTER))

    val badge = (heroSize * 0.19f).toInt()
    hero.addView(
      LockBadgeView(service),
      FrameLayout.LayoutParams(badge, badge, Gravity.CENTER).apply {
        leftMargin = (plate * 0.66f).toInt()
        topMargin = (plate * 0.66f).toInt()
      }
    )
    content.addView(hero, LinearLayout.LayoutParams(heroSize, heroSize))

    val title = text(25f, "#FFFFFF", bold = true)
    content.addView(title, wrap(top = 24))
    val message = text(14f, "#9BA6C7")
    content.addView(message, wrap(top = 8))

    val countdown = text(52f, "#FFFFFF").apply {
      typeface = Typeface.create("sans-serif-light", Typeface.NORMAL)
      fontFeatureSettings = "tnum"
      includeFontPadding = false
    }
    content.addView(countdown, wrap(top = 26))
    val caption = text(11f, "#7F8BB0", bold = true).apply {
      text = "TIME REMAINING"
      letterSpacing = 0.22f
    }
    content.addView(caption, wrap(top = 6))

    val facts = LinearLayout(service).apply {
      orientation = LinearLayout.HORIZONTAL
      gravity = Gravity.CENTER_VERTICAL
      background = rounded("#12FFFFFF", 22, stroke = "#1CFFFFFF")
      setPadding(0, dp(14), 0, dp(14))
    }
    val endsAt = fact(facts, "Ends at")
    facts.addView(
      View(service).apply { setBackgroundColor(Color.parseColor("#1FFFFFFF")) },
      LinearLayout.LayoutParams(dp(1), dp(30))
    )
    val attempts = fact(facts, "Blocked today")
    content.addView(facts, full(top = 24))

    content.addView(Space(service), LinearLayout.LayoutParams(MATCH, 0, 1f))

    val button = text(16f, "#FFFFFF", bold = true).apply {
      text = "Back to work"
      background = GradientDrawable(
        GradientDrawable.Orientation.LEFT_RIGHT,
        intArrayOf(Color.parseColor("#6D5DF6"), Color.parseColor("#4C7DF5"))
      ).apply { cornerRadius = dp(28).toFloat() }
      setPadding(0, dp(17), 0, dp(17))
      isClickable = true
      setOnClickListener { hide() }
    }
    content.addView(button, full(top = 16))

    val params = WindowManager.LayoutParams(
      MATCH,
      MATCH,
      WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
      WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
        WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or
        WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
      PixelFormat.TRANSLUCENT
    )
    // Cover the whole display, including the status bar, navigation bar and camera cutout.
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      params.fitInsetsTypes = 0
      params.layoutInDisplayCutoutMode =
        WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
    } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
      params.layoutInDisplayCutoutMode =
        WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
    }

    return runCatching {
      root.alpha = 0f
      content.translationY = dp(24).toFloat()
      windowManager.addView(root, params)
      root.animate().alpha(1f).setDuration(200L).start()
      content.animate().translationY(0f).setDuration(320L)
        .setInterpolator(DecelerateInterpolator()).start()
      Screen(root, icon, title, message, ring, countdown, endsAt, attempts).also { screen = it }
    }.getOrNull()
  }

  /** Adds one "value over label" column and returns the value's view. */
  private fun fact(row: LinearLayout, label: String): TextView {
    val column = LinearLayout(service).apply { orientation = LinearLayout.VERTICAL }
    val value = text(18f, "#FFFFFF", bold = true)
    column.addView(value, full())
    column.addView(text(12f, "#8E99BD").apply { text = label }, full(top = 2))
    row.addView(column, LinearLayout.LayoutParams(0, WRAP, 1f))
    return value
  }

  private fun text(size: Float, color: String, bold: Boolean = false): TextView {
    val view = TextView(service)
    view.textSize = size
    view.setTextColor(Color.parseColor(color))
    view.gravity = Gravity.CENTER
    if (bold) view.typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
    return view
  }

  private fun rounded(color: String, radius: Int, stroke: String) = GradientDrawable().apply {
    setColor(Color.parseColor(color))
    cornerRadius = dp(radius).toFloat()
    setStroke(dp(1), Color.parseColor(stroke))
  }

  private fun wrap(top: Int = 0) =
    LinearLayout.LayoutParams(WRAP, WRAP).apply { topMargin = dp(top) }

  private fun full(top: Int = 0) =
    LinearLayout.LayoutParams(MATCH, WRAP).apply { topMargin = dp(top) }

  private fun dp(value: Int) = (value * density).toInt()

  private fun format(ms: Long): String {
    val seconds = (ms + 999) / 1000
    return if (seconds >= 3600) {
      String.format(Locale.US, "%d:%02d:%02d", seconds / 3600, seconds % 3600 / 60, seconds % 60)
    } else {
      String.format(Locale.US, "%02d:%02d", seconds / 60, seconds % 60)
    }
  }

  private companion object {
    const val VISIBLE_MS = 3_500L
    const val MATCH = WindowManager.LayoutParams.MATCH_PARENT
    const val WRAP = WindowManager.LayoutParams.WRAP_CONTENT

    val MESSAGES = listOf(
      "It will still be there later. Finish what you started.",
      "You set this time aside for your work.",
      "One task. Full attention.",
      "Take a breath, then get back to it.",
      "Small focused steps add up."
    )
  }
}
