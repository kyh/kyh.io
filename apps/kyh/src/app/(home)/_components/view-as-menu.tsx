"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";

import { AnimateSection } from "#/components/animate-text.tsx";
import {
  BotIcon,
  ChatGPTIcon,
  ClaudeIcon,
  MarkdownIcon,
  TerminalIcon,
  TextIcon,
} from "#/components/icons.tsx";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "#/components/menu.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "#/components/tooltip.tsx";

const iconButtonClassName =
  "inline-flex -m-1 p-1 rounded-sm text-foreground-faded transition-colors duration-150 hover:text-foreground-highlighted hover:bg-background-hover";

const COMMAND = "npx kyh";

const getPromptUrl = (baseURL: string, url: string) =>
  `${baseURL}?q=${encodeURIComponent(
    `I'm looking at the website of Kaiyu Hsu: ${url}.
Help me understand their background, experience, and work. Be ready to answer questions about their projects, provide insights, or help with similar work.
  `,
  )}`;

export const ViewAsMenu = () => {
  const [copied, setCopied] = useState(false);

  const handleCopyCommand = async () => {
    try {
      await navigator.clipboard.writeText(COMMAND);
      setCopied(true);
      setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch (error) {
      console.error("Failed to copy command:", error);
    }
  };

  const chatGPTUrl = getPromptUrl("https://chatgpt.com", "https://kyh.io");
  const claudeUrl = getPromptUrl("https://claude.ai/new", "https://kyh.io");

  return (
    <div className="flex h-4 items-center gap-2">
      <Tooltip>
        <AnimateSection delay={0.1}>
          <TooltipTrigger
            render={
              <Link className={iconButtonClassName} aria-label="Speed read" href="/rsvp">
                <TextIcon />
              </Link>
            }
          />
        </AnimateSection>
        <TooltipContent>Speed read</TooltipContent>
      </Tooltip>
      <Tooltip>
        <AnimateSection delay={0.15}>
          <TooltipTrigger
            className={iconButtonClassName}
            aria-label="Open with CLI"
            onClick={() => {
              void handleCopyCommand();
            }}
          >
            <TerminalIcon />
          </TooltipTrigger>
        </AnimateSection>
        <TooltipContent>
          <AnimatePresence mode="wait">
            {copied ? (
              <motion.div
                key="copied"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                transition={{ duration: 0.13, ease: "easeOut" }}
              >
                <span>Copied:</span>
                <code className="rounded border border-[color-mix(in_srgb,var(--border-color)_50%,transparent)] bg-[color-mix(in_srgb,var(--bg-color)_20%,transparent)] px-1.5 font-mono text-2xs">
                  {COMMAND}
                </code>
              </motion.div>
            ) : (
              <motion.div
                key="default"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                transition={{ duration: 0.13, ease: "easeOut" }}
              >
                Open as CLI
              </motion.div>
            )}
          </AnimatePresence>
        </TooltipContent>
      </Tooltip>
      <Tooltip>
        <AnimateSection delay={0.2}>
          <TooltipTrigger
            render={
              <a
                className={iconButtonClassName}
                aria-label="View as Markdown"
                href="/markdown"
                target="_blank"
                rel="noopener noreferrer"
              >
                <MarkdownIcon />
              </a>
            }
          />
        </AnimateSection>
        <TooltipContent>View as Markdown</TooltipContent>
      </Tooltip>
      <Menu>
        <AnimateSection delay={0.25}>
          <MenuTrigger className={iconButtonClassName} aria-label="Open in AI">
            <BotIcon />
          </MenuTrigger>
        </AnimateSection>
        <MenuContent>
          <MenuItem
            render={
              <a href={chatGPTUrl} target="_blank" rel="noopener noreferrer">
                <ChatGPTIcon />
                ChatGPT
              </a>
            }
          />
          <MenuItem
            render={
              <a href={claudeUrl} target="_blank" rel="noopener noreferrer">
                <ClaudeIcon />
                Claude
              </a>
            }
          />
        </MenuContent>
      </Menu>
    </div>
  );
};
