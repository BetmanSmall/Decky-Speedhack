# Decky-Speedhack

*Read this in other languages: [Русский](#русский)*

<table>
  <tr>
    <td width="70%">
      Decky-Speedhack is a plugin for the Steam Deck (via Decky Loader) that allows you to change the speed of time in your games. You can speed up or slow down gameplay in real-time, either from the plugin menu or by binding custom physical hotkeys.
      <br><br>
      <b>Disclaimer:</b> Use this plugin at your own risk. The author assumes no responsibility for bans or account suspensions in online or multiplayer games. Please use it only in single-player games.
    </td>
    <td width="30%">
      <img src="video.gif" width="100%">
    </td>
  </tr>
</table>

## Installation

You can install the plugin directly from the Decky Plugin Store.

> **Note:** If you plan to use the speedhack with Windows games running through Proton, you **must** also install the custom [Proton-SpeedHack](https://github.com/LtSquigs/Proton-SpeedHack) compatibility layer. You can install it directly from the plugin interface: either from the main screen (when no game is selected) or inside the Help modal (`?`) next to Working Mode (when a game is selected).

## How to Use

The workflow is almost identical for both Linux and Windows games.

### General Steps for All Games:
1. Select the game in your Steam Library (**do not launch it yet**).
2. **For Windows (Proton) Games Only:** Go to the game's Properties -> Compatibility in Steam and force the use of the `Proton-SpeedHack` compatibility tool (you must [install it](https://github.com/LtSquigs/Proton-SpeedHack) first).
3. Open the Decky overlay and go to the Speedhack plugin.
4. Toggle the enable button in the plugin to initialize and write the necessary launch parameters for the game.
5. Launch the game.
6. Once in-game, press **Page Down** (or your assigned hotkey) to toggle the speedhack effect.

*(Note: If you initialized the plugin while the game was already running, you will need to restart the game for the launch parameters to apply).*

### Managers & Presets
- **Global Presets Manager:** Save and load your favorite speed multipliers across all games.
- **Active Mods Manager:** Easily track which games (Native or Proton) have active speedhacks. You can click a game to open its Steam Library page, or remove all speedhacks globally with one click.

### Setting up Hotkeys
1. In the plugin menu, add a new speed preset.
2. Click the keyboard icon next to it.
3. Press any physical button on your keyboard (or a Steam Deck button mapped to a keyboard key via Steam Input) to bind it.
4. Pressing that key in-game will instantly change the time scale.

## Tested Games

**Native (LD_PRELOAD) Mode:**
- Working: Factorio, Civilization V, Civilization VI
- Not Working: Brotato

**Proton Mode:**
- Working: The Lord of the Rings: War of the Ring, The Settlers 5: Heritage of Kings

If you test the speedhack with other games, please let us know or open an issue on GitHub!

## Manual Installation (for Developers)

If you want to build and install the plugin manually on your Steam Deck:
1. Switch your Steam Deck to **Desktop Mode**.
2. Open a terminal and clone this repository into any folder:
   ```bash
   git clone https://github.com/BetmanSmall/Decky-Speedhack.git
   ```
3. Navigate to the cloned directory:
   ```bash
   cd Decky-Speedhack
   ```
4. (Optional) Create a `.env` file containing your Steam Deck sudo password to automate the installation process:
   ```bash
   echo "DECK_PASSWORD=your_password" > .env
   ```
5. Run the deployment script:
   ```bash
   chmod +x deploy.sh
   ./deploy.sh
   ```

The script is fully automated: it dynamically resolves its installation directory, installs required system tools (compilers, Node.js dependencies), builds the C-backend and TS-frontend, copies the files to the Decky Loader plugins folder, and restarts the plugin loader.

---
*For technical architecture and development details, see [DEVELOPMENT.md](./DEVELOPMENT.md).*

---
---

# Русский

<table>
  <tr>
    <td width="70%">
      Decky-Speedhack — это плагин для Steam Deck (Decky Loader), который позволяет изменять скорость течения времени в играх. Вы можете ускорять или замедлять игровой процесс в реальном времени через меню плагина или с помощью назначенных горячих клавиш.
      <br><br>
      <b>Внимание:</b> Используйте плагин на свой страх и риск. Автор не несет ответственности за баны в онлайн-играх. Пожалуйста, используйте спидхак только в одиночном режиме.
    </td>
    <td width="30%">
      <img src="video.gif" width="100%">
    </td>
  </tr>
</table>

## Установка

Рекомендуемый способ — установка напрямую из встроенного магазина Decky Plugin Store.

> **Примечание:** Если вы планируете использовать плагин с Windows-играми (через Proton), вам **обязательно** нужно дополнительно установить слой совместимости [Proton-SpeedHack](https://github.com/LtSquigs/Proton-SpeedHack). Вы можете установить его прямо из интерфейса плагина: либо кнопкой на главном экране (когда игра не выбрана), либо внутри модального окна справки (`?`) рядом с заголовком режима работы (при выбранной игре).

## Использование

Принцип работы практически одинаков как для нативных игр, так и для игр через Proton.

### Общий порядок действий:
1. Выберите нужную игру в библиотеке Steam (**запускать её пока не нужно**).
2. **Только для Windows-игр (Proton):** Зайдите в свойства игры в Steam -> Совместимость и выберите `Proton-SpeedHack` (если его нет, [установите](https://github.com/LtSquigs/Proton-SpeedHack) заранее).
3. Откройте оверлей Decky и перейдите в плагин Speedhack.
4. Нажмите кнопку включения плагина, чтобы инициализировать и прописать необходимые параметры запуска для этой игры.
5. Запустите игру.
6. Внутри игры нажмите **Page Down** (или назначенную вами горячую клавишу), чтобы переключить скорость с обычной (х1) на заданную.

*(Примечание: Если вы прописали параметры в плагине, когда игра уже была запущена, вам потребуется перезапустить игру, чтобы они применились).*

### Менеджеры и Пресеты
- **Менеджер глобальных пресетов:** Сохраняйте и загружайте списки ваших любимых скоростей для использования в любой игре.
- **Менеджер активных модов:** Отслеживайте все игры с активными спидхаками (с разделением на Native/Proton). Вы можете перейти на страницу игры в библиотеке по клику на её название, либо отключить спидхак во всех играх сразу с помощью специальной кнопки.

### Настройка горячих клавиш
1. В меню плагина добавьте нужный пресет скорости.
2. Нажмите на иконку клавиатуры рядом с пресетом.
3. Нажмите любую физическую кнопку на клавиатуре (или кнопку Steam Deck, на которую назначена клавиша клавиатуры).
4. Нажатие этой кнопки в игре будет мгновенно менять скорость.

## Протестированные игры

**Нативный режим (LD_PRELOAD):**
- Работает: Factorio, Civilization V, Civilization VI
- Не работает: Brotato

**Режим Proton:**
- Работает: The Lord of the Rings: War of the Ring, The Settlers 5: Heritage of Kings

Если вы проверили плагин в других играх — пожалуйста, поделитесь результатами в Issues на GitHub!

## Ручная установка (для разработчиков)

Если вы хотите собрать и установить плагин вручную на свой Steam Deck:
1. Переключите Steam Deck в **Режим рабочего стола**.
2. Откройте терминал и склонируйте репозиторий в любую папку:
   ```bash
   git clone https://github.com/BetmanSmall/Decky-Speedhack.git
   ```
3. Перейдите в папку с плагином:
   ```bash
   cd Decky-Speedhack
   ```
4. (Необязательно) Создайте файл `.env` с вашим паролем от пользователя `deck`, чтобы скрипт автоматически вводил его при вызовах `sudo`:
   ```bash
   echo "DECK_PASSWORD=ваш_пароль" > .env
   ```
5. Запустите скрипт установки:
   ```bash
   chmod +x deploy.sh
   ./deploy.sh
   ```

Скрипт полностью автономен: он сам определяет текущую папку запуска, проверяет и устанавливает необходимые системные зависимости, компиляторы и Node.js, собирает C-библиотеку и интерфейс, копирует их в директорию Decky Loader (`/home/deck/homebrew/plugins/`) и перезапускает плагин-лоадер.

---
*Подробная информация об архитектуре для разработчиков находится в файле [DEVELOPMENT.md](./DEVELOPMENT.md).*
