import os
import json
import decky_plugin
import decky
import subprocess
import ctypes
import signal
import asyncio
import struct
EVENT_FORMAT = 'llHHI'
EVENT_SIZE = struct.calcsize(EVENT_FORMAT)

KEY_NAMES = {
    1: 'ESC', 2: '1', 3: '2', 4: '3', 5: '4', 6: '5', 7: '6', 8: '7', 9: '8', 10: '9',
    11: '0', 12: 'MINUS', 13: 'EQUAL', 14: 'BACKSPACE', 15: 'TAB', 16: 'Q', 17: 'W', 18: 'E',
    19: 'R', 20: 'T', 21: 'Y', 22: 'U', 23: 'I', 24: 'O', 25: 'P', 26: 'LEFTBRACE', 27: 'RIGHTBRACE',
    28: 'ENTER', 29: 'LEFTCTRL', 30: 'A', 31: 'S', 32: 'D', 33: 'F', 34: 'G', 35: 'H', 36: 'J',
    37: 'K', 38: 'L', 39: 'SEMICOLON', 40: 'APOSTROPHE', 41: 'GRAVE', 42: 'LEFTSHIFT', 43: 'BACKSLASH',
    44: 'Z', 45: 'X', 46: 'C', 47: 'V', 48: 'B', 49: 'N', 50: 'M', 51: 'COMMA', 52: 'DOT',
    53: 'SLASH', 54: 'RIGHTSHIFT', 55: 'KPASTERISK', 56: 'LEFTALT', 57: 'SPACE', 58: 'CAPSLOCK',
    59: 'F1', 60: 'F2', 61: 'F3', 62: 'F4', 63: 'F5', 64: 'F6', 65: 'F7', 66: 'F8', 67: 'F9',
    68: 'F10', 69: 'NUMLOCK', 70: 'SCROLLLOCK', 71: 'KP7', 72: 'KP8', 73: 'KP9', 74: 'KPMINUS',
    75: 'KP4', 76: 'KP5', 77: 'KP6', 78: 'KPPLUS', 79: 'KP1', 80: 'KP2', 81: 'KP3', 82: 'KP0',
    83: 'KPDOT', 87: 'F11', 88: 'F12', 96: 'KPENTER', 97: 'RIGHTCTRL', 98: 'KPSLASH', 99: 'SYSRQ',
    100: 'RIGHTALT', 102: 'HOME', 103: 'UP', 104: 'PAGEUP', 105: 'LEFT', 106: 'RIGHT', 107: 'END',
    108: 'DOWN', 109: 'PAGEDOWN', 110: 'INSERT', 111: 'DELETE', 119: 'PAUSE', 125: 'LEFTMETA',
    126: 'RIGHTMETA'
}

def get_keyboard_devices():
    devices = []
    if not os.path.exists('/dev/input'):
        return devices
    for f in os.listdir('/dev/input'):
        if f.startswith('event'):
            path = f'/dev/input/{f}'
            try:
                name_path = f'/sys/class/input/{f}/device/name'
                if os.path.exists(name_path):
                    with open(name_path, 'r') as nf:
                        name = nf.read().lower()
                        if 'keyboard' in name or 'button' in name or 'usb' in name:
                            devices.append(path)
            except Exception:
                pass
    return devices

class Plugin:
    settings_file = os.path.join(decky_plugin.DECKY_PLUGIN_SETTINGS_DIR, 'settings.json')
    speedhack_lib = os.path.join(decky_plugin.DECKY_PLUGIN_DIR, 'backend', 'out', 'speedhack.so')

    def __init__(self):
        self.settings = {}
        self.load_settings()
        self.running = False
        self.waiting_for_key = False
        self.last_pressed_key = None

    def load_settings(self):
        """Загрузка конфигурации для каждой игры"""
        if os.path.exists(self.settings_file):
            try:
                with open(self.settings_file, 'r') as f:
                    self.settings = json.load(f)
            except Exception as e:
                decky_plugin.logger.error(f"Ошибка загрузки настроек: {e}")
        else:
            self.settings = {}

    def save_settings(self):
        """Сохранение конфигурации"""
        try:
            with open(self.settings_file, 'w') as f:
                json.dump(self.settings, f, indent=4)
        except Exception as e:
            decky_plugin.logger.error(f"Ошибка сохранения настроек: {e}")

    async def get_game_settings(self, *args, **kwargs):
        """Возвращает настройки спидхака для конкретной игры"""
        if kwargs:
            app_id = kwargs.get("app_id", "0")
        elif args:
            if isinstance(args[0], dict):
                app_id = args[0].get("app_id", "0")
            else:
                app_id = str(args[0])
        else:
            app_id = "0"
            
        game_settings = self.settings.get(app_id, {})
        raw_presets = game_settings.get("presets", [])
        migrated_presets = []
        for p in raw_presets:
            if isinstance(p, (float, int)):
                migrated_presets.append({"speed": float(p), "key": None})
            else:
                migrated_presets.append(p)
        
        return {
            "enabled": game_settings.get("enabled", False),
            "speed_factor": game_settings.get("speed_factor", 1.0),
            "original_launch_options": game_settings.get("original_launch_options", ""),
            "mode": "native" if game_settings.get("mode", "native") == "safe" else game_settings.get("mode", "native"),
            "presets": migrated_presets,
            "has_saved_mode": "mode" in game_settings,
            "proton_toggle": game_settings.get("proton_toggle", 1),
            "proton_keys": game_settings.get("proton_keys", "page_down")
        }

    async def get_all_active_games(self):
        """Возвращает список игр, у которых сейчас включен спидхак"""
        active_games = []
        for app_id, data in self.settings.items():
            if app_id.isdigit() and data.get("enabled"):
                mode = "native" if data.get("mode", "native") == "safe" else data.get("mode", "native")
                active_games.append({
                    "id": app_id,
                    "mode": mode
                })
        return active_games

    async def send_proton_signal(self, app_id: str, speed_factor: float):
        """Отправляет SIGUSR1 с payload'ом для Proton-SpeedHack"""
        try:
            # Найти PID steam.exe с нужным AppId
            steam_pid = None
            for pid_dir in os.listdir("/proc"):
                if pid_dir.isdigit():
                    try:
                        with open(f"/proc/{pid_dir}/environ", "rb") as f:
                            env = f.read()
                            if f"SteamAppId={app_id}".encode() in env:
                                # Проверяем, что это steam.exe
                                with open(f"/proc/{pid_dir}/cmdline", "rb") as cmd_f:
                                    cmdline = cmd_f.read()
                                    if b"steam.exe" in cmdline:
                                        steam_pid = int(pid_dir)
                                        break
                    except Exception:
                        continue
            
            if not steam_pid:
                decky_plugin.logger.info(f"Proton-SpeedHack: процесс steam.exe для {app_id} не найден.")
                return False

            # Формируем payload (согласно исходному коду steam.cpp):
            # Бит 0 (>> 0): update_toggle
            # Бит 1 (>> 1): toggle_value
            # Бит 2 (>> 2): toggle_speedhack
            # Бит 3 (>> 3): toggle_keys
            # Бит 4 (>> 4): update_speed
            # Бит 5+ (>> 5): speed_value
            speed_int = int(speed_factor * 10)
            payload_speed = (1 << 4) | (speed_int << 5)
            payload_toggle = (1 << 2)  # Бит 2: toggle_speedhack
            
            # Отправляем сигналы через ctypes
            libc = ctypes.CDLL("libc.so.6")
            
            class union_sigval(ctypes.Union):
                _fields_ = [("sival_int", ctypes.c_int),
                            ("sival_ptr", ctypes.c_void_p)]
            
            sigqueue = libc.sigqueue
            sigqueue.argtypes = [ctypes.c_int, ctypes.c_int, union_sigval]
            sigqueue.restype = ctypes.c_int
            
            import time
            
            # 1. Отправляем сигнал обновления переменной скорости
            val_speed = union_sigval()
            val_speed.sival_int = payload_speed
            res1 = sigqueue(steam_pid, signal.SIGUSR1, val_speed)
            
            # 2. Отправляем двойной toggle (эмуляция быстрого двойного нажатия Page Down)
            # Это заставит Proton-SpeedHack применить новую скорость, 
            # но в итоге оставит состояние хака таким же, каким оно было (ON -> OFF -> ON, или OFF -> ON -> OFF)
            val_toggle = union_sigval()
            val_toggle.sival_int = payload_toggle
            
            time.sleep(0.01)
            res2 = sigqueue(steam_pid, signal.SIGUSR1, val_toggle)
            time.sleep(0.01)
            res3 = sigqueue(steam_pid, signal.SIGUSR1, val_toggle)
            
            if res1 == 0 and res2 == 0 and res3 == 0:
                decky_plugin.logger.info(f"Proton-SpeedHack: Тройной сигнал успешно отправлен (PID: {steam_pid}, скорость: {speed_factor})")
                return True
            else:
                decky_plugin.logger.error(f"Proton-SpeedHack: Ошибка отправки сигнала (коды: {res1}, {res2}, {res3})")
                return False
                
        except Exception as e:
            decky_plugin.logger.error(f"Proton-SpeedHack: Ошибка в send_proton_signal: {e}")
            return False

    async def apply_game_settings(self, *args, **kwargs):
        """
        Сохраняет настройки. 
        В полноценной реализации здесь необходимо модифицировать localconfig.vdf
        пользователя для изменения LaunchOptions в Steam.
        """
        payload = kwargs if kwargs else (args[0] if args and isinstance(args[0], dict) else {})
        app_id = payload.get("app_id", "0")
        enabled = payload.get("enabled", False)
        speed_factor = payload.get("speed_factor", 1.0)
        original_launch_options = payload.get("original_launch_options", "")
        mode = payload.get("mode", "native")
        if mode == "safe":
            mode = "native"
        presets = payload.get("presets", None)
        proton_toggle = payload.get("proton_toggle", 1)
        proton_keys = payload.get("proton_keys", "page_down")
        
        existing = self.settings.get(app_id, {})
        
        # Запоминаем оригинальные параметры запуска при первом включении
        if enabled and "original_launch_options" not in existing:
            saved_orig = original_launch_options
        else:
            # Если уже было сохранено, оставляем старое значение
            saved_orig = existing.get("original_launch_options", original_launch_options)

        # Если выключаем мод полностью, можно забыть оригинальные параметры (они будут восстановлены во фронтенде)
        if not enabled:
            saved_orig = ""

        # Сохраняем новые настройки
        if payload.get("delete_settings", False):
            if app_id in self.settings:
                del self.settings[app_id]
        else:
            self.settings[app_id] = {
                "enabled": enabled,
                "speed_factor": speed_factor,
                "original_launch_options": saved_orig,
                "mode": mode,
                "proton_toggle": proton_toggle,
                "proton_keys": proton_keys
            }
            # Сохраняем пресеты, если они переданы
            if presets is not None:
                self.settings[app_id]["presets"] = presets

        self.save_settings()
        
        # Динамическое обновление множителя "на лету"
        try:
            with open(f"/tmp/decky_speedhack_{app_id}", "w") as f:
                f.write(str(speed_factor if enabled else 1.0))
        except Exception as e:
            decky_plugin.logger.error(f"Не удалось записать динамический конфиг: {e}")
        
        # Динамическое обновление для режима Proton-SpeedHack
        if mode == "proton":
            target_speed = speed_factor if enabled else 1.0
            await self.send_proton_signal(app_id, target_speed)
        
        if enabled:
            launch_str = f'LD_PRELOAD="{self.speedhack_lib}" SPEEDHACK_APPID={app_id} SPEED_FACTOR={speed_factor} %command%'
        else:
            launch_str = '%command%'
            
        decky_plugin.logger.info(f"Настройки для {app_id} сохранены. Текущий множитель: {speed_factor}")
        return True

    async def get_global_preset_lists(self, *args, **kwargs):
        """Возвращает все сохраненные глобальные списки пресетов"""
        lists = self.settings.get("_global_preset_lists", {})
        if "Standard" not in lists:
            lists["Standard"] = [
                {"speed": 0.5, "key": "KEY_F1"},
                {"speed": 1.0, "key": "KEY_F2"},
                {"speed": 1.5, "key": "KEY_F3"},
                {"speed": 2.0, "key": "KEY_F4"},
                {"speed": 3.0, "key": "KEY_F5"},
                {"speed": 5.0, "key": "KEY_F6"},
                {"speed": 10.0, "key": "KEY_F7"},
                {"speed": 25.0, "key": "KEY_F8"},
                {"speed": 50.0, "key": "KEY_F9"},
                {"speed": 100.0, "key": "KEY_F10"}
            ]
            self.settings["_global_preset_lists"] = lists
            self.save_settings()
        return lists

    async def save_global_preset_list(self, *args, **kwargs):
        """Сохраняет текущий список пресетов глобально"""
        payload = kwargs if kwargs else (args[0] if args and isinstance(args[0], dict) else {})
        name = payload.get("name", "")
        presets = payload.get("presets", [])
        if not name:
            return False
        if "_global_preset_lists" not in self.settings:
            self.settings["_global_preset_lists"] = {}
        self.settings["_global_preset_lists"][name] = presets
        self.save_settings()
        return True

    async def delete_global_preset_list(self, *args, **kwargs):
        """Удаляет глобальный список пресетов по имени"""
        payload = kwargs if kwargs else (args[0] if args and isinstance(args[0], dict) else {})
        name = payload.get("name", "")
        if "_global_preset_lists" in self.settings and name in self.settings["_global_preset_lists"]:
            del self.settings["_global_preset_lists"][name]
            self.save_settings()
        return True

    async def _main(self):
        decky_plugin.logger.info("Decky-Speedhack инициализирован!")
        self.running = True
        asyncio.create_task(self.hotkey_daemon())

    async def _unload(self):
        decky_plugin.logger.info("Decky-Speedhack выгружен!")
        self.running = False
        
    async def wait_for_hotkey(self):
        self.waiting_for_key = True
        self.last_pressed_key = None
        for _ in range(100):
            if self.last_pressed_key:
                res = self.last_pressed_key
                self.last_pressed_key = None
                self.waiting_for_key = False
                return {"success": True, "key": res}
            await asyncio.sleep(0.1)
        self.waiting_for_key = False
        return {"success": False, "key": None}

    async def hotkey_daemon(self):
        active_tasks = {}
        while self.running:
            try:
                keyboards = get_keyboard_devices()
                
                for k in keyboards:
                    if k not in active_tasks:
                        active_tasks[k] = asyncio.create_task(self._monitor_device(k))
                        
                to_remove = []
                for path, task in active_tasks.items():
                    if path not in keyboards:
                        task.cancel()
                        to_remove.append(path)
                for path in to_remove:
                    del active_tasks[path]
            except Exception:
                pass
            await asyncio.sleep(3)

    async def _monitor_device(self, path):
        fd = None
        try:
            fd = os.open(path, os.O_RDONLY | os.O_NONBLOCK)
            loop = asyncio.get_event_loop()
            queue = asyncio.Queue()
            
            def reader_callback():
                try:
                    data = os.read(fd, EVENT_SIZE * 16)
                    queue.put_nowait(data)
                except BlockingIOError:
                    pass
                except OSError:
                    queue.put_nowait(None)
            
            loop.add_reader(fd, reader_callback)
            
            while self.running:
                data = await queue.get()
                if not data:
                    break
                
                for i in range(0, len(data), EVENT_SIZE):
                    chunk = data[i:i+EVENT_SIZE]
                    if len(chunk) < EVENT_SIZE:
                        break
                    
                    tv_sec, tv_usec, ev_type, ev_code, ev_value = struct.unpack(EVENT_FORMAT, chunk)
                    if ev_type == 1 and ev_value == 1:
                        key_name = f"KEY_{KEY_NAMES.get(ev_code, str(ev_code))}"
                        
                        if self.waiting_for_key:
                            self.last_pressed_key = key_name
                            self.waiting_for_key = False
                            continue
                            
                        await self._handle_hotkey(key_name)
        except Exception:
            pass
        finally:
            if fd is not None:
                try:
                    loop = asyncio.get_event_loop()
                    loop.remove_reader(fd)
                    os.close(fd)
                except:
                    pass

    async def _handle_hotkey(self, key_name: str):
        for app_id, data in self.settings.items():
            if data.get("enabled"):
                presets = data.get("presets", [])
                for p in presets:
                    if isinstance(p, dict) and p.get("key") == key_name:
                        speed = p.get("speed")
                        if speed:
                            decky_plugin.logger.info(f"Hotkey {key_name} triggered for {app_id}, applying speed {speed}")
                            await self._apply_speed_internal(app_id, float(speed), data)

    async def _apply_speed_internal(self, app_id: str, speed: float, game_data: dict):
        game_data["speed_factor"] = speed
        self.settings[app_id] = game_data
        self.save_settings()
        
        mode = game_data.get("mode", "native")
        if mode == "safe":
            mode = "native"
        
        try:
            with open(f"/tmp/decky_speedhack_{app_id}", "w") as f:
                f.write(str(speed))
        except Exception:
            pass
            
        if mode == "proton":
            await self.send_proton_signal(app_id, speed)