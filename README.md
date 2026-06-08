# Decky-Speedhack

*Read this in other languages: [Русский](#русский)*

A powerful **Decky Loader** plugin for the Steam Deck that allows you to change the speed of time (Speedhack) in games directly from the overlay or **via hotkeys**. You can speed up or slow down gameplay **in real-time**.

⚠️ **DISCLAIMER:** 
*By using this plugin, you do so entirely at your own risk. The author assumes no responsibility for bans or account suspensions in online or multiplayer games. Please use the speedhack only in single-player or offline games!*

🔗 **GitHub Repository:** [https://github.com/BetmanSmall/Decky-Speedhack](https://github.com/BetmanSmall/Decky-Speedhack)

## 🚀 Key Features

- **Real-Time Speed Adjustment**: No need to restart the game to change the speed multiplier! The speed is updated instantly via shared memory or IPC signals.
- **Global Hotkeys**: Bind any physical keyboard key (e.g., F1, F5, PageDown) to a specific speed multiplier.
  - **Steam Deck Lifehack**: You can assign the back grips (L4/R4) or trackpads to keyboard keys (via Steam Input) to change the speedhack directly from your Steam Deck gamepad!
- **Dynamic Presets**: Create and save custom preset buttons for each game individually.
- **Smart Auto-Detection**: The plugin automatically detects whether a game is native or running through Proton and suggests the optimal launch mode.
- **Launch Options Manager**: The plugin automatically and safely modifies Steam `Launch Options`, altering them only when necessary and carefully restoring their original state when turned off.

## ⚙️ Two Operating Modes

The plugin automatically determines the optimal operating mode based on the compatibility layer used:

### 1. Steam Linux Runtime (Native Linux games and emulators) — **WORKS OUT OF THE BOX!**
- **Safe Mode (LD_PRELOAD)**: Works for native games and emulators.
- **Requires no additional installation!** The mode works "out of the box" thanks to the library built into the plugin.
- A one-time game restart is required when enabling it for the very first time to apply the launch options.

### 2. Proton-SpeedHack (Windows games via Proton) — **REQUIRES ADDITIONAL INSTALLATION**
- Since Windows games running through Proton do not always react to the classic `LD_PRELOAD`, this mode uses POSIX signals (`SIGUSR1`) to interact directly with the Proton subsystem.
- **MANDATORY INSTALLATION:** For this mode to work, you must **separately install the compatibility layer** [Proton-SpeedHack](https://github.com/LtSquigs/Proton-SpeedHack) strictly following their GitHub instructions. 
- After installation, select `Proton-SpeedHack` in the "Compatibility" settings of a specific game in Steam, and the plugin will automatically detect it!

## 🧪 Tested Games

**Steam Linux Runtime (LD_PRELOAD) Mode:**
- ✅ **Working:** Factorio, Civilization V, Civilization VI
- ❌ **Not Working:** Brotato (Attempts were made, but it didn't work)

**Proton-SpeedHack Mode:**
- ✅ **Working:** The Lord of the Rings: War of the Ring, The Settlers 5: Heritage of Kings

> 🗣️ **Help the Community!** We kindly ask you to share your experience. If you test the speedhack with other games (whether it works or not), please let us know or open an issue on GitHub so we can expand this list!

## 🎮 How to Use the Plugin

1. Open the Decky overlay in any game and navigate to **Speedhack**.
2. If launching the game for the first time, turn on the "Enable Speedhack" toggle.
3. Add a new preset or select the desired speed using the slider.
4. **Hotkeys:** In the presets block, click on the keyboard icon `[⌨️]` next to a preset. The plugin will enter key-wait mode — press a physical button on your keyboard or a mapped button on the Steam Deck.
5. Done! You can now press this button in-game to instantly change the speed.

## 🛠️ Installation and Build (For Developers)

Installation from source is done directly on the Steam Deck:
```bash
git clone https://github.com/BetmanSmall/Decky-Speedhack.git
cd Decky-Speedhack
chmod +x deploy.sh
./deploy.sh
```

---
> 👨‍💻 **Information for Developers:** All detailed information regarding the plugin's technical architecture, frontend, backend, and C-hooks is located in a separate file: [DEVELOPMENT.md](./DEVELOPMENT.md).

---
---

# Русский

Мощный плагин для **Decky Loader** (Steam Deck), который позволяет изменять скорость течения времени (Speedhack) в играх прямо из оверлея или **с помощью горячих клавиш**. Вы можете как ускорять, так и замедлять игровой процесс **в реальном времени**.

⚠️ **ОТКАЗ ОТ ОТВЕТСТВЕННОСТИ:** 
*Используя этот плагин, вы делаете это на свой страх и риск. Автор плагина не несет никакой ответственности за блокировки или баны ваших аккаунтов в онлайн или мультиплеерных играх. Пожалуйста, используйте спидхак только в одиночных или оффлайн играх!*

🔗 **GitHub репозиторий:** [https://github.com/BetmanSmall/Decky-Speedhack](https://github.com/BetmanSmall/Decky-Speedhack)

## 🚀 Основные возможности

- **Изменение скорости "на лету"**: Больше не нужно перезапускать игру при смене множителя скорости! Скорость меняется мгновенно через разделяемую память или IPC-сигналы.
- **Глобальные горячие клавиши (Hotkeys)**: Привязывайте любую физическую кнопку клавиатуры (например, F1, F5, PageDown) к конкретному множителю скорости.
  - **Лайфхак для Steam Deck**: Вы можете назначить задние лепестки (L4/R4) или трекпады на нажатие клавиш клавиатуры (через Steam Input), чтобы менять скорость спидхака прямо с геймпада Steam Deck!
- **Динамические пресеты**: Создавайте и сохраняйте собственные наборы кнопок-пресетов для каждой игры отдельно.
- **Умное автоопределение**: Плагин самостоятельно определяет, нативная ли это игра или запущена через Proton, и предлагает оптимальный вариант запуска.
- **Менеджер параметров запуска**: Плагин самостоятельно и абсолютно безопасно модифицирует параметры запуска Steam-игры (`Launch Options`), подменяя их только когда это необходимо, и бережно восстанавливает их исходное состояние при выключении.

## ⚙️ Два режима работы

Плагин автоматически определяет оптимальный режим работы в зависимости от используемой совместимости:

### 1. Steam Linux Runtime (Нативные Linux игры и эмуляторы) — **РАБОТАЕТ ИЗ КОРОБКИ!**
- **Safe Mode (LD_PRELOAD)**: Работает для нативных игр и эмуляторов.
- **Не требует никаких дополнительных установок!** Режим работает "из коробки" за счет встроенной в плагин библиотеки.
- Требуется однократный перезапуск игры при самом первом включении для применения параметров запуска.

### 2. Proton-SpeedHack (Windows игры через Proton) — **ТРЕБУЕТ ДОП. УСТАНОВКИ**
- Так как Windows-игры через Proton не всегда реагируют на классический `LD_PRELOAD`, этот режим использует POSIX-сигналы (`SIGUSR1`) для прямого взаимодействия с подсистемой Proton.
- **ОБЯЗАТЕЛЬНАЯ УСТАНОВКА:** Чтобы этот режим заработал, вам необходимо **отдельно установить слой совместимости** [Proton-SpeedHack](https://github.com/LtSquigs/Proton-SpeedHack) строго по их инструкции с GitHub. 
- После установки выберите `Proton-SpeedHack` в настройках "Совместимость" конкретной игры в Steam, и плагин автоматически подхватит его!

## 🧪 Протестированные игры

**Режим Steam Linux Runtime (LD_PRELOAD):**
- ✅ **Работает:** Factorio, Civilization V, Civilization VI
- ❌ **Не работает:** Brotato (Были попытки запустить, но пока безуспешно)

**Режим Proton-SpeedHack:**
- ✅ **Работает:** The Lord of the Rings: War of the Ring, The Settlers 5: Heritage of Kings

> 🗣️ **Помогите сообществу!** Огромная просьба делиться вашим опытом. Если вы протестировали спидхак в других играх (успешно или нет) — пожалуйста, расскажите об этом или откройте Issue на GitHub, чтобы мы могли пополнять этот список!

## 🎮 Как использовать плагин

1. Откройте оверлей Decky в любой игре и перейдите в **Speedhack**.
2. Если игра запускается впервые, включите тумблер "Включить Speedhack".
3. Добавьте новый пресет или выберите нужную скорость ползунком.
4. **Горячие клавиши:** В блоке пресетов нажмите на иконку клавиатуры `[⌨️]` рядом с пресетом. Плагин перейдет в режим ожидания клавиши — нажмите физическую кнопку на клавиатуре или запрограммированную кнопку на Steam Deck.
5. Готово! Теперь вы можете нажимать эту кнопку в игре для мгновенного изменения скорости.

## 🛠️ Установка и Сборка (Для разработчиков)

Установка из исходников выполняется прямо на Steam Deck:
```bash
git clone https://github.com/BetmanSmall/Decky-Speedhack.git
cd Decky-Speedhack
chmod +x deploy.sh
./deploy.sh
```

---
> 👨‍💻 **Информация для разработчиков:** Вся подробная информация по техническому устройству плагина, работе фронтенда, бэкенда и C-хуков вынесена в отдельный файл: [DEVELOPMENT.md](./DEVELOPMENT.md).
