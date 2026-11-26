package expo.modules.focuslock

import android.app.admin.DeviceAdminReceiver
import android.content.Context
import android.content.Intent

class FocusAdminReceiver : DeviceAdminReceiver() {
  override fun onDisableRequested(context: Context, intent: Intent): CharSequence =
    if (FocusStore.remainingMs(context) > 0L) {
      "A focus session is running. Please keep this turned on."
    } else {
      "Turning this off allows Focus Lock to be uninstalled."
    }
}
