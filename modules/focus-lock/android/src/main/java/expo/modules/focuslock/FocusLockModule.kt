package expo.modules.focuslock

import android.app.ActivityManager
import android.app.admin.DevicePolicyManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.Settings
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class FocusLockException(message: String) : CodedException(message)

class FocusLockModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  private val admin: ComponentName
    get() = ComponentName(context, FocusAdminReceiver::class.java)

  private val policyManager: DevicePolicyManager
    get() = context.getSystemService(DevicePolicyManager::class.java)

  // There is deliberately no function that stops or shortens a session.
  override fun definition() = ModuleDefinition {
    Name("FocusLock")

    Function("getStatus") {
      val remaining = FocusStore.remainingMs(context)
      hideFromRecents(remaining > 0L)
      val confirmed = FocusStore.confirmedSteps(context)
      mapOf(
        "batteryUnrestricted" to FocusDevice.isBatteryUnrestricted(context),
        "autostartAllowed" to FocusDevice.autostartAllowed(context),
        "hasAutostartSetting" to FocusDevice.hasAutostartSetting(),
        "brand" to FocusDevice.brandName(),
        "confirmedSteps" to confirmed.toList(),
        "accessibilityEnabled" to isAccessibilityEnabled(),
        "serviceRunning" to (FocusAccessibilityService.instance != null),
        "adminEnabled" to policyManager.isAdminActive(admin),
        "remainingMs" to remaining.toDouble(),
        "totalMs" to FocusStore.totalMs(context).toDouble(),
        "usageAccess" to FocusUsage.hasAccess(context)
      )
    }

    AsyncFunction("getReport") {
      FocusUsage.report(context)
    }

    // Size of the status and navigation bars, which the app draws behind.
    Function("getInsets") {
      val density = context.resources.displayMetrics.density
      val insets = appContext.currentActivity?.window?.decorView?.rootWindowInsets
      @Suppress("DEPRECATION")
      mapOf(
        "top" to (insets?.systemWindowInsetTop ?: 0) / density,
        "bottom" to (insets?.stableInsetBottom ?: 0) / density
      )
    }

    Function("openUsageAccessSettings") {
      val direct = Intent(
        Settings.ACTION_USAGE_ACCESS_SETTINGS,
        Uri.fromParts("package", context.packageName, null)
      )
      if (runCatching { launch(direct) }.isFailure) {
        launch(Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS))
      }
      Unit
    }

    AsyncFunction("getLockableApps") {
      FocusApps.lockable(context)
    }

    Function("getSelectedApps") {
      FocusStore.selectedPackages(context)?.toList()
    }

    Function("setSelectedApps") { packages: List<String> ->
      FocusStore.saveSelection(context, packages.toSet())
    }

    AsyncFunction("startSession"){ minutes: Int, packages: List<String>, domains: List<String> ->
      if (FocusAccessibilityService.instance == null) {
        throw FocusLockException("Accessibility is not running. Turn it off and on again.")
      }
      if (!policyManager.isAdminActive(admin)) {
        throw FocusLockException("Turn on Device admin first.")
      }
      if (minutes !in FocusStore.MIN_MINUTES..FocusStore.MAX_MINUTES) {
        throw FocusLockException(
          "Choose a duration between ${FocusStore.MIN_MINUTES} and ${FocusStore.MAX_MINUTES} minutes."
        )
      }
      val targets = packages.toSet() - FocusApps.neverLock(context)
      if (targets.isEmpty()) {
        throw FocusLockException("Select at least one app.")
      }
      if (!FocusStore.start(context, minutes, targets, domains.map { it.lowercase() }.toSet())) {
        throw FocusLockException("A focus session is already running.")
      }
      hideFromRecents(true)
      FocusAccessibilityService.instance?.startWatching()
      Unit
    }

    Function("openAccessibilitySettings") {
      launch(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))
    }

    Function("requestDeviceAdmin") {
      // Android rejects this screen when it is started as a new task.
      val intent = Intent(DevicePolicyManager.ACTION_ADD_DEVICE_ADMIN)
        .putExtra(DevicePolicyManager.EXTRA_DEVICE_ADMIN, admin)
        .putExtra(
          DevicePolicyManager.EXTRA_ADD_EXPLANATION,
          "Prevents Focus Lock from being uninstalled during a focus session. It cannot erase or lock your phone."
        )
      appContext.throwingActivity.startActivity(intent)
    }

    Function("removeDeviceAdmin") {
      if (FocusStore.remainingMs(context) > 0L) {
        throw FocusLockException("Device admin cannot be turned off during a session.")
      }
      policyManager.removeActiveAdmin(admin)
    }

    Function("openAutostartSettings") {
      // The first screen that exists on this phone wins.
      val opened = FocusDevice.autostartScreens().any {
        runCatching { launch(Intent().setComponent(it)) }.isSuccess
      }
      if (!opened) launch(appDetailsIntent())
      Unit
    }

    Function("openAppSettings") {
      launch(appDetailsIntent())
    }

    // Shows Android's own "allow this app to run in the background" question.
    // When it is already allowed, opens the app's settings page instead.
    Function("requestUnrestrictedBattery") {
      val ask = Intent(
        Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,
        Uri.fromParts("package", context.packageName, null)
      )
      if (FocusDevice.isBatteryUnrestricted(context) || runCatching { launch(ask) }.isFailure) {
        launch(appDetailsIntent())
      }
      Unit
    }

    Function("confirmSetupStep") { step: String ->
      FocusStore.confirmStep(context, step)
    }
  }

  private fun launch(intent: Intent) {
    context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
  }

  private fun appDetailsIntent() = Intent(
    Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
    Uri.fromParts("package", context.packageName, null)
  )

  private fun isAccessibilityEnabled(): Boolean {
    val enabled = Settings.Secure.getString(
      context.contentResolver,
      Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES
    ) ?: return false
    val ours = ComponentName(context, FocusAccessibilityService::class.java)
    return enabled.split(':').any { ComponentName.unflattenFromString(it) == ours }
  }

  /** Keeps the app out of the recent apps list during a session, so it cannot be swiped away. */
  private fun hideFromRecents(hidden: Boolean) {
    val activityManager = context.getSystemService(ActivityManager::class.java)
    activityManager.appTasks.forEach { runCatching { it.setExcludeFromRecents(hidden) } }
  }
}
