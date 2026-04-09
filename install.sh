#!/usr/bin/env bash
set -e

# crm-cli installer
# Usage: curl -fsSL https://raw.githubusercontent.com/begenius/crm-cli/main/install.sh | bash

INSTALL_DIR="$HOME/.crm-cli"
DATA_DIR="$HOME/.crm"
BIN_NAME="crm"

echo "Installing crm-cli..."

# Check for Node.js
if ! command -v node &> /dev/null; then
  echo "Error: Node.js is required but not installed."
  echo "Install it from https://nodejs.org or via your package manager."
  exit 1
fi

NODE_VERSION=$(node -v | sed 's/v//' | cut -d. -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
  echo "Error: Node.js 18+ is required (found $(node -v))."
  exit 1
fi

# Clone or update
if [ -d "$INSTALL_DIR" ]; then
  echo "Updating existing installation..."
  cd "$INSTALL_DIR"
  git pull --quiet
else
  echo "Downloading crm-cli..."
  git clone --quiet https://github.com/MohamedAlaa/crm-cli.git "$INSTALL_DIR"
fi

# Make entry point executable
chmod +x "$INSTALL_DIR/bin/crm.js"

# Create data directory
mkdir -p "$DATA_DIR"

# Detect shell and config file
detect_shell_config() {
  if [ -n "$ZSH_VERSION" ] || [ "$SHELL" = "$(which zsh 2>/dev/null)" ]; then
    echo "$HOME/.zshrc"
  elif [ -n "$BASH_VERSION" ] || [ "$SHELL" = "$(which bash 2>/dev/null)" ]; then
    if [ -f "$HOME/.bash_profile" ]; then
      echo "$HOME/.bash_profile"
    else
      echo "$HOME/.bashrc"
    fi
  elif [ -f "$HOME/.profile" ]; then
    echo "$HOME/.profile"
  else
    echo ""
  fi
}

SHELL_CONFIG=$(detect_shell_config)
ALIAS_LINE="alias crm=\"node $INSTALL_DIR/bin/crm.js\""

# Add alias if not already present
if [ -n "$SHELL_CONFIG" ]; then
  if ! grep -q 'alias crm=' "$SHELL_CONFIG" 2>/dev/null; then
    echo "" >> "$SHELL_CONFIG"
    echo "# crm-cli" >> "$SHELL_CONFIG"
    echo "$ALIAS_LINE" >> "$SHELL_CONFIG"
    echo "Added crm alias to $SHELL_CONFIG"
  else
    echo "crm alias already exists in $SHELL_CONFIG"
  fi
else
  echo "Could not detect shell config. Add this manually:"
  echo "  $ALIAS_LINE"
fi

echo ""
echo "crm-cli installed successfully!"
echo ""
echo "  Data stored in: $DATA_DIR"
echo "  Install path:   $INSTALL_DIR"
echo ""
echo "Restart your terminal or run:"
echo "  source $SHELL_CONFIG"
echo ""
echo "Then try:"
echo "  crm --help"
echo "  crm contacts add --name=\"Your first contact\""
