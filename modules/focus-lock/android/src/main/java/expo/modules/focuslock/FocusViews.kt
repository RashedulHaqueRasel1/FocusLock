package expo.modules.focuslock

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.RadialGradient
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.SweepGradient
import android.view.View
import kotlin.math.cos
import kotlin.math.sin

/** Background of the lock screen: a deep gradient with two soft lights. */
class FocusBackdropView(context: Context) : View(context) {
  private val base = Paint()
  private val topLight = Paint(Paint.ANTI_ALIAS_FLAG)
  private val bottomLight = Paint(Paint.ANTI_ALIAS_FLAG)

  override fun onSizeChanged(width: Int, height: Int, oldWidth: Int, oldHeight: Int) {
    val w = width.toFloat()
    val h = height.toFloat()
    base.shader = LinearGradient(
      0f, 0f, 0f, h,
      intArrayOf(Color.parseColor("#161B45"), Color.parseColor("#0B0F22"), Color.parseColor("#070A12")),
      floatArrayOf(0f, 0.55f, 1f),
      Shader.TileMode.CLAMP
    )
    topLight.shader = glow(w * 0.5f, h * 0.3f, w * 0.85f, Color.argb(110, 91, 94, 250))
    bottomLight.shader = glow(w * 0.9f, h * 0.92f, w * 0.8f, Color.argb(55, 45, 190, 230))
  }

  override fun onDraw(canvas: Canvas) {
    val w = width.toFloat()
    val h = height.toFloat()
    canvas.drawRect(0f, 0f, w, h, base)
    canvas.drawRect(0f, 0f, w, h, topLight)
    canvas.drawRect(0f, 0f, w, h, bottomLight)
  }

  private fun glow(x: Float, y: Float, radius: Float, color: Int) =
    RadialGradient(x, y, radius, color, color and 0x00FFFFFF, Shader.TileMode.CLAMP)
}

/** Ring that empties as the session runs, with a bright dot at its end. */
class FocusRingView(context: Context) : View(context) {
  private val density = resources.displayMetrics.density
  private val bounds = RectF()

  private val track = Paint(Paint.ANTI_ALIAS_FLAG).apply {
    style = Paint.Style.STROKE
    strokeWidth = 9 * density
    color = Color.argb(30, 255, 255, 255)
  }
  private val arc = Paint(Paint.ANTI_ALIAS_FLAG).apply {
    style = Paint.Style.STROKE
    strokeWidth = 9 * density
    strokeCap = Paint.Cap.ROUND
  }
  private val halo = Paint(arc).apply { strokeWidth = 20 * density }
  private val dot = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.WHITE }

  private var progress = 0f

  fun update(progress: Float) {
    this.progress = progress.coerceIn(0f, 1f)
    invalidate()
  }

  override fun onSizeChanged(width: Int, height: Int, oldWidth: Int, oldHeight: Int) {
    val inset = halo.strokeWidth / 2
    bounds.set(inset, inset, width - inset, height - inset)
    val colors = intArrayOf(
      Color.parseColor("#8B6CFF"),
      Color.parseColor("#5B7CFA"),
      Color.parseColor("#45C8F5"),
      Color.parseColor("#8B6CFF")
    )
    val gradient = SweepGradient(bounds.centerX(), bounds.centerY(), colors, null)
    // A sweep starts at three o'clock; turn it so the colours begin at the top.
    gradient.setLocalMatrix(Matrix().apply { setRotate(-90f, bounds.centerX(), bounds.centerY()) })
    arc.shader = gradient
    halo.shader = gradient
    halo.alpha = 45
  }

  override fun onDraw(canvas: Canvas) {
    val sweep = 360f * progress
    canvas.drawArc(bounds, 0f, 360f, false, track)
    canvas.drawArc(bounds, -90f, sweep, false, halo)
    canvas.drawArc(bounds, -90f, sweep, false, arc)

    val angle = Math.toRadians((sweep - 90f).toDouble())
    val radius = bounds.width() / 2
    canvas.drawCircle(
      bounds.centerX() + radius * cos(angle).toFloat(),
      bounds.centerY() + radius * sin(angle).toFloat(),
      4 * density,
      dot
    )
  }
}

/** Small round lock placed on the corner of the blocked app's icon. */
class LockBadgeView(context: Context) : View(context) {
  private val circle = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor("#5B7CFA") }
  private val rim = Paint(Paint.ANTI_ALIAS_FLAG).apply {
    style = Paint.Style.STROKE
    color = Color.parseColor("#12173A")
  }
  private val body = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.WHITE }
  private val shackle = Paint(Paint.ANTI_ALIAS_FLAG).apply {
    style = Paint.Style.STROKE
    color = Color.WHITE
  }
  private val shape = RectF()

  override fun onDraw(canvas: Canvas) {
    val size = width.toFloat()
    val center = size / 2
    canvas.drawCircle(center, center, center, circle)
    rim.strokeWidth = size * 0.09f
    canvas.drawCircle(center, center, center - rim.strokeWidth / 2, rim)

    shackle.strokeWidth = size * 0.07f
    shape.set(size * 0.39f, size * 0.27f, size * 0.61f, size * 0.55f)
    canvas.drawArc(shape, 180f, 180f, false, shackle)
    canvas.drawLine(shape.left, shape.centerY(), shape.left, size * 0.48f, shackle)
    canvas.drawLine(shape.right, shape.centerY(), shape.right, size * 0.48f, shackle)

    shape.set(size * 0.31f, size * 0.46f, size * 0.69f, size * 0.72f)
    canvas.drawRoundRect(shape, size * 0.06f, size * 0.06f, body)
  }
}
