![Focus Lock: Less distraction. More focus. Better habits.](assets/readme/banner.png)

[![Download Focus Lock APK](assets/readme/download.png)](release/FocusLock.apk?raw=true)

**[Features](#-features)** &nbsp;•&nbsp; **[Install](#-install)** &nbsp;•&nbsp; **[Setup](#-first-time-setup)** &nbsp;•&nbsp; **[Privacy](#-privacy)** &nbsp;•&nbsp; **[Permissions](#-permissions)** &nbsp;•&nbsp; **[Help](#-help)**

---

## 💡 Why Focus Lock

You pick up your phone for one quick thing and end up scrolling Reels. Focus Lock stops that.

**Choose the apps. Choose the time. Press start.** Until the time is up, those apps stay closed.

> [!IMPORTANT]
> There is **no pause button and no stop button**. That is the whole point.

---

## ✨ Features

| | Feature | What you get |
|:-:|---|---|
| ⏱️ | **Focus sessions** | From 2 minutes to 4 hours, with quick buttons for 2m, 5m, 25m, 1h and 2h |
| 📱 | **Choose any app** | Search your installed apps and tick the ones to lock. Your choice is remembered |
| 🔒 | **Strict locking** | No pause, no stop, and uninstalling is blocked |
| 🌐 | **Website blocking** | Locked social sites are blocked in the browser too |
| 🛡️ | **Lock screen** | Shows the blocked app, time remaining, end time and today's blocked count |
| 📊 | **Dashboard** | Screen time per app for the last 7 days, focus time and sessions |
| 🏆 | **Achievements** | Earn badges and build daily streaks |
| 📞 | **Always reachable** | Calls, SMS, home screen, keyboard and Settings can never be locked |

Facebook, Messenger and Instagram are selected by default.

### 🔐 Hard to get around

- Opening a locked app sends you straight back to the home screen.
- Locking Facebook, Messenger, Instagram, YouTube or TikTok also blocks its website in **Chrome, Brave and Edge**.
- While one of those five is locked, **other browsers are blocked completely**.
- Settings pages that could switch off, force stop or uninstall Focus Lock are closed during a session.
- Changing the phone's date or time does not affect the timer.
- The session continues after a restart.
- Apps opened in split screen or floating windows are checked too.

---

## 🏆 Achievements

Only completed sessions count.

| Badge | How to earn it |
|---|---|
| 🥉 **Starter · Focused** | 1 and 5 hours of focus in total |
| 🥈 **Committed · Deep Worker** | 10 and 25 hours |
| 🥇 **Disciplined · Master** | 50 and 100 hours |
| 💎 **Elite · Legend** | 250 and 500 hours |
| 🚀 **First Step** | Complete your first session |
| 🤿 **Deep Dive** | Finish a single 2 hour session |
| 🔥 **On a Roll · Unstoppable · Iron Habit** | 3, 7 and 30 days in a row, with at least 25 minutes each day |

---

## 📥 Install

1. On your Android phone, **[download the APK](release/FocusLock.apk?raw=true)**.
2. Open the downloaded file and tap **Install**.
3. If Android asks, allow your browser or file manager to install unknown apps.

> [!NOTE]
> Android shows this warning for every app installed from outside the Play Store.

**Requires** Android 7.0 or newer.

---

## 🔧 First-time setup

Open the app and go to the **Settings** tab.

| # | Turn on | Used for | What to do |
|:-:|---|---|---|
| 1 | **Accessibility** | Locking *(required)* | Find Focus Lock under installed or downloaded apps and switch it on |
| 2 | **Device admin** | Locking *(required)* | Tap **Activate** |
| 3 | **Usage access** | Screen time dashboard | Allow Focus Lock |
| 4 | **Unrestricted battery** | Keeping the lock running | Tap **Allow** |
| 5 | **Autostart** | Resuming after a restart | Appears only on brands that have this switch |

> [!TIP]
> **Permission greyed out?** Open the app info page, tap **⋮** and choose **Allow restricted settings**.
>
> If the app cannot tell whether Autostart or the battery setting is on, check it yourself and tap **Mark as done**.

---

## 🚀 How to use

1. On the **Focus** tab, choose how long to focus.
2. Tap **Edit** or **Add** to choose the apps to lock.
3. Tap **Start focus session** and confirm.
4. Get to work. Your apps open normally again when the timer ends.

> [!TIP]
> Try a **2 minute** session first to make sure everything works on your phone.

---

## 🔒 Privacy

**Your data stays yours.**

| | Promise |
|:-:|---|
| ✅ | **Works offline.** The app has no internet permission, so it cannot send data anywhere |
| ✅ | **Collects nothing.** No account, no sign-up, no ads, no analytics |
| ✅ | **Deletes nothing of yours.** Photos, files, messages, contacts and accounts are never changed |
| ✅ | **Stored only on your phone.** Uninstalling removes it all |
| ✅ | **No cloud backup** of the app's data |

**What is saved on your phone:** your selected apps, the running timer, setup choices, daily focus history (focus minutes, sessions and blocked attempts), totals and streaks. The app removes daily history older than 60 days.

> [!NOTE]
> One thing does use the network: when a locked website is detected, the app asks **your browser** to open google.com.

---

## 🔑 Permissions

| Permission | Why it is needed | Good to know |
|---|---|---|
| **Accessibility** | See which app or website is open during a session, and close locked ones | Screen content is never saved or sent. Outside a session the screen is not examined |
| **Device admin** | Prevent uninstalling during a session | Cannot erase, lock or reset your phone |
| **Usage access** | Show screen time per app | Figures are calculated when shown |
| **Ignore battery optimisation** | Keep running in the background | Used for nothing else |

🚫 **Never requested:** internet, storage, camera, microphone, location, contacts, SMS or phone.

---

## 🧠 How it works

| Part | Role |
|---|---|
| **Accessibility service** | During a session, checks which app is on screen. A locked app sends you home and shows the lock screen |
| **Browser check** | Reads the address bar in Chrome, Brave and Edge, and moves away from locked websites |
| **Timer** | Uses the phone's internal clock rather than the date and time, and saves progress every few seconds |
| **Device admin** | Stops Android from uninstalling the app while it is active. Requests no device policies |
| **Usage records** | Android's own records are added up to show screen time |

Built with **React Native (Expo)**, **TypeScript** and a native Android module in **Kotlin**.

---

## 🚧 Limitations

No app can make a lock impossible to bypass without control of the whole device.

- **Safe Mode** disables the lock, and a **factory reset** removes it.
- Other users, work profiles, Second Space and Private Space are not covered.
- Notifications from locked apps still arrive, but tapping them does not open the app.
- Web pages opened inside other apps are not checked.
- Time while the phone is switched off does not count towards a session.
- Some phones close background apps aggressively, so complete the battery and Autostart steps.
- Tested on a Xiaomi (HyperOS) phone. Other brands are supported but not yet tested.

---

## 🆘 Help

| Problem | Fix |
|---|---|
| Locked apps still open | Turn Accessibility off and on again |
| Lock stops after a while or after a restart | Allow unrestricted battery use and Autostart |
| Accessibility turned off after an update | Turn it on again in your phone's settings |
| A Settings page closes during a session | This is intended for pages that mention Focus Lock |
| Dashboard shows no screen time | Allow Usage access |
| Earlier days are empty | Android may have deleted older usage records |

### Uninstall

1. Wait for the current session to end.
2. In the app, open **Settings → Uninstall Focus Lock** to turn off device admin.
3. Uninstall it like any other app.

> [!WARNING]
> **Emergency only:** restart the phone in Safe Mode, turn off the Focus Lock device admin in your phone's settings, then uninstall.

---

## ✔️ Verify your download

| Item | Value |
|---|---|
| Version | 1.5.1 |
| SHA-256 | `936AA332ED9DC5EAEADE76E39D82F206D044AEDE573076951C08FBB259B8C4C7` |
| Signing | Android standard debug key |

The debug key is not unique to this project, so download Focus Lock only from this repository and compare the checksum.

---

## 👩‍💻 For developers

Want to build it yourself? See the **[build guide](docs/BUILD.md)**.

**Stay focused. Your time is worth it.** 🎯
