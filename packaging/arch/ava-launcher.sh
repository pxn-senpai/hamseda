#!/bin/bash
# Starts ava from the user's own copy of the AppImage, so that in-app updates can replace it.
# The packaged copy in /usr/share/ava is only used to create or refresh that user copy.
SEED=/usr/share/ava/ava.AppImage
DATA="${XDG_DATA_HOME:-$HOME/.local/share}/ava"
APP="$DATA/ava.AppImage"

mkdir -p "$DATA" || exit 1
# Copy the seed when there is no user copy yet, or when the package has a newer file.
if [ ! -x "$APP" ] || [ "$SEED" -nt "$APP" ]; then
  cp -f "$SEED" "$APP.tmp" && chmod 755 "$APP.tmp" && mv -f "$APP.tmp" "$APP" || exit 1
fi
exec "$APP" "$@"
