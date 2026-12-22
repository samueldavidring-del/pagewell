import { useCallback, useEffect, useRef, useState } from "react";
import { BackHandler, KeyboardAvoidingView, Linking, Modal, Platform, StyleSheet, Text, Pressable, View, useColorScheme } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import PagewellWidget from "./widgets/PagewellWidget";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { WebView } from "react-native-webview";
import * as Haptics from "expo-haptics";
import * as Notifications from "expo-notifications";
import * as Sharing from "expo-sharing";
import * as StoreReview from "expo-store-review";
import * as QuickActions from "expo-quick-actions";
import { File, Paths } from "expo-file-system";
import WEB from "./web-bundle";

// The web app ships inside the app; it runs as if it were served from the Pagewell site,
// so sign-in and saved data work exactly as they do on the web.
const SITE = "https://samueldavidring-del.github.io/pagewell/";
const BG = { light: "#f4f6f8", dark: "#12161d" };
const ANDROID = Platform.OS === "android";
const SETTINGS_APP = ANDROID ? "your phone's Settings app (Apps → Pagewell)" : "the iPhone Settings app";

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
  // Android shows notifications in channels; it only asks for permission once a channel exists
  if (ANDROID) await Notifications.setNotificationChannelAsync("reminders", { name: "Evening reminder", importance: Notifications.AndroidImportance.DEFAULT });
  let perm = await Notifications.getPermissionsAsync();
  if (!perm.granted && perm.canAskAgain !== false) perm = await Notifications.requestPermissionsAsync();
  if (!perm.granted) return { ok: false, text: "Notifications are turned off for Pagewell. Turn them on in " + SETTINGS_APP + ", then try again." };
  const [h, m] = String(time || "20:30").split(":").map(Number);
  const hour = Number.isFinite(h) ? h : 20, minute = Number.isFinite(m) ? m : 30;
  await Notifications.scheduleNotificationAsync({
    content: { ...reminderText(books), data: { tab: "log" } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute, ...(ANDROID ? { channelId: "reminders" } : {}) }
  });
  const shown = new Date(2000, 0, 1, hour, minute).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  return { ok: true, text: "You'll get a reminder every day at " + shown + ". Tapping it opens the Today tab." };
}

// Long-press the app icon: one action per book being read (up to 4), then "Start a book" if there's room.
const ICON = { audio: "symbol:headphones", kindle: "symbol:ipad", print: "symbol:book" };
function setQuickActions(books) {
  const items = (books || []).slice(0, 4).map(b => ({
    id: "book-" + b.id, title: String(b.title || "Your book"), subtitle: b.sub || "Log today's reading",
    ...(ANDROID ? {} : { icon: ICON[b.format] || ICON.print }), params: { book: String(b.id) }
  }));
  if (items.length < 4) items.push({ id: "start", title: "Start a book", ...(ANDROID ? {} : { icon: "symbol:plus" }), params: { start: true } });
  return QuickActions.setItems(items);
}

async function shareFile(filename, content) {
  const safe = String(filename || "pagewell-backup.json").replace(/[^\w.-]+/g, "-");
  const file = new File(Paths.cache, safe);
  if (file.exists) file.delete();
  file.create();
  await file.write(String(content || ""));
  await Sharing.shareAsync(file.uri, { mimeType: "application/json", UTI: "public.json", dialogTitle: "Save your Pagewell backup" });
}

// a picture made by the web app (base64 JPEG), handed to the share sheet
async function shareImage(filename, data) {
  const file = new File(Paths.cache, String(filename || "pagewell.jpg").replace(/[^\w.-]+/g, "-"));
  if (file.exists) file.delete();
  file.create();
  await file.write(Uint8Array.from(atob(String(data || "")), c => c.charCodeAt(0)));
  await Sharing.shareAsync(file.uri, { mimeType: "image/jpeg", UTI: "public.jpeg", dialogTitle: "Share from Pagewell" });
}

const isAppPage = url => {
  const u = String(url || "").split("#")[0];
  return u === SITE || u === SITE + "index.html" || u === "about:blank" || u.startsWith("about:") || u.startsWith("data:") || u.startsWith("blob:");
};

// ISBN barcodes on books are EAN-13 starting 978 or 979
const isIsbn = s => /^97[89]\d{10}$/.test(String(s || ""));

function Scanner({ visible, onDone }) {
  const [perm, requestPerm] = useCameraPermissions();
  const done = useRef(false);
  useEffect(() => { if (visible) { done.current = false; if (perm && !perm.granted && perm.canAskAgain) requestPerm(); } }, [visible, perm, requestPerm]);
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={() => onDone(null)}>
      <View style={styles.scanWrap}>
        {perm && perm.granted ? (
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ["ean13"] }}
            onBarcodeScanned={r => {
              if (done.current || !isIsbn(r.data)) return;
              done.current = true;
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
              onDone(r.data);
            }}
          />
        ) : (
          <View style={styles.center}>
            <Text style={[styles.h, { color: "#fff" }]}>Camera access needed</Text>
            <Text style={[styles.p, { color: "#ddd" }]}>Pagewell uses the camera only to read the barcode on a book. You can allow it in {ANDROID ? SETTINGS_APP : "the iPhone Settings app under Pagewell"}.</Text>
            {perm && perm.canAskAgain ? <Pressable style={styles.btn} onPress={requestPerm}><Text style={styles.btnText}>Allow camera</Text></Pressable> : null}
          </View>
        )}
        <View style={styles.scanFrame} pointerEvents="none" />
        <View style={styles.scanBar}>
          <Text style={styles.scanHint}>Point at the barcode on the back of the book</Text>
          <Pressable style={[styles.btn, { backgroundColor: "rgba(255,255,255,.18)" }]} onPress={() => onDone(null)}><Text style={styles.btnText}>Cancel</Text></Pressable>
        </View>
      </View>
    </Modal>
  );
}

function Main() {
  const web = useRef(null);
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const [failed, setFailed] = useState(false);
  const [scanning, setScanning] = useState(false);
  // a call into the web app made before the page has loaded waits here until it has
  const pending = useRef(null);
  const loaded = useRef(false);

  const run = useCallback(js => { if (web.current) web.current.injectJavaScript(js + "; true;"); }, []);
  const callWeb = useCallback((method, arg) => {
    const js = `window.pagewellNative && window.pagewellNative.${method}(${arg === undefined ? "" : JSON.stringify(arg)})`;
    if (loaded.current) run(js); else pending.current = js;
  }, [run]);
  const openTab = useCallback(tab => callWeb("openTab", tab), [callWeb]);

  // quick actions: tapping a book opens its log entry; "Start a book" opens the add form
  const onQuickAction = useCallback(a => {
    const p = (a && a.params) || {};
    if (p.book) callWeb("logBook", String(p.book));
    else if (p.start) callWeb("startBook");
  }, [callWeb]);
  useEffect(() => {
    const sub = QuickActions.addListener(onQuickAction);
    // an action that cold-started the app arrived before this listener existed; collect it once
    let first = null;
    try { first = globalThis.expo?.modules?.ExpoQuickActions?.takeInitial?.() ?? null; } catch {}
    if (first) onQuickAction(first);
    return () => sub.remove();
  }, [onQuickAction]);

  // tapping the evening reminder opens the Today tab, whether the app was closed or not
  useEffect(() => {
    Notifications.getLastNotificationResponseAsync().then(r => { if (r) openTab((r.notification.request.content.data || {}).tab || "log"); }).catch(() => {});
    const sub = Notifications.addNotificationResponseReceivedListener(r => openTab((r.notification.request.content.data || {}).tab || "log"));
    return () => sub.remove();
  }, [openTab]);

  useEffect(() => {
    if (!ANDROID) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (!web.current || failed) return false;
      run(`window.pagewellNative && window.pagewellNative.back ? window.pagewellNative.back() : window.ReactNativeWebView.postMessage('{"type":"exit"}')`);
      return true;
    });
    return () => sub.remove();
  }, [run, failed]);

  const onMessage = useCallback(async e => {
    let msg; try { msg = JSON.parse(e.nativeEvent.data); } catch { return; }
    if (msg.type === "haptic") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    else if (msg.type === "share") shareFile(msg.filename, msg.content).catch(() => run(`window.pagewellNative && window.pagewellNative.status("Couldn't open the share sheet. Try Copy backup instead.")`));
    else if (msg.type === "shareImage") shareImage(msg.filename, msg.data).catch(() => run(`window.pagewellNative && window.pagewellNative.shareFailed()`));
    else if (msg.type === "scan") setScanning(true);
    else if (msg.type === "review") {
      try { if (await StoreReview.hasAction()) await StoreReview.requestReview(); } catch {}
    }
    else if (msg.type === "quickActions") setQuickActions(msg.books).catch(() => {});
    else if (msg.type === "widget") {
      try {
        const entries = (msg.timeline || []).map(e => ({ date: new Date(e.date), props: e.props })).filter(e => !isNaN(e.date));
        if (ANDROID) {
          const now = new Date();
          if (entries.length) PagewellWidget.updateSnapshot({ ...entries[0].props, updated: now.toLocaleDateString([], { weekday: "short" }) + " " + now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) });
        }
        else if (entries.length) PagewellWidget.updateTimeline(entries);
      } catch {}
    }
    else if (msg.type === "exit") BackHandler.exitApp();
    else if (msg.type === "reminder") {
      try { const r = await scheduleReminder(msg); run(`window.pagewellNative && window.pagewellNative.reminderResult(${r.ok}, ${JSON.stringify(r.text)})`); }
      catch { run(`window.pagewellNative && window.pagewellNative.reminderResult(false, "Couldn't set the reminder. Try again.")`); }
    }
  }, [run]);

  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: BG[scheme] }]} edges={ANDROID ? ["top", "left", "right", "bottom"] : ["top", "left", "right"]}>
      <KeyboardAvoidingView style={styles.fill} behavior={ANDROID ? "padding" : undefined} enabled={ANDROID}>
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />
      <Scanner visible={scanning} onDone={isbn => { setScanning(false); if (isbn) run(`window.pagewellNative && window.pagewellNative.scanned(${JSON.stringify(isbn)})`); }} />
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
          onLoadStart={() => { loaded.current = false; }}
          onLoadEnd={() => { loaded.current = true; if (pending.current) { run(pending.current); pending.current = null; } }}
          onContentProcessDidTerminate={() => web.current && web.current.reload()}
          onRenderProcessGone={() => web.current && web.current.reload()}
          onError={() => setFailed(true)}
          overScrollMode="never"
          textZoom={100}
          setBuiltInZoomControls={false}
        />
      )}
      </KeyboardAvoidingView>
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
  btnText: { color: "#fff", fontWeight: "600", fontSize: 15 },
  scanWrap: { flex: 1, backgroundColor: "#000" },
  scanFrame: { position: "absolute", left: "10%", right: "10%", top: "38%", height: 140, borderWidth: 3, borderColor: "rgba(255,255,255,.9)", borderRadius: 14 },
  scanBar: { position: "absolute", left: 0, right: 0, bottom: 0, paddingTop: 18, paddingBottom: 48, paddingHorizontal: 24, alignItems: "center", gap: 14, backgroundColor: "rgba(0,0,0,.55)" },
  scanHint: { color: "#fff", fontSize: 16, fontWeight: "500", textAlign: "center" }
});
