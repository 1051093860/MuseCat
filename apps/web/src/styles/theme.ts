import { createTheme } from "@mantine/core";
import { uiTokens } from "./tokens";

export const appTheme = createTheme({
  primaryColor: "violet",
  defaultRadius: "md",
  fontFamily:
    'Inter, "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif',
  headings: {
    fontFamily:
      'Inter, "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif',
  },
  colors: {
    brand: [
      "#f3efff",
      "#e4dbff",
      "#c9b7ff",
      "#ae92ff",
      "#9773fc",
      uiTokens.colors.accent,
      "#6947f0",
      "#5938d2",
      "#4b2fb0",
      "#3f288f",
    ],
  },
});