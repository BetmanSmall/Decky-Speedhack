import {
  PanelSection,
  PanelSectionRow,
  ToggleField,
  SliderField,
  TextField,
  Field,
  Focusable,
  ButtonItem,
  DropdownItem,
  definePlugin,
  Router,
  Navigation,
  showModal,
  ConfirmModal
} from "@decky/ui";
import { useState, useEffect, useRef } from "react";
import { FaTachometerAlt } from "react-icons/fa";
import { call, toaster } from "@decky/api";
import { translations } from "./locales";

function Content() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [lang, setLang] = useState<"en" | "ru">("en");
  const [enabled, setEnabled] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(1.0);
  const [speedStr, setSpeedStr] = useState<string>("1.0");
  type Preset = { speed: number; key: string | null };
  const [mode, setMode] = useState<string>("native");
  const [appId, setAppId] = useState<string>("0");
  const [showGlobalManager, setShowGlobalManager] = useState<boolean>(() => {
    return localStorage.getItem("decky-speedhack-show-global-manager") === "true";
  });
  const [globalPresetLists, setGlobalPresetLists] = useState<Record<string, Preset[]>>({});
  const [globalPresetName, setGlobalPresetName] = useState<string>(() => {
    return localStorage.getItem("decky-speedhack-global-preset-name") || "";
  });
  const [isProtonInstalled, setIsProtonInstalled] = useState<boolean>(false);
  const [recommendedMode, setRecommendedMode] = useState<"native" | "proton">("native");
  
  const [isInstalling, setIsInstalling] = useState<boolean>(false);
  const [installProgress, setInstallProgress] = useState<number>(0);
  const [installStatus, setInstallStatus] = useState<string>("idle");
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const [protonToggle, setProtonToggle] = useState<number>(1);
  const [protonKey, setProtonKey] = useState<string>("page_down");
  const [waitingProtonKey, setWaitingProtonKey] = useState<number | null>(null);
  type ActiveGame = { id: string; mode: string };
  const [activeGames, setActiveGames] = useState<ActiveGame[]>([]);
  const [isActiveGamesExpanded, setIsActiveGamesExpanded] = useState<boolean>(() => {
    return localStorage.getItem("decky-speedhack-active-games-expanded") === "true";
  });
  const [isNativeExpanded, setIsNativeExpanded] = useState<boolean>(() => {
    const saved = localStorage.getItem("decky-speedhack-native-expanded");
    return saved !== null ? saved === "true" : true;
  });
  const [isProtonExpanded, setIsProtonExpanded] = useState<boolean>(() => {
    const saved = localStorage.getItem("decky-speedhack-proton-expanded");
    return saved !== null ? saved === "true" : true;
  });
  const [isProtonAdvancedExpanded, setIsProtonAdvancedExpanded] = useState<boolean>(() => {
    return localStorage.getItem("decky-speedhack-proton-advanced-expanded") === "true";
  });
  const [presets, setPresets] = useState<Preset[]>([]);
  const [waitingKey, setWaitingKey] = useState<number | null>(null);
  const [isPresetsExpanded, setIsPresetsExpanded] = useState<boolean>(() => {
    return localStorage.getItem("decky-speedhack-presets-expanded") === "true";
  });
  const [focusedBtn, setFocusedBtn] = useState<string | null>(null);

  const focusProps = (name: string) => ({
    id: name,
    onFocus: () => setFocusedBtn(name),
    onBlur: () => setFocusedBtn(null)
  });

  useEffect(() => {
    localStorage.setItem("decky-speedhack-active-games-expanded", isActiveGamesExpanded.toString());
  }, [isActiveGamesExpanded]);

  useEffect(() => {
    localStorage.setItem("decky-speedhack-native-expanded", isNativeExpanded.toString());
  }, [isNativeExpanded]);

  useEffect(() => {
    localStorage.setItem("decky-speedhack-proton-expanded", isProtonExpanded.toString());
  }, [isProtonExpanded]);

  useEffect(() => {
    localStorage.setItem("decky-speedhack-proton-advanced-expanded", isProtonAdvancedExpanded.toString());
  }, [isProtonAdvancedExpanded]);

  useEffect(() => {
    localStorage.setItem("decky-speedhack-presets-expanded", isPresetsExpanded.toString());
  }, [isPresetsExpanded]);

  useEffect(() => {
    localStorage.setItem("decky-speedhack-show-global-manager", showGlobalManager.toString());
  }, [showGlobalManager]);

  useEffect(() => {
    localStorage.setItem("decky-speedhack-global-preset-name", globalPresetName);
  }, [globalPresetName]);

  useEffect(() => {
    if (appId !== "0") {
      const savedAppId = localStorage.getItem("decky-speedhack-last-app-id-for-preset") || "";
      if (appId !== savedAppId) {
        // @ts-ignore
        const details = window.appDetailsStore?.GetAppDetails(parseInt(appId));
        const gameName = details?.strDisplayName || "";
        if (gameName) {
          setGlobalPresetName(gameName);
          localStorage.setItem("decky-speedhack-last-app-id-for-preset", appId);
        }
      }
    }
  }, [appId, showGlobalManager]);

  const lastFocusRef = useRef<string | null>(null);
  useEffect(() => {
    lastFocusRef.current = focusedBtn;
    if (!focusedBtn) return;
    const timer = setTimeout(() => {
      if (lastFocusRef.current === focusedBtn) {
        localStorage.setItem("decky-speedhack-last-focus", focusedBtn);
      }
    }, 100);
    return () => clearTimeout(timer);
  }, [focusedBtn]);

  const [focusRestored, setFocusRestored] = useState<boolean>(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setFocusRestored(true);
    }, 1200);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (focusRestored) return;
    const lastFocusedId = localStorage.getItem("decky-speedhack-last-focus");
    if (!lastFocusedId) {
      setFocusRestored(true);
      return;
    }
    const doc = containerRef.current?.ownerDocument || document;
    const element = doc.getElementById(lastFocusedId);
    
    console.log(`[Speedhack Focus Debug] ID from storage: ${lastFocusedId}, element found: ${!!element}`);

    if (element) {
      const timer = setTimeout(() => {
        let focusedEl: HTMLElement | null = null;
        
        let focusableChild = element.querySelector('input, button, select') as HTMLElement | null;
        if (!focusableChild) {
          const descendants = element.querySelectorAll('[tabindex="0"], .Focusable');
          if (descendants.length > 0) {
            focusableChild = descendants[descendants.length - 1] as HTMLElement;
          }
        }
        
        if (focusableChild) {
          focusableChild.focus();
          focusableChild.scrollIntoView?.({ block: "nearest" });
          focusedEl = focusableChild;
        } else {
          element.focus();
          element.scrollIntoView?.({ block: "nearest" });
          focusedEl = element;
        }
        
        console.log(`[Speedhack Focus Debug] Focus target: ${focusedEl ? (focusedEl.tagName + "." + focusedEl.className) : "none"}`);
        setFocusRestored(true);
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [enabled, mode, appId, activeGames, presets, globalPresetLists, focusRestored]);


  const getStatusText = (status: string, progress: number) => {
    const isRu = lang === "ru";
    if (status === "fetching") {
      return isRu ? "Получение релиза..." : "Fetching release...";
    }
    if (status === "downloading") {
      return isRu ? `Загрузка: ${progress}%` : `Downloading: ${progress}%`;
    }
    if (status === "extracting") {
      return isRu ? "Распаковка..." : "Extracting...";
    }
    return isRu ? "Установка..." : "Installing...";
  };

  const checkProtonInstalled = async () => {
    try {
      const res: any = await call("is_proton_speedhack_installed");
      setIsProtonInstalled(res?.result !== undefined ? res.result : res);
    } catch (e) {
      console.warn("Failed to check proton status", e);
    }
  };

  const handleInstallProton = async () => {
    if (isProtonInstalled || isInstalling) return;
    setIsInstalling(true);
    setInstallProgress(0);
    setInstallStatus("fetching");
    toaster.toast({ title: t("installingProton"), body: "...", duration: 3000 });
    
    try {
      call("install_proton_speedhack");
      
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
      
      pollIntervalRef.current = setInterval(async () => {
        try {
          const res: any = await call("get_install_status");
          const data = res?.result !== undefined ? res.result : res;
          if (data) {
            setInstallStatus(data.status || "idle");
            setInstallProgress(data.progress || 0);
            
            if (data.status === "success") {
              if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
              setIsInstalling(false);
              toaster.toast({ title: t("installSuccessTitle"), body: t("installSuccessBody"), duration: 6000 });
              checkProtonInstalled();
            } else if (data.status === "failed") {
              if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
              setIsInstalling(false);
              toaster.toast({ title: t("installFailed"), body: "", duration: 4000 });
              checkProtonInstalled();
            }
          }
        } catch (err) {
          console.warn("Error polling install status", err);
        }
      }, 500);
    } catch (e) {
      setIsInstalling(false);
      toaster.toast({ title: t("installFailed"), body: "", duration: 4000 });
    }
  };

  useEffect(() => {
    const savedLang = localStorage.getItem("decky-speedhack-lang") as "en" | "ru";
    if (savedLang && (savedLang === "en" || savedLang === "ru")) {
      setLang(savedLang);
    } else {
      const sysLang = window.navigator.language || "";
      setLang(sysLang.toLowerCase().startsWith("ru") ? "ru" : "en");
    }
  }, []);

  const t = (key: keyof typeof translations["en"]) => {
    return translations[lang][key] || translations["en"][key];
  };

  const updateLang = (newLang: "en" | "ru") => {
    setLang(newLang);
    localStorage.setItem("decky-speedhack-lang", newLang);
  };

  const getSmartKeys = (keysString: string, t: any) => {
    const keysArr = keysString.split(',').map(k => k.trim()).filter(k => k);
    if (keysArr.length === 0) return "";
    
    const displayKeys = keysArr.map(k => {
      const parts = k.split('_');
      return parts.map(p => p.charAt(0).toUpperCase() + p.slice(1)).join(' ');
    });
    
    if (keysArr.length > 1) {
       return `${t("simultaneously")}${displayKeys.join(' + ')} `;
    }
    return `${displayKeys[0]} `;
  };

  const mapEvdevToProtonKey = (evdevKey: string): string => {
    let k = evdevKey.replace('KEY_', '').toLowerCase();
    
    // Numpad mapping
    if (k.startsWith('kp')) {
      if (k === 'kpdot') return 'decimal';
      if (k === 'kpslash') return 'divide';
      if (k === 'kpasterisk') return 'multiply';
      if (k === 'kpminus') return 'subtract';
      if (k === 'kpplus') return 'add';
      if (k === 'kpenter') return 'enter';
      if (k === 'kpcomma') return 'separator';
      k = k.replace('kp', 'num');
    }
    
    // Special keys mapping
    const specialMap: Record<string, string> = {
      'semicolon': 'semicolon', 'equal': 'plus', 'comma': 'comma',
      'minus': 'minus', 'dot': 'period', 'slash': 'forward_slash',
      'backslash': 'back_slash', 'leftbrace': 'left_bracket',
      'rightbrace': 'right_bracket', 'apostrophe': 'quote',
      'grave': 'tilde', 'backspace': 'back', 'enter': 'enter',
      'leftshift': 'shift', 'rightshift': 'shift',
      'leftctrl': 'control', 'rightctrl': 'control',
      'leftalt': 'alt', 'rightalt': 'alt',
      'leftmeta': 'left_win', 'rightmeta': 'right_win',
      'capslock': 'caps_lock', 'esc': 'esc', 'space': 'space',
      'pageup': 'page_up', 'pagedown': 'page_down', 'end': 'end',
      'home': 'home', 'insert': 'insert', 'delete': 'delete',
      'up': 'up', 'down': 'down', 'left': 'left', 'right': 'right',
      'numlock': 'numlock', 'tab': 'tab'
    };
    
    const finalKey = specialMap[k] || k;
    
    const allowedKeys = [
      '0', '1', '2', '3', '4', '5', '6', '7', '8', '9',
      'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm', 'n', 'o', 'p', 'q', 'r', 's', 't', 'u', 'v', 'w', 'x', 'y', 'z',
      'f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7', 'f8', 'f9', 'f10', 'f11', 'f12',
      'semicolon', 'plus', 'comma', 'minus', 'period', 'forward_slash', 'back_slash',
      'left_bracket', 'right_bracket', 'quote', 'tilde', 'back', 'tab', 'enter',
      'shift', 'control', 'alt', 'left_win', 'right_win', 'caps_lock', 'esc', 'space',
      'page_up', 'page_down', 'end', 'home', 'insert', 'delete',
      'up', 'down', 'left', 'right',
      'num0', 'num1', 'num2', 'num3', 'num4', 'num5', 'num6', 'num7', 'num8', 'num9',
      'multiply', 'add', 'separator', 'subtract', 'decimal', 'divide', 'numlock'
    ];

    return allowedKeys.includes(finalKey) ? finalKey : 'page_down';
  };

  const fetchActiveGames = async () => {
    try {
      const res: any = await call("get_all_active_games");
      const games = res?.result !== undefined ? res.result : res;
      if (Array.isArray(games)) {
        setActiveGames(games);
      }
    } catch (e) {
      console.warn(t("warnGetGames"), e);
    }
  };

  const loadGlobalPresets = async () => {
    try {
      const res: any = await call("get_global_preset_lists");
      const data = res?.result !== undefined ? res.result : res;
      setGlobalPresetLists(data || {});
    } catch (e) {
      console.warn("Failed to load global presets", e);
    }
  };

  const saveGlobalPresetList = () => {
    if (!globalPresetName.trim()) return;
    call("save_global_preset_list", { name: globalPresetName.trim(), presets }).then(() => {
      loadGlobalPresets();
    });
  };

  const deleteGlobalPresetList = (name: string) => {
    call("delete_global_preset_list", { name }).then(() => {
      loadGlobalPresets();
    });
  };

  useEffect(() => {
    let currentApp = "0";
    try {
      currentApp = Router.MainRunningApp?.appid?.toString() || "0";
      if (currentApp === "0") {
        const urlMatch = window.location.pathname.match(/\/(?:app|appproperties|library\/appproperties|collection\/[^\/]+)\/(\d+)/i) || window.location.pathname.match(/\/(\d{4,12})/);
        if (urlMatch) {
          currentApp = urlMatch[1];
        }
      }
    } catch (e) {
      console.warn(t("warnGetAppId"), e);
    }

    setAppId(currentApp);

    call("get_game_settings", { app_id: currentApp })
      .then((res: any) => {
        if (res) {
          const data = res.result !== undefined ? res.result : res;
          setEnabled(data.enabled || false);
          setSpeed(data.speed_factor || 1.0);
          setSpeedStr(data.speed_factor?.toString() || "1.0");

          let initialMode = data.mode || "native";
          try {
            // @ts-ignore
            const details = window.appDetailsStore?.GetAppDetails(parseInt(currentApp));
            const compatTool = (details?.strCompatToolName || details?.strCompatToolDisplayName || "").toLowerCase();
            
            // If compatibility tool name contains 'proton', we recommend Proton mode
            if (compatTool.includes("proton")) {
              setRecommendedMode("proton");
            } else {
              setRecommendedMode("native");
            }

            if (!data.has_saved_mode) {
              if (compatTool.includes("proton-speedhack-")) {
                initialMode = "proton";
              }
            }
          } catch (e) { }
          setMode(initialMode);
          setPresets(data.presets || []);
          setProtonToggle(data.proton_toggle !== undefined ? data.proton_toggle : 1);
          setProtonKey(data.proton_keys || "page_down");
        }
      })
      .catch((e) => {
        console.error(t("errLoadSettings"), e);
      });

    fetchActiveGames();
    loadGlobalPresets();
    checkProtonInstalled();

    const resumeStatusCheck = async () => {
      try {
        const res: any = await call("get_install_status");
        const data = res?.result !== undefined ? res.result : res;
        if (data && (data.status === "downloading" || data.status === "extracting" || data.status === "fetching")) {
          setIsInstalling(true);
          setInstallStatus(data.status);
          setInstallProgress(data.progress);
          
          if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
          pollIntervalRef.current = setInterval(async () => {
            try {
              const pollRes: any = await call("get_install_status");
              const pollData = pollRes?.result !== undefined ? pollRes.result : pollRes;
              if (pollData) {
                setInstallStatus(pollData.status || "idle");
                setInstallProgress(pollData.progress || 0);
                
                if (pollData.status === "success") {
                  if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
                  setIsInstalling(false);
                  checkProtonInstalled();
                } else if (pollData.status === "failed" || pollData.status === "idle") {
                  if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
                  setIsInstalling(false);
                  checkProtonInstalled();
                }
              }
            } catch (err) {
              if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
              setIsInstalling(false);
            }
          }, 500);
        }
      } catch (e) {}
    };
    resumeStatusCheck();

    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateSettings = async (newEnabled: boolean, newSpeed: number, newMode: string = mode, newPresets: Preset[] = presets, fromText: boolean = false, newProtonToggle: number = protonToggle, newProtonKey: string = protonKey) => {
    const wasEnabled = enabled;
    setEnabled(newEnabled);
    setSpeed(newSpeed);
    if (!fromText) {
      setSpeedStr(newSpeed.toString());
    }
    setMode(newMode);
    setPresets(newPresets);
    setProtonToggle(newProtonToggle);
    setProtonKey(newProtonKey);

    // @ts-ignore
    const details = window.appDetailsStore?.GetAppDetails(parseInt(appId));
    let currentOptions = details?.strLaunchOptions || "";

    let cleanOptions = currentOptions.replace(/LD_PRELOAD="[^"]*speedhack\.so" SPEEDHACK_APPID=\d+/g, "").trim();
    cleanOptions = cleanOptions.replace(/LD_PRELOAD="[^"]*speedhack\.so"[^%]*%command%/g, "").trim();
    cleanOptions = cleanOptions.replace(/SPEEDHACK_SPEED=\d*\.?\d* SPEEDHACK_TOGGLE=[01] SPEEDHACK_KEYS=[a-z0-9_,]+/g, "").trim();
    cleanOptions = cleanOptions.replace(/\s+/g, ' ').trim();

    let targetOptions = cleanOptions;

    if (newMode === "native") {
      if (newEnabled) {
        const preloadStr = `LD_PRELOAD="/home/deck/homebrew/plugins/Decky-Speedhack/backend/out/speedhack.so" SPEEDHACK_APPID=${appId}`;
        targetOptions = cleanOptions ? `${preloadStr} ${cleanOptions}` : `${preloadStr} %command%`;
      } else if (wasEnabled) {
        try {
          const res: any = await call("get_game_settings", { app_id: appId });
          const data = res?.result !== undefined ? res.result : res;
          if (typeof data?.original_launch_options === 'string' && data.original_launch_options !== "") {
            targetOptions = data.original_launch_options;
          }
        } catch (e) { }
      }
    } else if (newMode === "proton") {
      if (newEnabled) {
        const protonStr = `SPEEDHACK_SPEED=${newSpeed} SPEEDHACK_TOGGLE=${newProtonToggle} SPEEDHACK_KEYS=${newProtonKey}`;
        targetOptions = cleanOptions ? `${protonStr} ${cleanOptions}` : `${protonStr} %command%`;
      } else if (wasEnabled) {
        try {
          const res: any = await call("get_game_settings", { app_id: appId });
          const data = res?.result !== undefined ? res.result : res;
          if (typeof data?.original_launch_options === 'string' && data.original_launch_options !== "") {
            targetOptions = data.original_launch_options;
          }
        } catch (e) { }
      }
    }

    await call("apply_game_settings", { app_id: appId, enabled: newEnabled, speed_factor: newSpeed, original_launch_options: cleanOptions, mode: newMode, presets: newPresets, proton_toggle: newProtonToggle, proton_keys: newProtonKey });

    try {
      if (targetOptions !== details?.strLaunchOptions) {
        // @ts-ignore
        window.SteamClient?.Apps?.SetAppLaunchOptions(parseInt(appId), targetOptions);
        console.log(`Speedhack: Обновлены параметры запуска: ${targetOptions}`);
      }
    } catch (e) {
      console.warn(t("warnUpdateLaunch"), e);
    }

    fetchActiveGames();
  };

  const restoreGame = async (targetAppId: string) => {
    try {
      const res: any = await call("get_game_settings", { app_id: targetAppId });
      const data = res?.result !== undefined ? res.result : res;
      let originalOptions = data?.original_launch_options;

      if (typeof originalOptions !== 'string' || originalOptions === "") {
        // @ts-ignore
        const details = window.appDetailsStore?.GetAppDetails(parseInt(targetAppId));
        originalOptions = details?.strLaunchOptions || "";
        originalOptions = originalOptions.replace(/LD_PRELOAD="[^"]*speedhack\.so" SPEEDHACK_APPID=\d+/g, "").trim();
        originalOptions = originalOptions.replace(/LD_PRELOAD="[^"]*speedhack\.so"[^%]*%command%/g, "").trim();
        originalOptions = originalOptions.replace(/SPEEDHACK_SPEED=\d*\.?\d* SPEEDHACK_TOGGLE=[01] SPEEDHACK_KEYS=[a-z0-9_,]+/g, "").trim();
        originalOptions = originalOptions.replace(/\s+/g, ' ').trim();
      }

      await call("apply_game_settings", {
        app_id: targetAppId,
        enabled: false,
        speed_factor: 1.0,
        original_launch_options: "",
        mode: data?.mode || "native",
        delete_settings: true
      });

      // @ts-ignore
      window.SteamClient?.Apps?.SetAppLaunchOptions(parseInt(targetAppId), originalOptions);

      if (targetAppId === appId) {
        setEnabled(false);
      }

      toaster.toast({
        title: t("toastRemovedTitle"),
        body: t("toastRemovedBody"),
        duration: 3000,
      });

      fetchActiveGames();
    } catch (e) {
      console.warn(t("errRestore"), e);
    }
  };

  const speedToSlider = (s: number) => {
    if (s <= 2.0) return Math.round((s - 0.1) / 0.1);
    if (s <= 10.0) return 19 + Math.round((s - 2.0) / 1.0);
    if (s <= 100.0) return 27 + Math.round((s - 10.0) / 10.0);
    return 36 + Math.round((s - 100.0) / 50.0);
  };

  const sliderToSpeed = (v: number) => {
    if (v <= 19) return parseFloat((0.1 + v * 0.1).toFixed(1));
    if (v <= 27) return 2.0 + (v - 19) * 1.0;
    if (v <= 36) return 10.0 + (v - 27) * 10.0;
    return 100.0 + (v - 36) * 50.0;
  };

  const showInstructionModal = () => {
    showModal(
      <ConfirmModal
        strTitle={t("instructionTitle")}
        strDescription={
          !enabled ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ padding: '10px', borderRadius: '6px', background: 'rgba(255, 255, 255, 0.02)', border: '1px solid rgba(255, 255, 255, 0.05)' }}>
                <h4 style={{ margin: '0 0 8px 0', color: '#1a9fff', fontSize: '14px', fontWeight: 'bold' }}>{t("modeNative")}</h4>
                <div style={{ whiteSpace: 'pre-wrap', lineHeight: '1.4', fontSize: '13px', color: '#dedede' }}>
                  {t("instructionNative")}
                </div>
              </div>
              <div style={{ padding: '10px', borderRadius: '6px', background: 'rgba(255, 255, 255, 0.02)', border: '1px solid rgba(255, 255, 255, 0.05)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <h4 style={{ margin: '0 0 8px 0', color: '#1a9fff', fontSize: '14px', fontWeight: 'bold' }}>{t("modeProton")}</h4>
                <div style={{ whiteSpace: 'pre-wrap', lineHeight: '1.4', fontSize: '13px', color: '#dedede' }}>
                  {t("instructionProton")}
                </div>
                <ButtonItem
                  layout="below"
                  onClick={handleInstallProton}
                  disabled={isProtonInstalled || isInstalling}
                  // @ts-ignore
                  style={{ marginTop: '8px' }}
                >
                  {isProtonInstalled ? t("btnProtonInstalled") : (isInstalling ? getStatusText(installStatus, installProgress) : t("btnInstallProton"))}
                </ButtonItem>
                {isInstalling && (
                  <div style={{ marginTop: '6px', width: '100%' }}>
                    <div style={{ background: 'rgba(255,255,255,0.07)', borderRadius: '4px', height: '6px', width: '100%', overflow: 'hidden' }}>
                      <div style={{ background: '#1a9fff', width: `${installProgress}%`, height: '100%', borderRadius: '4px', transition: 'width 0.2s ease-in-out' }} />
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : mode === "native" ? (
            <div style={{ whiteSpace: 'pre-wrap', lineHeight: '1.4', fontSize: '14px', color: '#dedede' }}>
              {t("instructionNative")}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ whiteSpace: 'pre-wrap', lineHeight: '1.4', fontSize: '14px', color: '#dedede' }}>
                {t("instructionProton")}
              </div>
              <ButtonItem
                layout="below"
                onClick={handleInstallProton}
                disabled={isProtonInstalled || isInstalling}
                // @ts-ignore
                style={{ marginTop: '8px' }}
              >
                {isProtonInstalled ? t("btnProtonInstalled") : (isInstalling ? getStatusText(installStatus, installProgress) : t("btnInstallProton"))}
              </ButtonItem>
              {isInstalling && (
                <div style={{ marginTop: '6px', width: '100%' }}>
                  <div style={{ background: 'rgba(255,255,255,0.07)', borderRadius: '4px', height: '6px', width: '100%', overflow: 'hidden' }}>
                    <div style={{ background: '#1a9fff', width: `${installProgress}%`, height: '100%', borderRadius: '4px', transition: 'width 0.2s ease-in-out' }} />
                  </div>
                </div>
              )}
            </div>
          )
        }
        bDestructiveWarning={false}
        onOK={() => {}}
        strOKButtonText="OK"
      />
    );
  };

  return (
    <div ref={containerRef}>
      <PanelSection title={t("titleSettings")}>
        {appId === "0" ? (
          <PanelSectionRow>
            <div style={{ padding: '8px 0', textAlign: 'center', color: '#a0a0a0' }}>
              <div {...focusProps("open-github")}>
                <ButtonItem
                  layout="below"
                  onClick={() => Navigation.NavigateToExternalWeb("https://github.com/BetmanSmall/Decky-Speedhack")}
                >
                  {t("openGithub")}
                </ButtonItem>
              </div>
              {t("noGameDesc").split("\n\n").map((paragraph, idx) => (
                <Focusable
                  key={idx}
                  {...focusProps(`paragraph-${idx}`)}
                  // @ts-ignore
                  focusable={true}
                  style={{
                    marginTop: '10px',
                    padding: '12px',
                    borderRadius: '8px',
                    textAlign: 'left',
                    background: focusedBtn === `paragraph-${idx}` ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.03)',
                    border: focusedBtn === `paragraph-${idx}` ? '1px solid #1a9fff' : '1px solid rgba(255, 255, 255, 0.05)',
                    display: 'block',
                    boxShadow: focusedBtn === `paragraph-${idx}` ? '0 0 8px rgba(26, 159, 255, 0.2)' : 'none',
                    transition: 'background 0.2s, border-color 0.2s, box-shadow 0.2s'
                  }}
                >
                  <div style={{ whiteSpace: 'pre-wrap', lineHeight: '1.4', color: focusedBtn === `paragraph-${idx}` ? '#ffffff' : '#d0d0d0', fontSize: '13px' }}>
                    {paragraph}
                  </div>
                </Focusable>
              ))}
              <div {...focusProps("install-proton-main")} style={{ marginTop: '12px' }}>
                <ButtonItem
                  layout="below"
                  onClick={handleInstallProton}
                  disabled={isProtonInstalled || isInstalling}
                >
                  {isProtonInstalled ? t("btnProtonInstalled") : (isInstalling ? getStatusText(installStatus, installProgress) : t("btnInstallProton"))}
                </ButtonItem>
              </div>
              {isInstalling && (
                <div style={{ marginTop: '8px', width: '100%', padding: '0 4px' }}>
                  <div style={{ background: 'rgba(255,255,255,0.07)', borderRadius: '4px', height: '6px', width: '100%', overflow: 'hidden' }}>
                    <div style={{ background: '#1a9fff', width: `${installProgress}%`, height: '100%', borderRadius: '4px', transition: 'width 0.2s ease-in-out' }} />
                  </div>
                </div>
              )}
            </div>
          </PanelSectionRow>
        ) : (
          <>
            <PanelSectionRow>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', padding: '4px 0 12px 0', borderBottom: '1px solid #32353a', marginBottom: '8px' }}>
                <Focusable style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '4px', gap: '8px' }} flow-children="horizontal">
                  <div style={{ fontSize: '15px', color: '#fff' }}>
                    {t("modeLabel")}
                  </div>
                  <Focusable
                    {...focusProps('instruction-btn')}
                    // @ts-ignore
                    focusable={true}
                    onActivate={showInstructionModal}
                    onClick={showInstructionModal}
                    style={{
                      width: '20px', height: '20px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontWeight: 'bold',
                      background: focusedBtn === 'instruction-btn' ? '#ffffff' : '#32353a',
                      color: focusedBtn === 'instruction-btn' ? '#000000' : '#ffffff',
                      fontSize: '12px'
                    }}
                  >
                    ?
                  </Focusable>
                </Focusable>
                <Focusable style={{ display: 'flex', flexDirection: 'column', gap: '2px', width: '100%' }}>
                  <Focusable style={{ display: 'flex', flexDirection: 'row', gap: '4px', width: '100%' }} flow-children="horizontal">
                    <Focusable
                      {...focusProps("mode-native")}
                      // @ts-ignore
                      focusable={true}
                      onActivate={() => updateSettings(true, speed, "native", presets, false)}
                      onClick={() => updateSettings(true, speed, "native", presets, false)}
                      style={{
                        flex: 1, height: '42px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                        background: focusedBtn === "mode-native" ? '#ffffff' : (enabled && mode === "native" ? '#1a9fff' : '#32363e'), 
                        color: focusedBtn === "mode-native" ? '#000000' : '#fff', 
                        fontSize: '13px', borderRadius: '4px', cursor: 'pointer',
                        border: recommendedMode === "native" && (!enabled || mode !== "native")
                          ? '1px solid rgba(26, 159, 255, 0.7)' 
                          : '1px solid transparent',
                        boxShadow: recommendedMode === "native" && (!enabled || mode !== "native")
                          ? '0 0 6px rgba(26, 159, 255, 0.3)' 
                          : '0 2px 4px rgba(0,0,0,0.2)'
                      }}
                    >
                      {recommendedMode === "native" ? (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                          <div>{t("modeNative")}</div>
                          <div style={{ fontSize: '9px', color: enabled && mode === "native" ? '#ffffff' : '#1a9fff', marginTop: '1px', fontWeight: 'bold', textTransform: 'uppercase' }}>
                            {t("recommended")}
                          </div>
                        </div>
                      ) : (
                        t("modeNative")
                      )}
                    </Focusable>
                    <Focusable
                      {...focusProps("mode-proton")}
                      // @ts-ignore
                      focusable={true}
                      onActivate={async () => {
                          const res: any = await call("check_proton_speedhack", { app_id: appId });
                          const isProton = res?.result !== undefined ? res.result : res;
                          if (isProton === false) {
                              showModal(
                                  <ConfirmModal
                                      strTitle={t("modeProton")}
                                      strDescription={<div style={{whiteSpace: 'pre-wrap', lineHeight: '1.4', fontSize: '14px', color: '#dedede'}}>{t("protonCompatWarn")}</div>}
                                      bDestructiveWarning={false}
                                      onOK={() => {}}
                                      strOKButtonText="OK"
                                  />
                              );
                              return;
                          }
                          updateSettings(true, speed, "proton", presets, false);
                      }}
                      onClick={async () => {
                          const res: any = await call("check_proton_speedhack", { app_id: appId });
                          const isProton = res?.result !== undefined ? res.result : res;
                          if (isProton === false) {
                              showModal(
                                  <ConfirmModal
                                      strTitle={t("modeProton")}
                                      strDescription={<div style={{whiteSpace: 'pre-wrap', lineHeight: '1.4', fontSize: '14px', color: '#dedede'}}>{t("protonCompatWarn")}</div>}
                                      bDestructiveWarning={false}
                                      onOK={() => {}}
                                      strOKButtonText="OK"
                                  />
                              );
                              return;
                          }
                          updateSettings(true, speed, "proton", presets, false);
                      }}
                      style={{
                        flex: 1, height: '42px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                        background: focusedBtn === "mode-proton" ? '#ffffff' : (enabled && mode === "proton" ? '#1a9fff' : '#32363e'), 
                        color: focusedBtn === "mode-proton" ? '#000000' : '#fff', 
                        fontSize: '13px', borderRadius: '4px', cursor: 'pointer',
                        border: recommendedMode === "proton" && (!enabled || mode !== "proton")
                          ? '1px solid rgba(26, 159, 255, 0.7)' 
                          : '1px solid transparent',
                        boxShadow: recommendedMode === "proton" && (!enabled || mode !== "proton")
                          ? '0 0 6px rgba(26, 159, 255, 0.3)' 
                          : '0 2px 4px rgba(0,0,0,0.2)'
                      }}
                    >
                      {recommendedMode === "proton" ? (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                          <div>{t("modeProton")}</div>
                          <div style={{ fontSize: '9px', color: enabled && mode === "proton" ? '#ffffff' : '#1a9fff', marginTop: '1px', fontWeight: 'bold', textTransform: 'uppercase' }}>
                            {t("recommended")}
                          </div>
                        </div>
                      ) : (
                        t("modeProton")
                      )}
                    </Focusable>
                  </Focusable>
                  <Focusable
                    {...focusProps("mode-off")}
                    // @ts-ignore
                    focusable={true}
                    onActivate={() => updateSettings(false, speed, mode, presets, false)}
                    onClick={() => updateSettings(false, speed, mode, presets, false)}
                    style={{
                      width: '100%', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: focusedBtn === "mode-off" ? '#ffffff' : (!enabled ? '#ff4d4d' : '#32363e'), 
                      color: focusedBtn === "mode-off" ? '#000000' : '#fff', 
                      fontSize: '13px', borderRadius: '4px', cursor: 'pointer',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                    }}
                  >
                    {t("offMode")}
                  </Focusable>
                </Focusable>
                <div style={{ fontSize: '12px', color: '#a0a0a0', lineHeight: '1.4', textAlign: 'center' }}>
                  {(!enabled) ? t("enableDesc") : (mode === "native" ? 
                    t("modeNativeDesc").replace('{keys}', getSmartKeys(protonKey, t)) : 
                    t("modeProtonDesc").replace('{keys}', getSmartKeys(protonKey, t)))}
                </div>
              </div>
            </PanelSectionRow>
            <PanelSectionRow>
              <div style={{ padding: '0 0 12px 0', fontSize: '13px', color: '#a0a0a0', textAlign: 'center', borderBottom: enabled ? '1px solid #32353a' : 'none', marginBottom: enabled ? '8px' : '0' }}>
                {t("selectedGame")} {/* @ts-ignore */}
                <span style={{ color: '#fff', fontWeight: 'bold' }}>{window.appDetailsStore?.GetAppDetails(parseInt(appId))?.strDisplayName || appId}</span>
              </div>
            </PanelSectionRow>
            {enabled && (
              <>
            <PanelSectionRow>
              <div style={{ padding: '6px', background: 'rgba(0,0,0,0.3)', borderRadius: '6px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <Focusable
                  {...focusProps('proton-advanced')}
                  // @ts-ignore
                  focusable={true}
                  onClick={() => setIsProtonAdvancedExpanded(!isProtonAdvancedExpanded)}
                  onActivate={() => setIsProtonAdvancedExpanded(!isProtonAdvancedExpanded)}
                  style={{ 
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', padding: '6px 4px',
                    background: focusedBtn === 'proton-advanced' ? '#32353a' : 'transparent',
                    borderRadius: '4px'
                  }}
                >
                  <div style={{ fontSize: '13px', fontWeight: 'bold' }}>Дополнительные параметры</div>
                  <div style={{ fontSize: '12px' }}>{isProtonAdvancedExpanded ? '▲' : '▼'}</div>
                </Focusable>

                {isProtonAdvancedExpanded && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '4px', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '10px' }}>
                    <div style={{ fontSize: '12px', color: '#a0a0a0', fontStyle: 'italic', paddingBottom: '4px' }}>
                      {t("protonAdvancedHint")}
                    </div>
                    <div {...focusProps('proton-toggle')} style={{ whiteSpace: 'pre-wrap' }}>
                      <ToggleField
                        label={t("protonToggleLabel")}
                        description={t("protonToggleDesc")}
                        checked={protonToggle === 0}
                        onChange={(val: boolean) => updateSettings(enabled, speed, mode, presets, false, val ? 0 : 1)}
                      />
                    </div>
                    
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <div style={{ fontSize: '14px', color: '#ffffff' }}>
                        {t("protonKeyLabel")}
                      </div>
                      <div style={{ fontSize: '12px', color: '#a0a0a0', whiteSpace: 'pre-wrap', paddingBottom: '4px' }}>
                        {t("protonKeyDesc").replace('{keys}', getSmartKeys(protonKey, t))}
                      </div>
                          {protonKey.split(',').map((k, index, arr) => (
                      <Focusable key={index} style={{ display: 'flex', gap: '6px' }} flow-children="horizontal">
                        <Focusable
                          {...focusProps(`proton-key-${index}`)}
                          // @ts-ignore
                          focusable={true}
                          onActivate={() => {
                            setWaitingProtonKey(index);
                            call("wait_for_hotkey").then((res: any) => {
                              const data = res?.result !== undefined ? res.result : res;
                              if (data && data.key) {
                                const newKey = mapEvdevToProtonKey(data.key);
                                const newKeysList = protonKey.split(',');
                                newKeysList[index] = newKey;
                                updateSettings(enabled, speed, mode, presets, false, protonToggle, newKeysList.join(','));
                              }
                              setWaitingProtonKey(null);
                            }).catch(() => setWaitingProtonKey(null));
                          }}
                          onClick={() => {
                            setWaitingProtonKey(index);
                            call("wait_for_hotkey").then((res: any) => {
                              const data = res?.result !== undefined ? res.result : res;
                              if (data && data.key) {
                                const newKey = mapEvdevToProtonKey(data.key);
                                const newKeysList = protonKey.split(',');
                                newKeysList[index] = newKey;
                                updateSettings(enabled, speed, mode, presets, false, protonToggle, newKeysList.join(','));
                              }
                              setWaitingProtonKey(null);
                            }).catch(() => setWaitingProtonKey(null));
                          }}
                          style={{
                            flex: 1, height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px', borderRadius: '4px', cursor: 'pointer',
                            background: focusedBtn === `proton-key-${index}` ? '#ffffff' : '#32353a',
                            color: focusedBtn === `proton-key-${index}` ? '#000000' : '#ffffff'
                          }}
                        >
                          {waitingProtonKey === index ? '...' : (k ? k.replace('KEY_', '') : '⌨️')}
                        </Focusable>
                        {index > 0 && (
                          <Focusable
                            {...focusProps(`proton-key-del-${index}`)}
                            // @ts-ignore
                            focusable={true}
                            onActivate={() => {
                              const newKeysList = protonKey.split(',');
                              newKeysList.splice(index, 1);
                              updateSettings(enabled, speed, mode, presets, false, protonToggle, newKeysList.join(','));
                            }}
                            onClick={() => {
                              const newKeysList = protonKey.split(',');
                              newKeysList.splice(index, 1);
                              updateSettings(enabled, speed, mode, presets, false, protonToggle, newKeysList.join(','));
                            }}
                            style={{
                              width: '40px', height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold',
                              background: focusedBtn === `proton-key-del-${index}` ? '#ffffff' : '#d32f2f',
                              color: focusedBtn === `proton-key-del-${index}` ? '#000000' : '#ffffff'
                            }}
                          >
                            X
                          </Focusable>
                        )}
                        {index === 0 && arr.length < 3 && (
                          <Focusable
                            {...focusProps(`proton-key-add`)}
                            // @ts-ignore
                            focusable={true}
                            onActivate={() => {
                              const newKeysList = [...protonKey.split(','), "page_down"];
                              updateSettings(enabled, speed, mode, presets, false, protonToggle, newKeysList.join(','));
                            }}
                            onClick={() => {
                              const newKeysList = [...protonKey.split(','), "page_down"];
                              updateSettings(enabled, speed, mode, presets, false, protonToggle, newKeysList.join(','));
                            }}
                            style={{
                              width: '40px', height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold',
                              background: focusedBtn === 'proton-key-add' ? '#ffffff' : '#388e3c',
                              color: focusedBtn === 'proton-key-add' ? '#000000' : '#ffffff'
                            }}
                          >
                            +
                          </Focusable>
                        )}
                      </Focusable>
                    ))}
                        </div>
                      </div>
                )}
              </div>
            </PanelSectionRow>

              <PanelSectionRow>
              <Field label={t("customSpeedInput")}>
                <div {...focusProps('custom-speed-input')} style={{ width: '130px' }}>
                  <TextField
                    style={{ height: '30px', minHeight: '30px', padding: '0 8px', fontSize: '14px' }}
                    value={speedStr}
                    mustBeNumeric={true}
                    onChange={(e: any) => {
                      setSpeedStr(e.target.value);
                      const parsed = parseFloat(e.target.value);
                      if (!isNaN(parsed) && parsed > 0) {
                        updateSettings(enabled, parsed, mode, presets, true);
                      }
                    }}
                  />
                </div>
              </Field>
            </PanelSectionRow>
            <PanelSectionRow>
              <div {...focusProps('slider-field')}>
                <SliderField
                  label={`${t("speedMultiplier")} ${speed}x`}
                  value={speedToSlider(speed)}
                  min={0}
                  max={54}
                  step={1}
                  showValue={false}
                  onChange={(val: number) => updateSettings(enabled, sliderToSpeed(val), mode, presets)}
                />
              </div>
            </PanelSectionRow>

            <PanelSectionRow>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '12px' }}>
                <div {...focusProps('toggle-presets')}>
                  <ButtonItem
                    layout="below"
                    bottomSeparator="none"
                    onClick={() => setIsPresetsExpanded(!isPresetsExpanded)}
                    // @ts-ignore
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '0',
                      height: '36px',
                      borderRadius: '4px',
                      fontSize: '14px'
                    }}
                  >
                    <div style={{ flex: 1, textAlign: 'center' }}>
                      {t("presetsTitle")} ({presets.length}) {isPresetsExpanded ? '▲' : '▼'}
                    </div>
                  </ButtonItem>
                </div>

                {isPresetsExpanded && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', marginTop: '4px', padding: '8px', background: 'rgba(0,0,0,0.2)', borderRadius: '6px' }}>
                    
                    <div {...focusProps('toggle-global-manager')}>
                      <ButtonItem
                        layout="below"
                        bottomSeparator="none"
                        // @ts-ignore
                        style={{ height: '30px', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '4px' }}
                        onClick={() => {
                          if (!showGlobalManager) {
                            // @ts-ignore
                            const details = window.appDetailsStore?.GetAppDetails(parseInt(appId));
                            const gameName = details?.strDisplayName || "My Presets";
                            setGlobalPresetName(gameName);
                          }
                          setShowGlobalManager(!showGlobalManager);
                        }}
                      >
                        <div style={{ flex: 1, textAlign: 'center', fontSize: '13px' }}>
                          {t("globalManagerBtn")} {showGlobalManager ? '▲' : '▼'}
                        </div>
                      </ButtonItem>
                    </div>

                    {showGlobalManager && (
                      <div style={{ padding: '6px', background: 'rgba(0,0,0,0.3)', borderRadius: '6px', display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '6px' }}>
                        
                        {Object.keys(globalPresetLists).length > 0 && (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            {Object.entries(globalPresetLists).map(([name, pList]) => (
                              <Focusable key={name} style={{ display: 'flex', gap: '2px' }} flow-children="horizontal">
                                <Focusable
                                  {...focusProps(`gload-${name}`)}
                                  // @ts-ignore
                                  focusable={true}
                                  onActivate={() => updateSettings(enabled, speed, mode, pList)}
                                  onClick={() => updateSettings(enabled, speed, mode, pList)}
                                  style={{
                                    flex: 1, height: '30px', minWidth: 0, display: 'flex', alignItems: 'center', paddingLeft: '12px', paddingRight: '8px', fontSize: '13px', borderRadius: '4px', cursor: 'pointer',
                                    background: focusedBtn === `gload-${name}` ? '#ffffff' : '#32353a',
                                    color: focusedBtn === `gload-${name}` ? '#000000' : '#ffffff'
                                  }}
                                >
                                  <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', width: '100%' }}>
                                    {name}
                                  </div>
                                </Focusable>
                                {name !== "Standard" && (
                                  <Focusable
                                    {...focusProps(`gdel-${name}`)}
                                    // @ts-ignore
                                    focusable={true}
                                    onActivate={() => deleteGlobalPresetList(name)}
                                    onClick={() => deleteGlobalPresetList(name)}
                                    style={{
                                      width: '40px', height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold',
                                      background: focusedBtn === `gdel-${name}` ? '#ffffff' : '#d32f2f',
                                      color: focusedBtn === `gdel-${name}` ? '#000000' : '#ffffff'
                                    }}
                                  >
                                    X
                                  </Focusable>
                                )}
                              </Focusable>
                            ))}
                          </div>
                        )}

                        <div {...focusProps('global-preset-name-input')}>
                          <TextField
                            value={globalPresetName}
                            onChange={(e: any) => setGlobalPresetName(e.target.value)}
                            // @ts-ignore
                            placeholder={t("globalNamePlaceholder")}
                          />
                        </div>
                        
                        <Focusable
                          {...focusProps('gsave')}
                          // @ts-ignore
                          focusable={true}
                          onActivate={() => saveGlobalPresetList()}
                          onClick={() => saveGlobalPresetList()}
                          style={{
                            height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold',
                            background: focusedBtn === 'gsave' ? '#ffffff' : '#1a9fff',
                            color: focusedBtn === 'gsave' ? '#000000' : '#ffffff'
                          }}
                        >
                          + {t("globalSaveBtn")}
                        </Focusable>
                      </div>
                    )}

                    <div style={{ fontSize: '12px', color: '#a0a0a0', textAlign: 'center', marginBottom: '6px', opacity: 0.9 }}>
                      {t("presetsHintTop")}
                    </div>
                    
                    <Focusable style={{ display: 'flex', gap: '6px', marginBottom: presets.length > 0 ? '6px' : '0' }} flow-children="horizontal">
                      <Focusable
                        {...focusProps('save')}
                        // @ts-ignore
                        focusable={true}
                        onActivate={() => {
                          if (!presets.find(p => p.speed === speed)) {
                            const newPresets = [...presets, { speed, key: null }].sort((a, b) => a.speed - b.speed);
                            updateSettings(enabled, speed, mode, newPresets);
                          }
                        }}
                        onClick={() => {
                          if (!presets.find(p => p.speed === speed)) {
                            const newPresets = [...presets, { speed, key: null }].sort((a, b) => a.speed - b.speed);
                            updateSettings(enabled, speed, mode, newPresets);
                          }
                        }}
                        style={{
                          flex: 1, height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold',
                          background: focusedBtn === 'save' ? '#ffffff' : '#1a9fff',
                          color: focusedBtn === 'save' ? '#000000' : '#ffffff'
                        }}
                      >
                        + {speed}x
                      </Focusable>
                      {presets.length > 0 && (
                        <Focusable
                          {...focusProps('delete-all')}
                          // @ts-ignore
                          focusable={true}
                          onActivate={() => updateSettings(enabled, speed, mode, [])}
                          onClick={() => updateSettings(enabled, speed, mode, [])}
                          style={{
                            flex: 1, height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px', borderRadius: '4px', cursor: 'pointer',
                            background: focusedBtn === 'delete-all' ? '#ffffff' : '#d32f2f',
                            color: focusedBtn === 'delete-all' ? '#000000' : '#ffffff'
                          }}
                        >
                          {t("btnDeleteAll")}
                        </Focusable>
                      )}
                    </Focusable>

                    {presets.map((p, i) => (
                      <Focusable key={i} style={{ display: 'flex', gap: '6px' }} flow-children="horizontal">
                        <Focusable
                          {...focusProps(`speed-${i}`)}
                          // @ts-ignore
                          focusable={true}
                          onActivate={() => updateSettings(enabled, p.speed, mode, presets)}
                          onClick={() => updateSettings(enabled, p.speed, mode, presets)}
                          onSecondaryButton={() => updateSettings(enabled, speed, mode, presets.filter(item => item !== p))}
                          onSecondaryActionDescription={t("deletePresetDesc")}
                          style={{
                            flex: 1, height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px', borderRadius: '4px', cursor: 'pointer',
                            background: focusedBtn === `speed-${i}` ? '#ffffff' : '#32353a',
                            color: focusedBtn === `speed-${i}` ? '#000000' : '#ffffff'
                          }}
                        >
                          {p.speed}x
                        </Focusable>
                        <Focusable
                          {...focusProps(`key-${i}`)}
                          // @ts-ignore
                          focusable={true}
                          onActivate={() => {
                            setWaitingKey(i);
                            call("wait_for_hotkey").then((res: any) => {
                              const data = res?.result !== undefined ? res.result : res;
                              if (data?.success && data?.key) {
                                const newPresets = [...presets];
                                newPresets[i] = { ...newPresets[i], key: data.key };
                                updateSettings(enabled, speed, mode, newPresets);
                              }
                              setWaitingKey(null);
                            }).catch(() => setWaitingKey(null));
                          }}
                          onClick={() => {
                            setWaitingKey(i);
                            call("wait_for_hotkey").then((res: any) => {
                              const data = res?.result !== undefined ? res.result : res;
                              if (data?.success && data?.key) {
                                const newPresets = [...presets];
                                newPresets[i] = { ...newPresets[i], key: data.key };
                                updateSettings(enabled, speed, mode, newPresets);
                              }
                              setWaitingKey(null);
                            }).catch(() => setWaitingKey(null));
                          }}
                          onSecondaryButton={() => updateSettings(enabled, speed, mode, presets.filter(item => item !== p))}
                          onSecondaryActionDescription={t("deletePresetDesc")}
                          style={{
                            flex: 1, height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px', borderRadius: '4px', cursor: 'pointer',
                            background: focusedBtn === `key-${i}` ? '#ffffff' : '#32353a',
                            color: focusedBtn === `key-${i}` ? '#000000' : '#ffffff'
                          }}
                        >
                          {waitingKey === i ? '...' : (p.key ? p.key.replace('KEY_', '') : '⌨️')}
                        </Focusable>
                      </Focusable>
                    ))}
                    
                    {presets.length > 0 && (
                      <div style={{ fontSize: '11px', color: '#a0a0a0', textAlign: 'center', marginTop: '6px', opacity: 0.8 }}>
                        {t("deleteHint")}
                      </div>
                    )}

                  </div>
                )}
              </div>
            </PanelSectionRow>
              </>
            )}
          </>
        )}
      </PanelSection>

      {activeGames.length > 0 && (
        <PanelSection>
          <PanelSectionRow>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '4px' }}>
              <div style={{ height: '1px', background: '#32353a', margin: '4px 0 8px 0' }} />
              <div {...focusProps('toggle-active-mods')}>
                <ButtonItem
                  layout="below"
                  bottomSeparator="none"
                  onClick={() => setIsActiveGamesExpanded(!isActiveGamesExpanded)}
                  // @ts-ignore
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0', height: '36px', borderRadius: '4px', fontSize: '14px'
                  }}
                >
                  <div style={{ flex: 1, textAlign: 'center' }}>
                    {t("titleActiveMods")} ({activeGames.length}) {isActiveGamesExpanded ? '▲' : '▼'}
                  </div>
                </ButtonItem>
              </div>

              {isActiveGamesExpanded && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', padding: '8px', background: 'rgba(0,0,0,0.2)', borderRadius: '6px' }}>
                  
                  {activeGames.length > 6 && (
                    <Focusable
                      // @ts-ignore
                      focusable={true}
                      {...focusProps('clear-all-games')}
                      onActivate={() => {
                        activeGames.forEach(g => restoreGame(g.id));
                      }}
                      onClick={() => {
                        activeGames.forEach(g => restoreGame(g.id));
                      }}
                      style={{
                        height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', marginBottom: '4px',
                        background: focusedBtn === 'clear-all-games' ? '#ffffff' : '#d32f2f',
                        color: focusedBtn === 'clear-all-games' ? '#000000' : '#ffffff'
                      }}
                    >
                      {t("clearAllActiveBtn")}
                    </Focusable>
                  )}

                  {activeGames.filter(g => g.mode === "native").length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <Focusable
                        {...focusProps('toggle-native')}
                        // @ts-ignore
                        focusable={true}
                        onActivate={() => setIsNativeExpanded(!isNativeExpanded)}
                        onClick={() => setIsNativeExpanded(!isNativeExpanded)}
                        style={{
                          height: '26px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '4px', cursor: 'pointer',
                          background: focusedBtn === 'toggle-native' ? '#ffffff' : 'transparent',
                          color: focusedBtn === 'toggle-native' ? '#000000' : '#a0a0a0',
                          fontSize: '12px', textTransform: 'uppercase', fontWeight: 'bold', letterSpacing: '1px'
                        }}
                      >
                        {t("nativeModsTitle")} ({activeGames.filter(g => g.mode === "native").length}) {isNativeExpanded ? '▲' : '▼'}
                      </Focusable>

                      {isNativeExpanded && activeGames.filter(g => g.mode === "native").map((game) => {
                        // @ts-ignore
                        const details = window.appDetailsStore?.GetAppDetails(parseInt(game.id));
                        const name = details?.strDisplayName || `${t("gameId")} ${game.id}`;
                        return (
                          <Focusable key={game.id} style={{ display: 'flex', gap: '2px' }} flow-children="horizontal">
                            <Focusable
                              {...focusProps(`gamen-${game.id}`)}
                              // @ts-ignore
                              focusable={true}
                              onActivate={() => {
                                Router.CloseSideMenus();
                                Router.Navigate(`/library/app/${game.id}`);
                              }}
                              onClick={() => {
                                Router.CloseSideMenus();
                                Router.Navigate(`/library/app/${game.id}`);
                              }}
                              style={{
                                flex: 1, height: '30px', minWidth: 0, display: 'flex', alignItems: 'center', paddingLeft: '12px', paddingRight: '8px', fontSize: '13px', borderRadius: '4px', cursor: 'pointer',
                                background: focusedBtn === `gamen-${game.id}` ? '#ffffff' : '#32353a',
                                color: focusedBtn === `gamen-${game.id}` ? '#000000' : '#ffffff'
                              }}
                            >
                              <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', width: '100%' }}>
                                {name}
                              </div>
                            </Focusable>
                            <Focusable
                              {...focusProps(`gamedeln-${game.id}`)}
                              // @ts-ignore
                              focusable={true}
                              onActivate={() => restoreGame(game.id)}
                              onClick={() => restoreGame(game.id)}
                              style={{
                                width: '40px', height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold',
                                background: focusedBtn === `gamedeln-${game.id}` ? '#ffffff' : '#d32f2f',
                                color: focusedBtn === `gamedeln-${game.id}` ? '#000000' : '#ffffff'
                              }}
                            >
                              X
                            </Focusable>
                          </Focusable>
                        );
                      })}
                    </div>
                  )}

                  {activeGames.filter(g => g.mode === "proton").length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '4px' }}>
                      <Focusable
                        {...focusProps('toggle-proton')}
                        // @ts-ignore
                        focusable={true}
                        onActivate={() => setIsProtonExpanded(!isProtonExpanded)}
                        onClick={() => setIsProtonExpanded(!isProtonExpanded)}
                        style={{
                          height: '26px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '4px', cursor: 'pointer',
                          background: focusedBtn === 'toggle-proton' ? '#ffffff' : 'transparent',
                          color: focusedBtn === 'toggle-proton' ? '#000000' : '#a0a0a0',
                          fontSize: '12px', textTransform: 'uppercase', fontWeight: 'bold', letterSpacing: '1px'
                        }}
                      >
                        {t("protonModsTitle")} ({activeGames.filter(g => g.mode === "proton").length}) {isProtonExpanded ? '▲' : '▼'}
                      </Focusable>

                      {isProtonExpanded && activeGames.filter(g => g.mode === "proton").map((game) => {
                        // @ts-ignore
                        const details = window.appDetailsStore?.GetAppDetails(parseInt(game.id));
                        const name = details?.strDisplayName || `${t("gameId")} ${game.id}`;
                        return (
                          <Focusable key={game.id} style={{ display: 'flex', gap: '2px' }} flow-children="horizontal">
                            <Focusable
                              {...focusProps(`gamep-${game.id}`)}
                              // @ts-ignore
                              focusable={true}
                              onActivate={() => {
                                Router.CloseSideMenus();
                                Router.Navigate(`/library/app/${game.id}`);
                              }}
                              onClick={() => {
                                Router.CloseSideMenus();
                                Router.Navigate(`/library/app/${game.id}`);
                              }}
                              style={{
                                flex: 1, height: '30px', minWidth: 0, display: 'flex', alignItems: 'center', paddingLeft: '12px', paddingRight: '8px', fontSize: '13px', borderRadius: '4px', cursor: 'pointer',
                                background: focusedBtn === `gamep-${game.id}` ? '#ffffff' : '#32353a',
                                color: focusedBtn === `gamep-${game.id}` ? '#000000' : '#ffffff'
                              }}
                            >
                              <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', width: '100%' }}>
                                {name}
                              </div>
                            </Focusable>
                            <Focusable
                              {...focusProps(`gamedelp-${game.id}`)}
                              // @ts-ignore
                              focusable={true}
                              onActivate={() => restoreGame(game.id)}
                              onClick={() => restoreGame(game.id)}
                              style={{
                                width: '40px', height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold',
                                background: focusedBtn === `gamedelp-${game.id}` ? '#ffffff' : '#d32f2f',
                                color: focusedBtn === `gamedelp-${game.id}` ? '#000000' : '#ffffff'
                              }}
                            >
                              X
                            </Focusable>
                          </Focusable>
                        );
                      })}
                    </div>
                  )}

                </div>
              )}
            </div>
          </PanelSectionRow>
        </PanelSection>
      )}

      <PanelSection>
        <PanelSectionRow>
          <div style={{ height: '1px', background: '#32353a', margin: '8px 0 12px 0' }} />
          <div {...focusProps('language-dropdown')}>
            <DropdownItem
              label={t("language")}
              rgOptions={[
                { data: "en", label: "English" },
                { data: "ru", label: "Русский" }
              ]}
              selectedOption={lang}
              onChange={(opt: any) => updateLang(opt.data)}
            />
          </div>
        </PanelSectionRow>
      </PanelSection>
    </div>
  );
}

export default definePlugin(() => {
  return {
    name: "Speedhack",
    content: <Content />,
    icon: <FaTachometerAlt />,
    onDismount() { },
  };
});