import { Text, VStack, HStack, Spacer } from "@expo/ui/swift-ui";
import { containerBackground, font, foregroundStyle } from "@expo/ui/swift-ui/modifiers";
import { createWidget } from "expo-widgets";
import { PlatformColor } from "react-native";

// Bookfellow's widget: reading volume and consistency at a glance.
// Props are sent by the app whenever your log changes (see App.js), with entries scheduled for each midnight.
const PagewellWidget = (props, environment) => {
  "widget";
  const green = "#24806a";
  const muted = PlatformColor("secondaryLabel");
  const family = environment.widgetFamily;
  const pages = props.weekPages || 0;
  const days = props.weekDays || 0;
  const of = props.daysSoFar || 7;
  const streak = props.streak || 0;
  const pagesText = pages.toLocaleString();
  const streakText = streak ? streak + "-day streak" : "No streak yet";

  if (family === "accessoryInline") {
    return <Text>{pagesText} pages this week · {days}/{of} days</Text>;
  }
  if (family === "accessoryCircular") {
    return (
      <VStack spacing={0}>
        <Text modifiers={[font({ size: 18, weight: "bold" })]}>{days}/{of}</Text>
        <Text modifiers={[font({ size: 10 })]}>days</Text>
      </VStack>
    );
  }
  if (family === "accessoryRectangular") {
    return (
      <VStack alignment="leading" spacing={1}>
        <Text modifiers={[font({ size: 13, weight: "semibold" })]}>Bookfellow</Text>
        <Text modifiers={[font({ size: 13 })]}>{pagesText} pages this week</Text>
        <Text modifiers={[font({ size: 12 })]}>Read {days} of {of} days · {streakText}</Text>
      </VStack>
    );
  }

  const week = (
    <VStack alignment="leading" spacing={2}>
      <Text modifiers={[font({ size: 11, weight: "semibold" }), foregroundStyle(green)]}>THIS WEEK</Text>
      <Text modifiers={[font({ size: 34, weight: "bold", design: "rounded" })]}>{pagesText}</Text>
      <Text modifiers={[font({ size: 12 }), foregroundStyle(muted)]}>pages</Text>
      <Spacer />
      <Text modifiers={[font({ size: 13, weight: "semibold" })]}>Read {days} of {of} days</Text>
      <Text modifiers={[font({ size: 12 }), foregroundStyle(muted)]}>{streakText}</Text>
    </VStack>
  );

  if (family === "systemMedium" || family === "systemLarge") {
    return (
      <HStack alignment="top" spacing={16} modifiers={[containerBackground(PlatformColor("systemBackground"), "widget")]}>
        {week}
        <VStack alignment="leading" spacing={3}>
          <Text modifiers={[font({ size: 11, weight: "semibold" }), foregroundStyle(green)]}>TODAY</Text>
          <Text modifiers={[font({ size: 22, weight: "bold", design: "rounded" })]}>{(props.todayPages || 0).toLocaleString()} pages</Text>
          <Spacer />
          {props.book ? <Text modifiers={[font({ size: 13, weight: "semibold" })]}>{props.book}</Text> : <Text modifiers={[font({ size: 13 }), foregroundStyle(muted)]}>Nothing on the go</Text>}
          {props.book ? <Text modifiers={[font({ size: 12 }), foregroundStyle(muted)]}>{props.bookPct || 0}% through</Text> : null}
        </VStack>
        <Spacer />
      </HStack>
    );
  }

  return <VStack alignment="leading" modifiers={[containerBackground(PlatformColor("systemBackground"), "widget")]}>{week}</VStack>;
};

export default createWidget("PagewellWidget", PagewellWidget, { weekPages: 0, weekDays: 0, daysSoFar: 7, streak: 0, todayPages: 0, book: "", bookPct: 0 });
