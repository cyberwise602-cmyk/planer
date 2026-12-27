/**
 * Capacitor Native Packaging Configuration for MY 2027 (Android APK / iOS App).
 *
 * Ready to use once `@capacitor/core`, `@capacitor/cli`, `@capacitor/android`,
 * `@capacitor/ios`, and `@capacitor/local-notifications` are installed.
 * See README.md for build instructions.
 */
const config = {
  appId: "app.my2027.planner",
  appName: "MY 2027",
  webDir: "out",
  bundledWebRuntime: false,
  server: {
    androidScheme: "https",
    iosScheme: "https",
  },
  plugins: {
    LocalNotifications: {
      smallIcon: "ic_stat_icon_config_sample",
      iconColor: "#B83F63",
    },
    SplashScreen: {
      launchAutoHide: true,
      backgroundColor: "#FFF9F8",
      androidScaleType: "CENTER_CROP",
      showSpinner: false,
    },
    StatusBar: {
      style: "DARK",
      backgroundColor: "#FFF9F8",
    },
  },
};

export default config;
