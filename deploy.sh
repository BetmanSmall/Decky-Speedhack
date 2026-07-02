#!/usr/bin/env bash

# Останавливаем скрипт при возникновении любой ошибки
set -e

PLUGIN_NAME="Decky-Speedhack"
SOURCE_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" >/dev/null 2>&1 && pwd )"
PLUGINS_DIR="/home/deck/homebrew/plugins"
TARGET_DIR="$PLUGINS_DIR/$PLUGIN_NAME"

echo "🚀 Начинаем сборку и установку плагина $PLUGIN_NAME..."

# 1. Переходим в директорию проекта
cd "$SOURCE_DIR"

# --- БЛОК АВТОПАТЧИНГА SUDO ЧЕРЕЗ .ENV И ЗАЩИТЫ GITIGNORE ---
SUDO_CMD="sudo" # По умолчанию используем обычный sudo

if [ -f ".env" ]; then
    # Ищем переменную DECK_PASSWORD или SUDO_PASSWORD в .env
    ENV_PASS=$(grep -E "^(DECK_PASSWORD|SUDO_PASSWORD)=" .env | cut -d'=' -f2- | tr -d '"' | tr -d "'")
    
    if [ -n "$ENV_PASS" ]; then
        echo "🔑 Найдена запись пароля в .env, используем автоматический ввод."
        # Переопределяем команду sudo, чтобы она автоматически принимала пароль
        SUDO_CMD="echo '$ENV_PASS' | sudo -S"
        
        # Защита от случайного коммита пароля в репозиторий
        if [ -d ".git" ]; then
            if [ ! -f ".gitignore" ] || ! grep -qxF ".env" ".gitignore"; then
                echo "🛡️ Добавляем .env в .gitignore для защиты ваших данных..."
                echo -e "\n# Local environment variables (contains passwords)\n.env" >> ".gitignore"
            fi
        fi
    else
        echo "⚠️ Файл .env найден, но переменная DECK_PASSWORD или SUDO_PASSWORD не задана."
    fi
else
    echo "ℹ️ Файл .env не найден в текущей папке. Пароль будет запрашиваться вручную."
fi
# -------------------------------------------------------------

# 1.5 Проверка системных зависимостей SteamOS
echo "🔍 Проверяем системные зависимости..."

if [ ! -f "/usr/include/stdio.h" ]; then
    echo "⚙️ Отсутствуют базовые библиотеки C. Разблокируем систему и переустанавливаем их..."
    eval $SUDO_CMD steamos-readonly disable
    eval $SUDO_CMD pacman-key --init
    eval $SUDO_CMD pacman-key --populate
    eval $SUDO_CMD pacman -S --noconfirm base-devel glibc linux-api-headers
fi

if ! command -v npm &> /dev/null; then
    echo "🌐 npm не найден. Разблокируем систему и устанавливаем Node.js..."
    eval $SUDO_CMD steamos-readonly disable
    eval $SUDO_CMD pacman-key --init
    eval $SUDO_CMD pacman-key --populate
    eval $SUDO_CMD pacman -S --noconfirm --needed nodejs npm
fi

if ! command -v gdb &> /dev/null; then
    echo "⚙️ Устанавливаем GDB для динамической инъекции..."
    eval $SUDO_CMD steamos-readonly disable
    eval $SUDO_CMD pacman-key --init
    eval $SUDO_CMD pacman-key --populate
    eval $SUDO_CMD pacman -S --noconfirm gdb
fi

# 2. Установка npm-зависимостей
echo "📦 Проверяем наличие pnpm..."
if ! command -v pnpm &> /dev/null; then
    echo "pnpm не найден. Устанавливаем его глобально через npm..."
    eval $SUDO_CMD npm i -g pnpm@9
fi

echo "📦 Устанавливаем зависимости проекта..."
pnpm install

# 3. Сборка проекта (C-backend и TS-frontend через Makefile)
echo "🔨 Собираем проект (Backend + Frontend)..."
make all

# 4. Подготовка целевой директории и копирование файлов
echo "📂 Копируем файлы в директорию Decky Loader ($TARGET_DIR)..."
eval $SUDO_CMD mkdir -p "$TARGET_DIR"

# Копируем только то, что нужно для работы плагина на Steam Deck
eval $SUDO_CMD cp -r dist "$TARGET_DIR/"
eval $SUDO_CMD cp -r backend "$TARGET_DIR/"
eval $SUDO_CMD cp main.py "$TARGET_DIR/"
eval $SUDO_CMD cp package.json "$TARGET_DIR/"
eval $SUDO_CMD cp plugin.json "$TARGET_DIR/"

# 5. Перезапуск службы Decky Loader
echo "🔄 Перезапускаем службу plugin_loader..."
eval $SUDO_CMD systemctl restart plugin_loader

# 6. Включаем обратно защиту
echo "🔄 Включаем защиту read-only..."
eval $SUDO_CMD steamos-readonly enable

echo "✅ Установка завершена! Откройте меню Decky в Steam для проверки."
