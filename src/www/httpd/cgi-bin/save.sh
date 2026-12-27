#!/bin/sh

# Use a private, unique directory so concurrent downloads cannot overwrite
# each other.
umask 077
CONF_DIR="/tmp/sd/yi-hack/etc"
TMP_DIR=$(mktemp -d /tmp/yi-temp-save.XXXXXX) || exit 1
ARCHIVE="$TMP_DIR/config.tar.bz2"

(
    cd "$CONF_DIR" || exit 1
    set -- *.conf
    [ -f "$1" ] || exit 1
    if [ -f hostname ]; then
        set -- "$@" hostname
    fi
    tar cjf "$ARCHIVE" "$@"
) || {
    rm -rf "$TMP_DIR"
    exit 1
}

printf "Content-type: application/octet-stream\r\n\r\n"
cat "$ARCHIVE"
RESULT=$?
rm -rf "$TMP_DIR"
exit "$RESULT"
