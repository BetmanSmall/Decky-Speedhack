# Главный Makefile проекта
PLUGIN_NAME = decky-speedhack

all: build

build: build-backend build-frontend

build-backend:
	@echo "Собираем C-backend (LD_PRELOAD библиотеку)..."
	$(MAKE) -C backend

build-frontend:
	@echo "Устанавливаем npm зависимости и собираем интерфейс..."
	pnpm i
	pnpm run build

clean:
	@echo "Очистка..."
	rm -rf dist node_modules
	$(MAKE) -C backend clean

.PHONY: all build build-backend build-frontend clean