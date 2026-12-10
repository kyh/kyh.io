# New Mac Setup Guide

## Install Homebrew

```
/bin/bash -c "$(curl -fsSL
https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

### Essential formulas

- `brew install git gh zsh-autosuggestions zsh-syntax-highlighting fzf zoxide bat eza duti`
- `brew install fnm uv`
- `fnm install --lts && fnm default lts-latest` (node via fnm — do not `brew install node`)
- `brew install ffmpeg turso`
- `brew install claude-code codex`

## Applications

One Homebrew command for the core apps: [whatshouldiinstall.com](https://whatshouldiinstall.com/?apps=raycast,google-chrome,zed,claude,cleanshot,chatgpt,spotify,figma)

- Editors: Zed
- Dev Tools: Claude, Codex, Android Studio, Xcode
- Browsers: Chrome
- Design: Figma
- Productivity: Raycast, CleanShot X, Screen Studio
- Communication: Slack, Discord, Linear, Zoom
- Entertainment: Spotify

## Shell Setup

- [oh-my-zsh](https://ohmyz.sh/)

## Global npm packages

- `npm i -g vercel eas-cli opensrc agent-browser`

## Config to transfer

- src/zsh/.zshrc -> ~/.zshrc
- src/zed/\* -> ~/.config/zed/

## Claude / Codex skills

Skills, agents, MCP, and global instructions live in `@kyh/skills`. Install to
symlink them into `~/.claude` and `~/.codex`:

- `npx @kyh/skills@latest install`
