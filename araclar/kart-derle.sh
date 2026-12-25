#!/usr/bin/env bash
# Kart yazılımını Uno/Nano, Mega ve Leonardo için derler; sonuçlar kart-yazilimi/hex klasörüne yazılır.
# Gerekenler (Ubuntu/Debian): sudo apt install arduino-builder arduino-core-avr
set -euo pipefail
kok="$(cd "$(dirname "$0")/.." && pwd)"
donanim="${ARDUINO_DONANIM:-/usr/share/arduino/hardware}"
gecici="$(mktemp -d)"; trap 'rm -rf "$gecici"' EXIT
derle() { # ad fqbn
  mkdir -p "$gecici/$1"
  arduino-builder -compile -hardware "$donanim" -hardware /usr/share/arduino-builder -tools /usr/share/arduino-builder \
    -fqbn "$2" -ide-version 10819 -build-path "$gecici/$1" -warnings all -quiet \
    "$kok/kart-yazilimi/afi_kart/afi_kart.ino"
  cp "$gecici/$1/afi_kart.ino.hex" "$kok/kart-yazilimi/hex/afi_kart_$1.hex"
  cp "$gecici/$1/afi_kart.ino.elf" "/tmp/afi_kart_$1.elf"
  avr-size -A "$gecici/$1/afi_kart.ino.elf" | awk -v ad="$1" '/^\.(text|data|bss)/{b[$1]=$2} END{printf "%-10s program %d bayt, bellek %d bayt\n", ad, b[".text"]+b[".data"], b[".data"]+b[".bss"]}'
}
derle uno arduino:avr:uno
derle mega arduino:avr:mega:cpu=atmega2560
derle leonardo arduino:avr:leonardo
