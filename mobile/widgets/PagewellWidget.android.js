import { Column, Row, Text, Spacer, LinearProgressIndicator } from "@expo/ui/jetpack-compose";
import { background, cornerRadius, fillMaxSize, fillMaxHeight, fillMaxWidth, height, paddingAll, width } from "@expo/ui/jetpack-compose/modifiers";
import { createWidget } from "expo-widgets";

// Pagewell's Android home-screen widget: this week's reading, your streak and your current book.
// Android widgets can't schedule future entries the way iPhone widgets do, so the app sends a fresh
// snapshot whenever your log changes or the app opens, and the widget says when it was last updated.
const PagewellWidget = (props, environment) => {
  "widget";
  const dark = environment.colorScheme === "dark";
  const green = dark ? "#5cc4a6" : "#24806a";
  const ink = dark ? "#eef0f3" : "#1c2026";
  const muted = dark ? "#9aa3af" : "#5b6472";
  const bg = dark ? "#1b2129" : "#ffffff";
  const track = dark ? "#2c343f" : "#e3e8ec";
  const pages = props.weekPages || 0;
  const days = props.weekDays || 0;
  const of = props.daysSoFar || 7;
  const streak = props.streak || 0;
  const pct = Math.max(0, Math.min(100, props.bookPct || 0));

  return (
    <Row verticalAlignment="top" modifiers={[fillMaxSize(), background(bg), cornerRadius(22), paddingAll(16)]}>
      <Column horizontalAlignment="start" modifiers={[fillMaxHeight()]}>
        <Text color={green} style={{ fontSize: 11, fontWeight: "700" }}>THIS WEEK</Text>
        <Text color={ink} style={{ fontSize: 32, fontWeight: "700" }}>{pages.toLocaleString()}</Text>
        <Text color={muted} style={{ fontSize: 12 }}>pages</Text>
        <Spacer modifiers={[height(8)]} />
        <Text color={ink} style={{ fontSize: 13, fontWeight: "600" }}>Read {days} of {of} days</Text>
        <Text color={muted} style={{ fontSize: 12 }}>{streak ? streak + "-day streak" : "No streak yet"}</Text>
      </Column>
      <Spacer modifiers={[width(18)]} />
      <Column horizontalAlignment="start" modifiers={[fillMaxWidth(), fillMaxHeight()]}>
        <Text color={green} style={{ fontSize: 11, fontWeight: "700" }}>READING</Text>
        {props.book ? <Text color={ink} maxLines={2} style={{ fontSize: 15, fontWeight: "700" }}>{props.book}</Text> : <Text color={muted} style={{ fontSize: 14 }}>Nothing on the go</Text>}
        {props.book ? <Spacer modifiers={[height(6)]} /> : null}
        {props.book ? <LinearProgressIndicator progress={pct / 100} color={green} trackColor={track} modifiers={[fillMaxWidth(), height(6)]} /> : null}
        {props.book ? <Text color={muted} style={{ fontSize: 12 }}>{pct}% through</Text> : null}
        <Spacer modifiers={[height(8)]} />
        {props.updated ? <Text color={muted} style={{ fontSize: 11 }}>Updated {props.updated}</Text> : null}
      </Column>
    </Row>
  );
};

export default createWidget("PagewellWidget", PagewellWidget, { weekPages: 0, weekDays: 0, daysSoFar: 7, streak: 0, todayPages: 0, book: "", bookPct: 0, updated: "" });
