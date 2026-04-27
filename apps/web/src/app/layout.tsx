import type { Metadata } from "next";
import {
  ColorSchemeScript,
  mantineHtmlProps,
} from "@mantine/core";

import "./globals.css";
import "@syousetu/narrative-views/styles.css";
import "@mantine/core/styles.css";
import "@mantine/notifications/styles.css";
import "@mantine/dates/styles.css";
import "@mantine/code-highlight/styles.css";
import "@mantine/charts/styles.css";
import "@mantine/carousel/styles.css";
import "@mantine/dropzone/styles.css";
import "@mantine/spotlight/styles.css";
import "@mantine/tiptap/styles.css";
import "@/styles/mantine.css";
import "@/styles/variables.css";
import "@/styles/editor.css";
import "@/styles/narrative.css";
import "./globals.css";
import "@/styles/interaction.css";

import { AppProviders } from "@/components/ui/AppProviders/AppProviders";

export const metadata: Metadata = {
  title: {
    default: "Syousetu Studio",
    template: "%s · Syousetu Studio",
  },
  description:
    "A multi-agent long-form narrative studio for outlining, drafting, reviewing, and interactive story experience.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" {...mantineHtmlProps}>
      <head>
        <ColorSchemeScript defaultColorScheme="dark" />
      </head>
      <body>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}