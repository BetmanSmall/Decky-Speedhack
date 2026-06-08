#!/usr/bin/env bash

# Останавливаем скрипт при возникновении любой ошибки
set -e

PLUGIN_NAME="Decky-Speedhack"
SOURCE_DIR="/home/deck/Code/DeckyLoaderPlugins/$PLUGIN_NAME"
PLUGINS_DIR="/home/deck/homebrew/plugins"
TARGET_DIR="$PLUGINS_DIR/$PLUGIN_NAME"

echo "🚀 Начинаем сборку и установку плагина $PLUGIN_NAME..."

# 1. Переходим в директорию проекта
cd "$SOURCE_DIR"

# 1.5 Проверка системных зависимостей SteamOS
echo "🔍 Проверяем системные зависимости (может потребоваться пароль sudo)..."

if [ ! -f "/usr/include/stdio.h" ]; then
    echo "⚙️ Отсутствуют базовые библиотеки C. Разблокируем систему и переустанавливаем их..."
    sudo steamos-readonly disable
    sudo pacman-key --init
    sudo pacman-key --populate
    # Убираем --needed, чтобы заставить pacman скачать файлы, даже если он думает, что они установлены
    sudo pacman -S --noconfirm base-devel glibc linux-api-headers
fi

if ! command -v npm &> /dev/null; then
    echo "🌐 npm не найден. Разблокируем систему и устанавливаем Node.js..."
    sudo steamos-readonly disable
    sudo pacman-key --init
    sudo pacman-key --populate
    sudo pacman -S --noconfirm --needed nodejs npm
fi

if ! command -v gdb &> /dev/null; then
    echo "⚙️ Устанавливаем GDB для динамической инъекции..."
    sudo steamos-readonly disable
    sudo pacman-key --init
    sudo pacman-key --populate
    sudo pacman -S --noconfirm gdb
fi

# 2. Установка npm-зависимостей
echo "📦 Проверяем наличие pnpm..."
if ! command -v pnpm &> /dev/null; then
    echo "pnpm не найден. Устанавливаем его глобально через npm..."
    sudo npm i -g pnpm@9
fi

echo "📦 Устанавливаем зависимости проекта..."
pnpm install

# 3. Сборка проекта (C-backend и TS-frontend через Makefile)
echo "🔨 Собираем проект (Backend + Frontend)..."
make all

# 4. Подготовка целевой директории и копирование файлов
echo "📂 Копируем файлы в директорию Decky Loader ($TARGET_DIR)..."
sudo mkdir -p "$TARGET_DIR"

# Копируем только то, что нужно для работы плагина на Steam Deck
sudo cp -r dist "$TARGET_DIR/"
sudo cp -r backend "$TARGET_DIR/"
sudo cp main.py "$TARGET_DIR/"
sudo cp package.json "$TARGET_DIR/"
sudo cp plugin.json "$TARGET_DIR/"

# 5. Перезапуск службы Decky Loader
echo "🔄 Перезапускаем службу plugin_loader (потребуется ввод sudo пароля)..."
sudo systemctl restart plugin_loader

# 6. Включаем обратно защиту
echo "🔄 Включаем защиту read-only..."
sudo steamos-readonly enable

echo "✅ Установка завершена! Откройте меню Decky в Steam для проверки."