package expo.modules.focuslock

import android.accessibilityservice.AccessibilityService
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Rect
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import android.view.accessibility.AccessibilityWindowInfo

class FocusAccessibilityService : AccessibilityService() {
  private val handler = Handler(Looper.getMainLooper())
  private var overlay: FocusOverlay? = null
  private var evaluateScheduled = false
  private var lastBlockAt = 0L
  private var lastRedirectAt = 0L
  private var browsers = emptySet<String>()
  private var browsersLoadedAt = 0L

  private val evaluateRunnable = Runnable {
    evaluateScheduled = false
    evaluate()
  }

  /** Re-checks the screen every second while a session runs, even if no event arrives. */
  private val ticker = object : Runnable {
    override fun run() {
      if (evaluate()) handler.postDelayed(this, TICK_MS)
    }
  }

  override fun onServiceConnected() {
    super.onServiceConnected()
    overlay = FocusOverlay(this)
    instance = this
    startWatching()
  }

  fun startWatching() {
    handler.post {
      handler.removeCallbacks(ticker)
      ticker.run()
    }
  }

  override fun onAccessibilityEvent(event: AccessibilityEvent?) {
    if (evaluateScheduled) return
    evaluateScheduled = true
    handler.postDelayed(evaluateRunnable, EVENT_DELAY_MS)
  }

  override fun onInterrupt() {}

  override fun onUnbind(intent: Intent?): Boolean {
    shutDown()
    return super.onUnbind(intent)
  }

  override fun onDestroy() {
    shutDown()
    super.onDestroy()
  }

  private fun shutDown() {
    if (instance === this) instance = null
    handler.removeCallbacksAndMessages(null)
    evaluateScheduled = false
    overlay?.hide()
  }

  /** Returns true while a session is running. */
  private fun evaluate(): Boolean {
    val remaining = FocusStore.remainingMs(this)
    if (remaining <= 0L) {
      overlay?.hide()
      return false
    }

    val blocked = FocusStore.blockedPackages(this)
    val domains = FocusStore.blockedDomains(this)

    for (root in visibleRoots()) {
      val pkg = root.packageName?.toString() ?: continue
      if (pkg == packageName) continue

      if (pkg in blocked) {
        block("${labelOf(pkg)} is locked", pkg, attemptKey = pkg)
        break
      }
      if (pkg in FocusRules.PROTECTED_PACKAGES) {
        if (mentionsThisApp(root)) {
          block("This page is locked", packageName, attemptKey = null)
          break
        }
        continue
      }
      if (domains.isEmpty()) continue

      if (pkg in FocusRules.READABLE_BROWSERS) {
        if (showsBlockedSite(root, pkg, domains)) {
          leaveWebsite(pkg)
          break
        }
      } else if (pkg in installedBrowsers()) {
        block("${labelOf(pkg)} is unavailable", pkg, attemptKey = pkg)
        break
      }
    }
    return true
  }

  /**
   * Roots of every app window on screen, including split screen and floating windows.
   * Small system overlays such as chat head bubbles are ignored.
   */
  private fun visibleRoots(): List<AccessibilityNodeInfo> {
    val metrics = resources.displayMetrics
    val largeArea = metrics.widthPixels.toLong() * metrics.heightPixels * 2 / 5
    val bounds = Rect()

    val roots = windows
      .filter { window ->
        window.getBoundsInScreen(bounds)
        window.type == AccessibilityWindowInfo.TYPE_APPLICATION ||
          bounds.width().toLong() * bounds.height() > largeArea
      }
      .mapNotNull { it.root }

    return roots.ifEmpty { listOfNotNull(rootInActiveWindow) }
  }

  private fun mentionsThisApp(root: AccessibilityNodeInfo): Boolean {
    val label = applicationInfo.loadLabel(packageManager).toString()
    return root.findAccessibilityNodeInfosByText(label).isNotEmpty()
  }

  private fun showsBlockedSite(root: AccessibilityNodeInfo, browser: String, domains: Set<String>): Boolean =
    root.findAccessibilityNodeInfosByViewId(FocusRules.urlBarId(browser))
      .any { FocusRules.isBlockedUrl(it.text?.toString().orEmpty(), domains) }

  private fun installedBrowsers(): Set<String> {
    val now = SystemClock.elapsedRealtime()
    if (browsersLoadedAt == 0L || now - browsersLoadedAt > BROWSER_CACHE_MS) {
      val web = Intent(Intent.ACTION_VIEW, Uri.parse("http://example.com"))
        .addCategory(Intent.CATEGORY_BROWSABLE)
      browsers = packageManager.queryIntentActivities(web, PackageManager.MATCH_ALL)
        .map { it.activityInfo.packageName }
        .toSet()
      browsersLoadedAt = now
    }
    return browsers
  }

  private fun labelOf(pkg: String): String = runCatching {
    packageManager.getApplicationInfo(pkg, 0).loadLabel(packageManager).toString()
  }.getOrDefault("This app")

  private fun iconOf(pkg: String) = runCatching { packageManager.getApplicationIcon(pkg) }.getOrNull()

  private fun block(title: String, iconPackage: String, attemptKey: String?) {
    val now = SystemClock.elapsedRealtime()
    if (now - lastBlockAt < BLOCK_GAP_MS) return
    lastBlockAt = now
    attemptKey?.let { FocusStats.recordAttempt(this, it) }
    performGlobalAction(GLOBAL_ACTION_HOME)
    overlay?.show(title, iconOf(iconPackage))
  }

  /** Moves the browser to a harmless page. Goes home if the blocked site is still there afterwards. */
  private fun leaveWebsite(browser: String) {
    val now = SystemClock.elapsedRealtime()
    val sinceRedirect = now - lastRedirectAt
    if (sinceRedirect < REDIRECT_SETTLE_MS) return
    if (sinceRedirect < REDIRECT_RETRY_MS) {
      block(WEBSITE_TITLE, browser, attemptKey = WEBSITE_KEY)
      return
    }

    lastRedirectAt = now
    FocusStats.recordAttempt(this, WEBSITE_KEY)
    overlay?.show(WEBSITE_TITLE, iconOf(browser))
    val safePage = Intent(Intent.ACTION_VIEW, Uri.parse(SAFE_PAGE))
      .setPackage(browser)
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    if (runCatching { startActivity(safePage) }.isFailure) {
      block(WEBSITE_TITLE, browser, attemptKey = WEBSITE_KEY)
    }
  }

  companion object {
    /** Set while Android has the service running. */
    @Volatile
    var instance: FocusAccessibilityService? = null
      private set

    private const val TICK_MS = 1_000L
    private const val EVENT_DELAY_MS = 150L
    private const val BLOCK_GAP_MS = 700L
    private const val REDIRECT_SETTLE_MS = 1_500L
    private const val REDIRECT_RETRY_MS = 5_000L
    private const val BROWSER_CACHE_MS = 30_000L
    private const val SAFE_PAGE = "https://www.google.com"
    private const val WEBSITE_TITLE = "This website is locked"
    private const val WEBSITE_KEY = "web"
  }
}
