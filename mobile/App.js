import { useCallback, useEffect, useRef, useState } from "react";
import { Linking, StyleSheet, Text, Pressable, View, useColorScheme } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { WebView } from "react-native-webview";
import * as Haptics from "expo-haptics";
import * as Notifications from "expo-notifications";
import * as Sharing from "expo-sharing";
import { File, Paths } from "expo-file-system";
import WEB from "./web-bundle";

// The web app ships inside the app; it runs as if it were served from the Pagewell site,
// so sign-in and saved data work exactly as they do on the web.
const SITE = "https://samueldavidring-del.github.io/pagewell/";
const BG = { light: "#f4f6f8", dark: "#12161d" };

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false })
});

function reminderText(books) {
  if (!books || !books.length) return { title: "Did you read today?", body: "Log today's reading in Pagewell." };
  if (books.length === 1) return { title: "Where are you in " + books[0] + "?", body: "Tap to log today's reading." };
  return { title: "Log today's reading", body: books.slice(0, 3).join(" · ") + (books.length > 3 ? " and more" : "") };
}

async function scheduleReminder({ on, time, books }) {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!on) return { ok: true, text: "Reminder off." };
  let perm = await Notifications.getPermissionsAsync();
  if (!perm.granted && perm.canAskAgain !== false) perm = await Notifications.requestPermissionsAsync();
  if (!perm.granted) return { ok: false, text: "Notifications are turned off for Pagewell. Turn them on in the iPhone Settings app, then try again." };
  const [h, m] = String(time || "20:30").split(":").map(Number);
  const hour = Number.isFinite(h) ? h : 20, minute = Number.isFinite(m) ? m : 30;
  await Notifications.scheduleNotificationAsync({
    content: { ...reminderText(books), data: { tab: "log" } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute }
  });
  const shown = new Date(2000, 0, 1, hour, minute).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  return { ok: true, text: "You'll get a reminder every day at " + shown + ". Tapping it opens the Today tab." };
}

async function shareFile(filename, content) {
  const safe = String(filename || "pagewell-backup.json").replace(/[^\w.-]+/g, "-");
  const file = new File(Paths.cache, safe);
  if (file.exists) file.delete();
  file.create();
  file.write(String(content || ""));
  await Sharing.shareAsync(file.uri, { mimeType: "application/json", UTI: "public.json", dialogTitle: "Save your Pagewell backup" });
}

const isAppPage = url => {
  const u = String(url || "").split("#")[0];
  return u === SITE || u === SITE + "index.html" || u === "about:blank" || u.startsWith("about:") || u.startsWith("data:") || u.startsWith("blob:");
};

function Main() {
  const web = useRef(null);
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const [failed, setFailed] = useState(false);
  const pendingTab = useRef(null);

  const run = useCallback(js => { if (web.current) web.current.injectJavaScript(js + "; true;"); }, []);
  const openTab = useCallback(tab => {
    pendingTab.current = tab;
    run(`window.pagewellNative && window.pagewellNative.openTab(${JSON.stringify(tab)})`);
  }, [run]);

  // tapping the evening reminder opens the Today tab, whether the app was closed or not
  useEffect(() => {
    Notifications.getLastNotificationResponseAsync().then(r => { if (r) openTab((r.notification.request.content.data || {}).tab || "log"); }).catch(() => {});
    const sub = Notifications.addNotificationResponseReceivedListener(r => openTab((r.notification.request.content.data || {}).tab || "log"));
    return () => sub.remove();
  }, [openTab]);

  const onMessage = useCallback(async e => {
    let msg; try { msg = JSON.parse(e.nativeEvent.data); } catch { return; }
    if (msg.type === "haptic") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    else if (msg.type === "share") shareFile(msg.filename, msg.content).catch(() => run(`window.pagewellNative && window.pagewellNative.status("Couldn't open the share sheet. Try Copy backup instead.")`));
    else if (msg.type === "reminder") {
      try { const r = await scheduleReminder(msg); run(`window.pagewellNative && window.pagewellNative.reminderResult(${r.ok}, ${JSON.stringify(r.text)})`); }
      catch { run(`window.pagewellNative && window.pagewellNative.reminderResult(false, "Couldn't set the reminder. Try again.")`); }
    }
  }, [run]);

  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: BG[scheme] }]} edges={["top", "left", "right"]}>
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />
      {failed ? (
        <View style={styles.center}>
          <Text style={[styles.h, { color: scheme === "dark" ? "#eef0f3" : "#1c2026" }]}>Pagewell couldn't start</Text>
          <Text style={styles.p}>Check your connection, then try again.</Text>
          <Pressable style={styles.btn} onPress={() => { setFailed(false); }}><Text style={styles.btnText}>Try again</Text></Pressable>
        </View>
      ) : (
        <WebView
          ref={web}
          source={{ html: WEB, baseUrl: SITE }}
          originWhitelist={["*"]}
          style={[styles.fill, { backgroundColor: BG[scheme] }]}
          injectedJavaScriptBeforeContentLoaded={"window.PAGEWELL_APP = '1'; true;"}
          onMessage={onMessage}
          setSupportMultipleWindows={false}
          allowsBackForwardNavigationGestures={false}
          allowsLinkPreview={false}
          bounces={false}
          decelerationRate="normal"
          keyboardDisplayRequiresUserAction={false}
          onShouldStartLoadWithRequest={req => {
            if (isAppPage(req.url)) return true;
            if (/^(https?|mailto):/i.test(req.url)) Linking.openURL(req.url).catch(() => {});
            return false;
          }}
          onLoadEnd={() => { if (pendingTab.current) run(`window.pagewellNative && window.pagewellNative.openTab(${JSON.stringify(pendingTab.current)})`); }}
          onContentProcessDidTerminate={() => web.current && web.current.reload()}
          onError={() => setFailed(true)}
        />
      )}
    </SafeAreaView>
  );
}

export default function App() {
  return <SafeAreaProvider><Main /></SafeAreaProvider>;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 12 },
  h: { fontSize: 20, fontWeight: "600" },
  p: { fontSize: 15, color: "#5b6472", textAlign: "center" },
  btn: { backgroundColor: "#24806a", paddingHorizontal: 18, paddingVertical: 10, borderRadius: 10 },
  btnText: { color: "#fff", fontWeight: "600", fontSize: 15 }
});
