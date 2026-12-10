const { withAndroidManifest, AndroidConfig } = require("@expo/config-plugins");

/**
 * Lets the app icon change on Android without breaking links into the app.
 *
 * expo-dynamic-app-icon adds one launcher `activity-alias` per alternate
 * icon, disabled, and out of the box it switches icons by enabling an alias
 * and disabling MainActivity itself. MainActivity holds every link filter
 * (your scheme, your universal links, share-sheet intents), so disabling it
 * stops all of them. This plugin moves the launcher entry off MainActivity:
 * MainActivity keeps its link filters and loses MAIN/LAUNCHER, and a
 * `MainActivityDefault` alias with the app's own icon takes it, enabled. The
 * patched native module then only ever enables one alias and disables the
 * others.
 *
 * List it BEFORE expo-dynamic-app-icon in app.json: a plugin listed earlier
 * runs later, so this one sees the aliases that plugin added.
 */
const DEFAULT_ALIAS_SUFFIX = "Default";

function isLauncherFilter(filter) {
  const actions = (filter.action || []).map((action) => action.$ && action.$["android:name"]);
  const categories = (filter.category || []).map((category) => category.$ && category.$["android:name"]);
  return actions.includes("android.intent.action.MAIN") && categories.includes("android.intent.category.LAUNCHER");
}

module.exports = function withLauncherAlias(config) {
  return withAndroidManifest(config, (config) => {
    const pkg = config.android && config.android.package;
    if (!pkg) return config;
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(config.modResults);
    const mainActivity = AndroidConfig.Manifest.getMainActivityOrThrow(config.modResults);
    mainActivity["intent-filter"] = (mainActivity["intent-filter"] || []).filter((filter) => !isLauncherFilter(filter));

    const defaultName = `${pkg}.MainActivity${DEFAULT_ALIAS_SUFFIX}`;
    const aliases = (app["activity-alias"] || []).filter((alias) => alias.$["android:name"] !== defaultName);
    app["activity-alias"] = [
      {
        $: {
          "android:name": defaultName,
          "android:enabled": "true",
          "android:exported": "true",
          "android:icon": "@mipmap/ic_launcher",
          "android:roundIcon": "@mipmap/ic_launcher_round",
          "android:targetActivity": ".MainActivity",
        },
        "intent-filter": [
          {
            action: [{ $: { "android:name": "android.intent.action.MAIN" } }],
            category: [{ $: { "android:name": "android.intent.category.LAUNCHER" } }],
          },
        ],
      },
      ...aliases,
    ];
    return config;
  });
};
