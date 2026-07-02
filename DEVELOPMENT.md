# Decky-Speedhack: Technical Architecture & Development Guide

This document is intended for developers who want to understand, debug, or extend the Decky-Speedhack plugin.

## 🏗️ System Architecture

The project consists of three tightly coupled components:

1. **Frontend (React/TypeScript)**
   - Resides in `src/index.tsx`.
   - Uses `@decky/ui` components for rendering inside the Steam Deck overlay.
   - **Responsibilities**: 
     - Manages the user interface, active game detection, and state.
     - Implements a **Global Presets Manager** for sharing speed presets across games, and an **Active Mods Manager** with collapsible nested categories (Native/Proton) to cleanly track and remove hooks.
     - **Smart Mode Recommendation**: Automatically checks `window.appDetailsStore` to detect if the currently selected game uses a Proton compatibility layer (either standard Proton or `proton-speedhack`). If it uses Proton, it recommends **Windows / Proton** mode; otherwise, it recommends **Linux / SteamOS** mode. The recommended button displays a `RECOMMENDED` text badge and a subtle blue glow/border when inactive.
     - **Help Modal (`?`) Integration**: If the speedhack is disabled, clicking the `?` help button shows instructions for both Native and Proton modes (including the installation button). If enabled, it shows only the instructions for the active mode.
     - **Focused Paragraph Scrolling**: Split long menu instructions into individual `<Focusable>` components, enabling SteamOS controller D-pad/joystick navigation to scroll through text smoothly page-by-page.
     - **Focus Persistence & Restoration Engine**:
       - Implements a custom `focusProps` hook mapping active gamepad focus state to `localStorage` key `"decky-speedhack-last-focus"`.
       - Because native Steam UI inputs (`SliderField`, `TextField`, `DropdownItem`, `ToggleField`) discard direct HTML attributes, they are wrapped in parent `div` containers carrying the target `id` and `onFocus` bubble-up listeners.
       - **Multi-Window Overlay Query Resolution**: Since the QAM (Quick Access Menu) runs in a separate window/overlay DOM context, standard `document.getElementById` fails (it searches the main window instead). The plugin resolves this by attaching a `containerRef` to the root component and calling `containerRef.current.ownerDocument.getElementById(lastFocusedId)` to target the correct DOM tree dynamically.
       - **Debounced Save Action**: Saves focused buttons using a 100ms debounce buffer to filter out garbage focus shifts when the QAM is unmounting and closing.
       - **Leaf Element Target Centering**: Inspects containers to focus standard controls (`input`, `button`, `select`) or the deepest leaf-level `.Focusable` element, then calls `.scrollIntoView({ block: "nearest" })` to automatically scroll the QAM page and center the restored item.
     - **State Persistence**:
       - Persists collapsible states (`isActiveGamesExpanded`, `isNativeExpanded`, `isProtonExpanded`, `isProtonAdvancedExpanded`, `isPresetsExpanded`, `showGlobalManager`) in `localStorage` across restarts.
       - Persists the typed preset list name (`globalPresetName`) in `localStorage` and automatically updates/resets it to the active game name ONLY when switching games (detecting `appId` change).
     - Communicates with the Python backend via Decky Loader's IPC `call()` API.
     - Modifies Steam's `Launch Options` safely, storing original configurations in the backend database so they can be restored upon clearing.

2. **Backend (Python)**
   - Resides in `main.py`.
   - Runs continuously as a background daemon in the Decky Loader environment.
   - **Responsibilities**:
     - Manages the persistent settings JSON database (`settings.json`).
     - Listens to RAW `/dev/input/` events via `asyncio` to detect global hardware keystrokes asynchronously, avoiding overlay focus requirements.
     - Manages "On The Fly" speed modification by generating dynamic configuration files (`/tmp/decky_speedhack_{APPID}`) for the LD_PRELOAD library to read.
     - **Non-Blocking Background Installation**: Installation of `Proton-SpeedHack` is fully asynchronous. Metadata fetching, file downloading (chunked by 1MB), folder extraction, and cleanup are executed in a thread pool executor (`loop.run_in_executor`) to prevent blocking the Python asyncio event loop, which could cause timeouts and daemon restarts.
     - **SSL Certificate Bypass**: Performs HTTPS downloads using `ssl._create_unverified_context()` to bypass certificate validation errors on SteamOS environments missing root CA certificates.
     - **Safe Folder Cleanup**: Searches the compatibility tools directory and removes older versions of `proton-speedhack-*` *only after* the new archive has been successfully downloaded, ensuring the user is not left with a broken installation if the download fails.
     - Executes advanced IPC for the **Proton-SpeedHack** mode by scanning `/proc/` to find `steam.exe` with a matching `SteamAppId` in its environment, then dispatching structured payload data over `SIGUSR1` using `libc.sigqueue` to interact directly with the C++ hooks in the customized Proton build.

3. **Core Injection (C Library)**
   - Resides in `backend/speedhack.c` and is compiled into `speedhack.so` using `musl-gcc` for maximum compatibility on SteamOS.
   - **Responsibilities**:
     - Hooked into the target process via `LD_PRELOAD`.
     - Intercepts POSIX time functions (`clock_gettime`, `gettimeofday`).
     - Reads the active multiplier from `/tmp/decky_speedhack_{APPID}` in real-time.
     - Applies smooth time interpolation mathematics to speed up or slow down the game's internal tick rate without crashing physics engines.

## 🔄 Execution Workflows

### 1. Enabling Safe Mode (LD_PRELOAD)
When a user toggles Safe Mode ON:
1. The frontend parses the original Launch Options.
2. It injects `LD_PRELOAD="/path/to/speedhack.so" SPEEDHACK_APPID=<appId> %command%`.
3. It updates the Steam client settings.
4. The user restarts the game.
5. The `speedhack.so` library loads, hijacking time functions and constantly polling `/tmp/decky_speedhack_{APPID}` for speed changes.

### 2. Enabling Proton-SpeedHack Mode
When a user toggles Proton Mode ON:
1. The frontend does **not** inject `LD_PRELOAD` (because the user is using the `Proton-SpeedHack` compatibility tool which has its own built-in hooks).
2. It injects specific environment variables required by Proton-SpeedHack: `SPEEDHACK_SPEED={newSpeed} SPEEDHACK_TOGGLE=1 SPEEDHACK_KEYS=page_down`. The `SPEEDHACK_SPEED` is dynamically updated whenever the user changes the slider, ensuring the game remembers its last state upon restart.
3. Upon changing speed (via UI or Hotkey), `main.py` sends an advanced `SIGUSR1` payload to `steam.exe` to trigger a state machine flip in Proton.

### 3. Clearing / Restoring a Game
When a user clicks "Clear: <Game>":
1. Frontend pulls the `original_launch_options` from the backend database.
2. Frontend calls `apply_game_settings` with the flag `delete_settings: True`.
3. Backend completely removes the game's entry from `settings.json`.
4. Frontend restores the original Launch Options in Steam, cleanly erasing any trace of the speedhack.

## 🧩 Build Process
The project uses a portable `deploy.sh` script to manage the complex build process on the Steam Deck:
- Dynamically resolves its `SOURCE_DIR` relative to the script's folder (`dirname "${BASH_SOURCE[0]}"`), allowing execution from any directory.
- Automatically installs system dependencies (`steamos-readonly disable`, `base-devel`, etc.) if compiling the C component fails.
- Supports `.env` configuration file containing the `DECK_PASSWORD` to automate administrative `sudo` operations during build.
- Uses `pnpm` and `rollup` to bundle the TypeScript frontend.
- Copies all artifacts to the Decky Loader plugin directory and restarts the `plugin_loader` service.
