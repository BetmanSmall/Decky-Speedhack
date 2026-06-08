CC = gcc
CFLAGS = -Wall -fPIC -shared -O3 -ldl
TARGET = out/speedhack.so
SRC = src/speedhack.c src/plthook_elf.c

all: $(TARGET)

$(TARGET): $(SRC)
	mkdir -p out
	$(CC) $(CFLAGS) -o $(TARGET) $(SRC)

clean:
	rm -rf out