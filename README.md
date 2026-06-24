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
      <video src="video.mp4" autoplay loop muted playsinline width="100%"></video>
    </td>
  </tr>
</table>

## Installation

You can install the plugin directly from the Decky Plugin Store.

> **Note:** If you plan to use the speedhack with Windows games running through Proton, you **must** also install the custom [Proton-SpeedHack](https://github.com/LtSquigs/Proton-SpeedHack) compatibility layer.

## How to Use

The plugin automatically detects the game's compatibility layer and chooses one of two injection methods:

### 1. Native Linux Games & Emulators (LD_PRELOAD)
Works out of the box.
- Open the Decky overlay in-game and go to Speedhack.
- Toggle "Enable Speedhack".
- **Important:** You must restart the game the very first time you enable this to apply the necessary launch options.

### 2. Windows Games (Proton)
For Proton games, standard LD_PRELOAD does not always work. This plugin integrates with a specialized compatibility layer.
- **Mandatory Requirement:** You must install [Proton-SpeedHack](https://github.com/LtSquigs/Proton-SpeedHack) on your Steam Deck.
- After installing, go to your game's Properties -> Compatibility and force the use of `Proton-SpeedHack`.
- Launch the game. Once inside, the default toggle key for the Proton-SpeedHack layer is **Page Down**.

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
      <video src="video.avi" autoplay loop muted playsinline width="100%"></video>
    </td>
  </tr>
</table>

## Установка

Рекомендуемый способ — установка напрямую из встроенного магазина Decky Plugin Store.

> **Примечание:** Если вы планируете использовать плагин с Windows-играми (через Proton), вам **обязательно** нужно дополнительно установить слой совместимости [Proton-SpeedHack](https://github.com/LtSquigs/Proton-SpeedHack).

## Использование

Плагин автоматически определяет тип запущенной игры и выбирает один из двух методов работы:

### 1. Нативные игры и эмуляторы (LD_PRELOAD)
Работает сразу.
- Откройте оверлей Decky в игре и перейдите в Speedhack.
- Включите "Enable Speedhack".
- **Важно:** При самом первом включении потребуется перезапустить игру, чтобы применились параметры запуска.

### 2. Игры для Windows (через Proton)
Для игр через Proton классический метод работает не всегда. Поэтому плагин интегрируется со специальным слоем совместимости.
- **Обязательное требование:** Установите [Proton-SpeedHack](https://github.com/LtSquigs/Proton-SpeedHack) на ваш Steam Deck.
- Зайдите в свойства нужной игры в Steam -> Совместимость и выберите `Proton-SpeedHack`.
- Запустите игру. По умолчанию для активации/деактивации спидхака внутри игры используется клавиша **Page Down**.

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

---
*Подробная информация об архитектуре для разработчиков находится в файле [DEVELOPMENT.md](./DEVELOPMENT.md).*
