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

PROTON_VK_MAPPING = {
    '0': 0x30, '1': 0x31, '2': 0x32, '3': 0x33, '4': 0x34, '5': 0x35, '6': 0x36, '7': 0x37, '8': 0x38, '9': 0x39,
    'a': 0x41, 'b': 0x42, 'c': 0x43, 'd': 0x44, 'e': 0x45, 'f': 0x46, 'g': 0x47, 'h': 0x48, 'i': 0x49, 'j': 0x4A,
    'k': 0x4B, 'l': 0x4C, 'm': 0x4D, 'n': 0x4E, 'o': 0x4F, 'p': 0x50, 'q': 0x51, 'r': 0x52, 's': 0x53, 't': 0x54,
    'u': 0x55, 'v': 0x56, 'w': 0x57, 'x': 0x58, 'y': 0x59, 'z': 0x5A,
    'f1': 0x70, 'f2': 0x71, 'f3': 0x72, 'f4': 0x73, 'f5': 0x74, 'f6': 0x75, 'f7': 0x76, 'f8': 0x77, 'f9': 0x78, 'f10': 0x79, 'f11': 0x7A, 'f12': 0x7B,
    'semicolon': 0xBA, 'plus': 0xBB, 'comma': 0xBC, 'minus': 0xBD, 'period': 0xBE, 'forward_slash': 0xBF, 'back_slash': 0xDC,
    'left_bracket': 0xDB, 'right_bracket': 0xDD, 'quote': 0xDE, 'tilde': 0xC0, 'back': 0x08, 'tab': 0x09, 'enter': 0x0D,
    'shift': 0x10, 'control': 0x11, 'alt': 0x12, 'left_win': 0x5B, 'right_win': 0x5C, 'caps_lock': 0x14, 'esc': 0x1B, 'space': 0x20,
    'page_up': 0x21, 'page_down': 0x22, 'end': 0x23, 'home': 0x24, 'insert': 0x2D, 'delete': 0x2E,
    'up': 0x26, 'down': 0x28, 'left': 0x25, 'right': 0x27,
    'num0': 0x60, 'num1': 0x61, 'num2': 0x62, 'num3': 0x63, 'num4': 0x64, 'num5': 0x65, 'num6': 0x66, 'num7': 0x67, 'num8': 0x68, 'num9': 0x69,
    'multiply': 0x6A, 'add': 0x6B, 'separator': 0x6C, 'subtract': 0x6D, 'decimal': 0x6E, 'divide': 0x6F, 'numlock': 0x90
}

def get_home_dir():
    return "/home/deck" if os.path.exists("/home/deck") else os.path.expanduser("~")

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

def evdev_to_proton(evdev_key: str) -> str:
    k = evdev_key.replace("KEY_", "").lower()
    if k in ['leftshift', 'rightshift']: return 'shift'
    if k in ['leftctrl', 'rightctrl']: return 'control'
    if k in ['leftalt', 'rightalt']: return 'alt'
    if k in ['leftmeta', 'rightmeta']: return 'left_win'
    if k == 'pagedown': return 'page_down'
    if k == 'pageup': return 'page_up'
    if k == 'kpenter': return 'enter'
    return k

class Plugin:
    settings_file = os.path.join(decky_plugin.DECKY_PLUGIN_SETTINGS_DIR, 'settings.json')
    speedhack_lib = os.path.join(decky_plugin.DECKY_PLUGIN_DIR, 'backend', 'out', 'speedhack.so')

    def __init__(self):
        self.settings = {}
        self.load_settings()
        self.running = False
        self.waiting_for_key = False
        self.last_pressed_key = None
        self.pressed_proton_keys = set()
        self.linux_active = {}
        self.latest_version_tag = None
        self.install_progress = 0
        self.install_status = "idle"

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

    async def check_proton_speedhack(self, *args, **kwargs):
        """Читает config.vdf и проверяет, выбран ли proton-speedhack для данной игры"""
        payload = kwargs if kwargs else (args[0] if args and isinstance(args[0], dict) else {})
        app_id = payload.get("app_id", "0")
        decky_plugin.logger.info(f"check_proton_speedhack called for app_id: {app_id}")
        
        import re
        path1 = "/home/deck/.steam/steam/config/config.vdf"
        path2 = "/home/deck/.local/share/Steam/config/config.vdf"
        content = ""
        if os.path.exists(path1):
            with open(path1, "r") as f: content = f.read()
        elif os.path.exists(path2):
            with open(path2, "r") as f: content = f.read()
        else:
            decky_plugin.logger.info("config.vdf not found")
            return False
            
        # Проверяем для конкретной игры
        pattern = f'"{app_id}"\\s*{{[^}}]*"name"\\s*"proton-speedhack[^"]*"'
        if re.search(pattern, content, re.IGNORECASE):
            decky_plugin.logger.info(f"Found specific match for {app_id}")
            return True
            
        # Проверяем глобальную настройку
        pattern_global = r'"0"\s*\{[^}]*"name"\s*"proton-speedhack[^"]*"'
        if re.search(pattern_global, content, re.IGNORECASE):
            decky_plugin.logger.info("Found global match")
            return True
            
        decky_plugin.logger.info("No match found")
        return False

    async def is_specific_proton_speedhack_installed(self, version_tag: str):
        dirs = [
            os.path.join(get_home_dir(), ".local/share/Steam/compatibilitytools.d"),
            os.path.join(get_home_dir(), ".steam/root/compatibilitytools.d")
        ]
        version_lower = version_tag.lower()
        decky_plugin.logger.info(f"is_specific_proton_speedhack_installed: checking for {version_tag} in {dirs}")
        for d in dirs:
            if os.path.isdir(d):
                try:
                    items = os.listdir(d)
                    decky_plugin.logger.info(f"Directory {d} contains: {items}")
                    for item in items:
                        if os.path.isdir(os.path.join(d, item)):
                            if item.lower() == version_lower:
                                decky_plugin.logger.info(f"Found match: {item}")
                                return True
                except Exception as e:
                    decky_plugin.logger.error(f"Error scanning compatibility directory {d}: {e}")
        decky_plugin.logger.info(f"No specific match found for {version_tag}")
        return False

    async def is_proton_speedhack_installed(self, *args, **kwargs):
        decky_plugin.logger.info(f"is_proton_speedhack_installed called. self.latest_version_tag is {self.latest_version_tag}")
        if self.latest_version_tag:
            res = await self.is_specific_proton_speedhack_installed(self.latest_version_tag)
            decky_plugin.logger.info(f"is_proton_speedhack_installed (specific) returning {res}")
            return res

        dirs = [
            os.path.join(get_home_dir(), ".local/share/Steam/compatibilitytools.d"),
            os.path.join(get_home_dir(), ".steam/root/compatibilitytools.d")
        ]
        for d in dirs:
            if os.path.isdir(d):
                try:
                    items = os.listdir(d)
                    decky_plugin.logger.info(f"Directory {d} contains (fallback): {items}")
                    for item in items:
                        if os.path.isdir(os.path.join(d, item)):
                            if item.lower().startswith("proton-speedhack"):
                                decky_plugin.logger.info(f"Found fallback match: {item}")
                                return True
                except Exception as e:
                    decky_plugin.logger.error(f"Error scanning compatibility directory {d}: {e}")
        decky_plugin.logger.info("is_proton_speedhack_installed (fallback) returning False")
        return False

    async def get_install_status(self, *args, **kwargs):
        return {
            "status": self.install_status,
            "progress": self.install_progress
        }

    async def install_proton_speedhack(self, *args, **kwargs):
        try:
            self.install_status = "fetching"
            self.install_progress = 0

            import urllib.request
            import tarfile
            import json
            import tempfile
            import ssl
            import shutil
            
            # Create an unverified SSL context to bypass SSL validation errors in Python environments
            # where root CA certificates are missing or misconfigured.
            ssl_context = ssl._create_unverified_context()
            
            req = urllib.request.Request("https://api.github.com/repos/LtSquigs/Proton-SpeedHack/releases/latest")
            req.add_header('User-Agent', 'Decky-Speedhack')
            
            def fetch_latest_release():
                with urllib.request.urlopen(req, context=ssl_context) as response:
                    return json.loads(response.read().decode('utf-8'))
            
            loop = asyncio.get_running_loop()
            data = await loop.run_in_executor(None, fetch_latest_release)
            
            tag_name = data.get('tag_name')
            if not tag_name:
                decky_plugin.logger.error("Proton-SpeedHack latest tag name not found")
                self.install_status = "failed"
                return False
                
            self.latest_version_tag = tag_name
            
            # Check if this specific version is already installed
            if await self.is_specific_proton_speedhack_installed(tag_name):
                decky_plugin.logger.info(f"Proton-SpeedHack version {tag_name} is already installed, skipping installation.")
                self.install_status = "success"
                self.install_progress = 100
                return True
                
            download_url = None
            for asset in data.get('assets', []):
                if asset.get('name', '').endswith('.tar.gz'):
                    download_url = asset['browser_download_url']
                    break
                    
            if not download_url:
                decky_plugin.logger.error("Proton-SpeedHack release tar.gz not found")
                self.install_status = "failed"
                return False
                
            tmp_dir = tempfile.mkdtemp()
            tmp_file = os.path.join(tmp_dir, "proton.tar.gz")
            target_dir = os.path.join(get_home_dir(), ".local/share/Steam/compatibilitytools.d/")
            
            self.install_status = "downloading"
            
            def do_download_and_install():
                try:
                    # Download with chunking to avoid huge memory spike or blocks
                    download_req = urllib.request.Request(download_url)
                    download_req.add_header('User-Agent', 'Decky-Speedhack')
                    with urllib.request.urlopen(download_req, context=ssl_context) as response:
                        total_size = int(response.headers.get('Content-Length', 0))
                        downloaded_size = 0
                        with open(tmp_file, "wb") as out_file:
                            while True:
                                chunk = response.read(1024 * 1024) # 1 MB chunks
                                if not chunk:
                                    break
                                out_file.write(chunk)
                                downloaded_size += len(chunk)
                                if total_size > 0:
                                    self.install_progress = int((downloaded_size / total_size) * 100)
                    
                    self.install_status = "extracting"
                    
                    # Clean up old proton-speedhack versions only after a successful download!
                    dirs = [
                        os.path.join(get_home_dir(), ".local/share/Steam/compatibilitytools.d"),
                        os.path.join(get_home_dir(), ".steam/root/compatibilitytools.d")
                    ]
                    for d in dirs:
                        if os.path.isdir(d):
                            for item in os.listdir(d):
                                if os.path.isdir(os.path.join(d, item)):
                                    if item.lower().startswith("proton-speedhack") and item.lower() != tag_name.lower():
                                        try:
                                            shutil.rmtree(os.path.join(d, item))
                                            decky_plugin.logger.info(f"Removed old Proton-SpeedHack directory: {item}")
                                        except Exception as e:
                                            decky_plugin.logger.error(f"Failed to remove old version {item}: {e}")
                    
                    os.makedirs(target_dir, exist_ok=True)
                    with tarfile.open(tmp_file, "r:gz") as tar:
                        tar.extractall(path=target_dir)
                        
                    os.remove(tmp_file)
                    os.rmdir(tmp_dir)
                    self.install_status = "success"
                except Exception as e:
                    self.install_status = "failed"
                    self.install_progress = 0
                    raise e
            
            await loop.run_in_executor(None, do_download_and_install)
            return True
        except Exception as e:
            self.install_status = "failed"
            self.install_progress = 0
            decky_plugin.logger.error(f"Failed to install Proton-SpeedHack: {e}")
            try:
                if 'tmp_file' in locals() and os.path.exists(tmp_file):
                    os.remove(tmp_file)
                if 'tmp_dir' in locals() and os.path.exists(tmp_dir):
                    shutil.rmtree(tmp_dir)
            except Exception:
                pass
            return False

    async def send_proton_signal(self, app_id: str, speed_factor: float, proton_toggle: int = 1, proton_keys: str = "page_down"):
        """Отправляет SIGUSR1 и SIGUSR2 с payload'ом для Proton-SpeedHack"""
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

            # Формируем payload (согласно документации):
            speed_int = int(speed_factor * 10)
            
            # SIGUSR1 Payload:
            # Бит 1 (>> 0): update_toggle (1)
            # Бит 2 (>> 1): toggle_value (proton_toggle)
            # Бит 3 (>> 2): toggle_speedhack (0, мы не триггерим хак прямо сейчас, только обновляем настройки)
            # Бит 4 (>> 3): update_speed (1) 
            #   (но т.к. предыдущий код работал со сдвигом скорости на 5, мы оставим 5 для скорости, 
            #    а обновление тумблера поместим в 0 и 1 биты)
            payload_sigusr1 = (1 << 0) | (proton_toggle << 1) | (1 << 4) | (speed_int << 5)
            payload_toggle = (1 << 2)  # Бит 2 (>> 2): toggle_speedhack (для двойного клика)
            
            # SIGUSR2 Payload:
            keys_list = proton_keys.split(',')
            vk_codes = []
            for k in keys_list:
                k = k.strip().lower()
                vk = PROTON_VK_MAPPING.get(k, 0)
                vk_codes.append(vk)
            
            # Дополняем до 4 кнопок нулями
            while len(vk_codes) < 4:
                vk_codes.append(0)
                
            payload_sigusr2 = (vk_codes[0] & 0xFF) | ((vk_codes[1] & 0xFF) << 8) | ((vk_codes[2] & 0xFF) << 16) | ((vk_codes[3] & 0xFF) << 24)
            
            # Отправляем сигналы через ctypes
            libc = ctypes.CDLL("libc.so.6")
            
            class union_sigval(ctypes.Union):
                _fields_ = [("sival_int", ctypes.c_int),
                            ("sival_ptr", ctypes.c_void_p)]
            
            sigqueue = libc.sigqueue
            sigqueue.argtypes = [ctypes.c_int, ctypes.c_int, union_sigval]
            sigqueue.restype = ctypes.c_int
            
            import time
            
            # Отправляем SIGUSR1 (скорость + тумблер)
            val_sigusr1 = union_sigval()
            val_sigusr1.sival_int = payload_sigusr1
            res1 = sigqueue(steam_pid, signal.SIGUSR1, val_sigusr1)
            
            # Отправляем SIGUSR2 (кнопки)
            val_sigusr2 = union_sigval()
            val_sigusr2.sival_int = payload_sigusr2
            res2 = sigqueue(steam_pid, signal.SIGUSR2, val_sigusr2)
            
            # Эмуляция двойного нажатия для мгновенного применения скорости, если игра уже работает
            val_toggle = union_sigval()
            val_toggle.sival_int = payload_toggle
            
            time.sleep(0.01)
            res3 = sigqueue(steam_pid, signal.SIGUSR1, val_toggle)
            time.sleep(0.01)
            res4 = sigqueue(steam_pid, signal.SIGUSR1, val_toggle)
            
            if res1 == 0 and res2 == 0 and res3 == 0 and res4 == 0:
                decky_plugin.logger.info(f"Proton-SpeedHack: Сигналы успешно отправлены (PID: {steam_pid}, скорость: {speed_factor}, toggle: {proton_toggle}, keys: {proton_keys})")
                return True
            else:
                decky_plugin.logger.error(f"Proton-SpeedHack: Ошибка отправки сигналов (коды: {res1}, {res2}, {res3}, {res4})")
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
            val = 1.0
            if enabled:
                if mode == "native":
                    # For native (Linux) mode, we start off (1.0) unless it was already toggled active
                    is_active = self.linux_active.get(app_id, False)
                    val = speed_factor if is_active else 1.0
                else:
                    val = speed_factor
                    
            with open(f"/tmp/decky_speedhack_{app_id}", "w") as f:
                f.write(str(val))
        except Exception as e:
            decky_plugin.logger.error(f"Не удалось записать динамический конфиг: {e}")
        
        # Динамическое обновление для режима Proton-SpeedHack
        if mode == "proton":
            target_speed = speed_factor if enabled else 1.0
            # Запускаем таск отправки сигнала в фон, чтобы не блокировать интерфейс
            asyncio.create_task(self.send_proton_signal(app_id, target_speed, proton_toggle, proton_keys))
        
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

    async def fetch_latest_proton_version(self):
        try:
            import urllib.request
            import json
            import ssl
            
            ssl_context = ssl._create_unverified_context()
            req = urllib.request.Request("https://api.github.com/repos/LtSquigs/Proton-SpeedHack/releases/latest")
            req.add_header('User-Agent', 'Decky-Speedhack')
            
            def fetch():
                with urllib.request.urlopen(req, context=ssl_context) as response:
                    return json.loads(response.read().decode('utf-8'))
                    
            loop = asyncio.get_running_loop()
            data = await loop.run_in_executor(None, fetch)
            
            tag_name = data.get('tag_name')
            if tag_name:
                self.latest_version_tag = tag_name
                decky_plugin.logger.info(f"Fetched latest Proton-SpeedHack version tag: {tag_name}")
        except Exception as e:
            decky_plugin.logger.error(f"Failed to fetch latest Proton-SpeedHack version in background: {e}")

    async def _main(self):
        decky_plugin.logger.info("Decky-Speedhack инициализирован!")
        self.running = True
        asyncio.create_task(self.hotkey_daemon())
        asyncio.create_task(self.fetch_latest_proton_version())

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
                    if ev_type == 1 and ev_value in [0, 1]:
                        key_name = f"KEY_{KEY_NAMES.get(ev_code, str(ev_code))}"
                        is_down = (ev_value == 1)
                        
                        if is_down and self.waiting_for_key:
                            self.last_pressed_key = key_name
                            self.waiting_for_key = False
                            continue
                            
                        await self._handle_hotkey(key_name, is_down)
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

    async def _handle_hotkey(self, key_name: str, is_down: bool):
        proton_key = evdev_to_proton(key_name)
        if is_down:
            self.pressed_proton_keys.add(proton_key)
        else:
            self.pressed_proton_keys.discard(proton_key)
            
        for app_id, data in self.settings.items():
            if not data.get("enabled"):
                continue
                
            # Проверка пресетов (срабатывают только при нажатии)
            if is_down:
                presets = data.get("presets", [])
                for p in presets:
                    if isinstance(p, dict) and p.get("key") == key_name:
                        speed = p.get("speed")
                        if speed:
                            decky_plugin.logger.info(f"Hotkey {key_name} triggered for {app_id}, applying speed {speed}")
                            await self._apply_speed_internal(app_id, float(speed), data)
                            
            # Проверка глобальной активации (только для Linux/Native режима)
            mode = data.get("mode", "native")
            if mode == "safe": mode = "native"
            
            if mode == "native":
                req_keys_str = data.get("proton_keys", "")
                if not req_keys_str: continue
                req_keys = set(k.strip().lower() for k in req_keys_str.split(",") if k.strip())
                if not req_keys: continue
                
                all_pressed = req_keys.issubset(self.pressed_proton_keys)
                was_active = self.linux_active.get(app_id, False)
                speed = data.get("speed_factor", 1.0)
                is_toggled = data.get("proton_toggle", 1) == 0 # 0 = Зажимать (Hold), 1 = Тумблер (Toggle)
                
                if is_toggled:
                    # Режим Удержания
                    if all_pressed != was_active:
                        self.linux_active[app_id] = all_pressed
                        self._write_tmp_speed(app_id, speed if all_pressed else 1.0)
                else:
                    # Режим Тумблера (срабатывает только при ПОЛНОМ нажатии комбинации)
                    if all_pressed and is_down and proton_key in req_keys:
                        new_state = not was_active
                        self.linux_active[app_id] = new_state
                        self._write_tmp_speed(app_id, speed if new_state else 1.0)

    def _write_tmp_speed(self, app_id: str, speed: float):
        try:
            with open(f"/tmp/decky_speedhack_{app_id}", "w") as f:
                f.write(str(speed))
        except Exception:
            pass

    async def _apply_speed_internal(self, app_id: str, speed: float, game_data: dict):
        game_data["speed_factor"] = speed
        self.settings[app_id] = game_data
        self.save_settings()
        
        mode = game_data.get("mode", "native")
        if mode == "safe":
            mode = "native"
        
        if mode == "native":
            # Пишем только если режим сейчас активирован
            if self.linux_active.get(app_id, False):
                self._write_tmp_speed(app_id, speed)
            
        if mode == "proton":
            await self.send_proton_signal(app_id, speed, game_data.get("proton_toggle", 1), game_data.get("proton_keys", "page_down"))